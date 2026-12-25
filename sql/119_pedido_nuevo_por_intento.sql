-- 119: cada intento de pago lleva un número de pedido nuevo (antes se reutilizaba y Redsys lo rechazaba, SIS0051).
-- Redefine crear_cobro (103), crear_cobro_bono, confirmar_cobro_pagado y crear_pago_pro (107): no reejecutar
-- 103/107 sin volver a ejecutar 119. Reversión: volver a crear esas cuatro funciones con 103 y 107.

alter table public.cobros add column if not exists reintento_de uuid references public.cobros (id) on delete set null;

create or replace function public.crear_cobro(p_clase_id uuid, p_pedido text, p_metodo text default 'tarjeta')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_usuario uuid := auth.uid();
begin
  if v_usuario is null then
    return public.crear_cobro_base(p_clase_id, p_pedido, p_metodo); -- da el error de siempre
  end if;
  -- Dos pulsaciones simultáneas se atienden de una en una.
  perform pg_advisory_xact_lock(hashtext('cobro:' || v_usuario::text || ':' || coalesce(p_clase_id::text, '')));

  -- Cada intento lleva un número de pedido nuevo: Redsys rechaza uno ya enviado (SIS0051). El anterior queda
  -- 'caducado'; si el banco lo confirma tarde se procesa igual y, si la plaza ya está pagada, se devuelve.
  update public.cobros set estado = 'caducado'
   where cliente_id = v_usuario and clase_id = p_clase_id and estado = 'creado';
  return public.crear_cobro_base(p_clase_id, p_pedido, p_metodo); -- si falla, se deshace también lo anterior
end;
$$;

create or replace function public.crear_cobro_bono(p_bono_id uuid, p_pedido text, p_metodo text default 'tarjeta')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_usuario  uuid := auth.uid();
  v_cfg      public.config_pagos%rowtype;
  v_bono     public.bonos%rowtype;
  v_origen   uuid;
  v_importe  integer;
  v_comision integer;
  v_id       uuid;
begin
  if v_usuario is null then
    raise exception 'Debes iniciar sesión para pagar.' using errcode = '28000';
  end if;
  if p_metodo not in ('tarjeta', 'bizum') then
    raise exception 'Método de pago no válido.' using errcode = 'P0001';
  end if;
  select * into v_cfg from public.config_pagos where id;
  if not found or not v_cfg.pagos_activos then
    raise exception 'Los pagos online no están activados todavía.' using errcode = 'P0001';
  end if;
  if v_cfg.parada_cobros then
    raise exception 'Los pagos online están en pausa temporalmente. No se te ha cobrado nada. Inténtalo más tarde.' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtext('cobro-bono:' || v_usuario::text || ':' || coalesce(p_bono_id::text, '')));

  select * into v_bono from public.bonos where id = p_bono_id;
  if not found then
    raise exception 'El bono no existe.' using errcode = 'P0002';
  end if;
  if v_bono.trainer_id = v_usuario then
    raise exception 'No puedes adquirir tu propio bono.' using errcode = '42501';
  end if;
  if exists (select 1 from public.bloqueos where bloqueador_id = v_bono.trainer_id and bloqueado_id = v_usuario) then
    raise exception 'Este bono no está disponible para ti.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.bonos_a_la_venta(v_bono.trainer_id) x where x = v_bono.id) then
    raise exception 'Este bono ya no está a la venta.' using errcode = 'P0001';
  end if;
  v_importe := round(v_bono.precio * 100)::integer;
  v_comision := floor((v_importe::numeric * v_cfg.comision_bonos_bps + 5000) / 10000)::integer;

  -- Número de pedido nuevo en cada intento. Los intentos de una misma compra quedan enlazados (reintento_de)
  -- para que, si el banco confirma dos, solo se entregue un bono y el otro cobro se devuelva.
  select coalesce(c.reintento_de, c.id) into v_origen from public.cobros c
   where c.cliente_id = v_usuario and c.bono_id = p_bono_id and c.estado in ('creado', 'caducado')
     and c.created_at > now() - interval '24 hours'
     and c.created_at > coalesce((select max(p.pagado_en) from public.cobros p
                                   where p.cliente_id = v_usuario and p.bono_id = p_bono_id), '-infinity')
   order by c.created_at desc limit 1;
  update public.cobros set estado = 'caducado'
   where cliente_id = v_usuario and bono_id = p_bono_id and estado = 'creado';
  if exists (select 1 from public.pagos_pro where pedido_redsys = p_pedido) then
    raise exception 'Pedido repetido.' using errcode = '23505';
  end if;

  insert into public.cobros (
    tipo, bono_id, clase_titulo, cliente_id, entrenador_id, importe_centimos,
    comision_bps, comision_centimos, neto_centimos, metodo, pedido_redsys
  ) values (
    'bono', v_bono.id, 'Bono de ' || v_bono.numero_sesiones || ' sesiones', v_usuario, v_bono.trainer_id, v_importe,
    v_cfg.comision_bonos_bps, v_comision, v_importe - v_comision, p_metodo, p_pedido
  ) returning id into v_id;
  update public.cobros set reintento_de = v_origen where id = v_id;
  return jsonb_build_object('ok', true, 'cobro_id', v_id, 'pedido', p_pedido, 'importe_centimos', v_importe);
end;
$$;

create or replace function public.confirmar_cobro_pagado(
  p_pedido text, p_importe_centimos integer, p_autorizado boolean,
  p_codigo_respuesta text default null, p_codigo_autorizacion text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cobro public.cobros%rowtype;
  v_bono  public.bonos%rowtype;
  v_bc    uuid;
begin
  select * into v_cobro from public.cobros where pedido_redsys = p_pedido for update;
  if not found or v_cobro.tipo <> 'bono' then
    return public.confirmar_cobro_sesion(p_pedido, p_importe_centimos, p_autorizado, p_codigo_respuesta, p_codigo_autorizacion);
  end if;
  if v_cobro.estado not in ('creado', 'caducado') then
    return jsonb_build_object('ok', true, 'resultado', 'ya_procesado', 'estado', v_cobro.estado);
  end if;
  if not coalesce(p_autorizado, false) then
    if v_cobro.estado = 'creado' then
      update public.cobros set estado = 'fallido', codigo_respuesta = p_codigo_respuesta where id = v_cobro.id;
    end if;
    return jsonb_build_object('ok', true, 'resultado', 'fallido');
  end if;
  if p_importe_centimos is distinct from v_cobro.importe_centimos then
    return jsonb_build_object('ok', false, 'resultado', 'importe_no_coincide');
  end if;

  -- Dos intentos de la misma compra: se atienden de uno en uno y solo el primero entrega el bono.
  perform pg_advisory_xact_lock(hashtext('compra:' || coalesce(v_cobro.reintento_de, v_cobro.id)::text));

  select * into v_bono from public.bonos where id = v_cobro.bono_id for update;
  if not found or v_cobro.cliente_id is null
     or exists (select 1 from public.cobros o
                 where coalesce(o.reintento_de, o.id) = coalesce(v_cobro.reintento_de, v_cobro.id)
                   and o.id <> v_cobro.id and o.bono_cliente_id is not null)
     or not exists (select 1 from public.bonos_a_la_venta(v_bono.trainer_id) x where x = v_bono.id)
     or round(v_bono.precio * 100)::integer <> v_cobro.importe_centimos
     or exists (select 1 from public.bloqueos where bloqueador_id = v_bono.trainer_id and bloqueado_id = v_cobro.cliente_id)
  then
    update public.cobros
       set estado = 'requiere_reembolso', pagado_en = now(),
           codigo_respuesta = p_codigo_respuesta, codigo_autorizacion = p_codigo_autorizacion
     where id = v_cobro.id;
    return jsonb_build_object('ok', true, 'resultado', 'requiere_reembolso');
  end if;

  perform set_config('ruleafit.bono_pagado', '1', true);
  insert into public.bonos_clientes (bono_id, cliente_id, fecha_inicio, fecha_fin, sesiones_total)
  values (v_bono.id, v_cobro.cliente_id, now(),
          case when v_bono.plazo_dias = 0 then timestamptz '9999-12-31 00:00:00+00'
               else now() + make_interval(days => v_bono.plazo_dias) end,
          v_bono.numero_sesiones)
  returning id into v_bc;
  perform set_config('ruleafit.bono_pagado', '', true);

  update public.cobros
     set estado = 'pagado', pagado_en = now(), bono_cliente_id = v_bc,
         codigo_respuesta = p_codigo_respuesta, codigo_autorizacion = p_codigo_autorizacion
   where id = v_cobro.id;
  if v_cobro.neto_centimos > 0 then
    insert into public.bolsas (entrenador_id, pendiente_centimos)
    values (v_cobro.entrenador_id, v_cobro.neto_centimos)
    on conflict (entrenador_id) do update
      set pendiente_centimos = public.bolsas.pendiente_centimos + excluded.pendiente_centimos;
    insert into public.movimientos_bolsa (entrenador_id, cobro_id, tipo, bolsa, importe_centimos, nota)
    values (v_cobro.entrenador_id, v_cobro.id, 'abono_pendiente', 'pendiente', v_cobro.neto_centimos, v_cobro.clase_titulo);
  end if;
  return jsonb_build_object('ok', true, 'resultado', 'pagado', 'bono_cliente_id', v_bc);
end;
$$;

create or replace function public.crear_pago_pro(p_pedido text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_usuario uuid := auth.uid();
  v_cfg     public.config_pagos%rowtype;
begin
  if v_usuario is null then
    raise exception 'Debes iniciar sesión.' using errcode = '28000';
  end if;
  select * into v_cfg from public.config_pagos where id;
  if not found or not v_cfg.pagos_activos then
    raise exception 'Los pagos online no están activados todavía.' using errcode = 'P0001';
  end if;
  if v_cfg.parada_cobros then
    raise exception 'Los pagos online están en pausa temporalmente. No se te ha cobrado nada. Inténtalo más tarde.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.perfiles_fiscales where usuario_id = v_usuario and estado = 'activo') then
    raise exception 'Antes de contratar Pro necesitas tus datos fiscales aprobados (Mi cuenta → Datos fiscales y cobros).' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtext('pro:' || v_usuario::text));
  if public.pro_activo(v_usuario) then
    raise exception 'Ya tienes Pro activo. Si cancelaste la renovación, puedes reactivarla.' using errcode = 'P0001';
  end if;
  -- Número de pedido nuevo en cada intento. Una segunda alta confirmada se devuelve (confirmar_pago_pro).
  update public.pagos_pro set estado = 'caducado', updated_at = now()
   where usuario_id = v_usuario and estado = 'creado' and tipo = 'alta';
  if exists (select 1 from public.cobros where pedido_redsys = p_pedido) then
    raise exception 'Pedido repetido.' using errcode = '23505';
  end if;
  insert into public.pagos_pro (usuario_id, tipo, pedido_redsys, importe_centimos)
  values (v_usuario, 'alta', p_pedido, v_cfg.pro_precio_centimos);
  return jsonb_build_object('ok', true, 'pedido', p_pedido, 'importe_centimos', v_cfg.pro_precio_centimos);
end;
$$;
