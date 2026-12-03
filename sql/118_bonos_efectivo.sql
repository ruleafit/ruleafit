-- ============================================================================
-- Ruleafit · 118_bonos_efectivo.sql
-- Bonos pagados en efectivo fuera de Ruleafit: solicitud del alumno (caduca a las 168 h) o asignación directa de
-- quien organiza. Requiere sql/063, 068, 086, 092, 107 y 113. Repetible.
-- NO activa pagos, no mueve dinero, no crea comisiones ni cobros y no usa el TPV.
--  · Las solicitudes viven en bonos_efectivo, NO en bonos_clientes: hasta que quien organiza declara el cobro no hay
--    nada que reservar_clase() pueda gastar. Al confirmar se crea la fila normal de bonos_clientes (mismas reglas).
--  · bonos_efectivo es además el registro de ventas declaradas (foto del precio y de las sesiones).
-- Redefine: generar_notificacion (la de sql/092 + dos categorías; no reejecutar 092 después) y adquirir_bono
-- (la de sql/063 que ya no regala bonos con precio).
-- Caducidad: la valida el servidor en cada operación y consulta. El cron solo adelanta el aviso
-- (sql/118_bonos_efectivo_cron.sql, aparte).
-- Reversión: sql/118_bonos_efectivo_reversion.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1) Tabla
-- ----------------------------------------------------------------------------
create table if not exists public.bonos_efectivo (
  id                  uuid primary key default gen_random_uuid(),
  bono_id             uuid references public.bonos(id) on delete set null,
  bono_cliente_id     uuid unique references public.bonos_clientes(id) on delete set null,
  -- Sin clave ajena a propósito: el registro de ventas se conserva aunque la cuenta se elimine.
  cliente_id          uuid not null,
  organizador_id      uuid not null,
  origen              text not null check (origen in ('solicitud', 'asignacion')),
  estado              text not null check (estado in ('pendiente', 'confirmada', 'rechazada', 'cancelada', 'caducada')),
  metodo_pago         text not null default 'efectivo' check (metodo_pago = 'efectivo'),
  -- Foto de lo adquirido.
  bono_nombre         text not null,
  bono_descripcion    text,
  precio_centimos     integer not null check (precio_centimos > 0),
  moneda              text not null default 'EUR',
  sesiones            integer,            -- null = ilimitadas
  plazo_dias          integer not null,   -- 0 = sin caducidad
  creada_en           timestamptz not null default now(),
  caduca_en           timestamptz,        -- solo solicitudes
  resuelta_en         timestamptz,
  -- Declaración de quien organiza; Ruleafit no verifica el dinero.
  cobro_declarado_en  timestamptz,
  cobro_declarado_por uuid,
  operacion           uuid unique,        -- evita duplicar una asignación al reintentar
  constraint bonos_efectivo_cobro check ((estado = 'confirmada') = (cobro_declarado_en is not null and cobro_declarado_por is not null)),
  constraint bonos_efectivo_solicitud check (origen <> 'solicitud' or caduca_en is not null),
  constraint bonos_efectivo_asignacion check (origen <> 'asignacion' or (estado = 'confirmada' and caduca_en is null))
);
create unique index if not exists bonos_efectivo_una_pendiente on public.bonos_efectivo (bono_id, cliente_id) where estado = 'pendiente';
create index if not exists bonos_efectivo_cliente_idx on public.bonos_efectivo (cliente_id, creada_en desc);
create index if not exists bonos_efectivo_organizador_idx on public.bonos_efectivo (organizador_id, creada_en desc);
create index if not exists bonos_efectivo_caducidad_idx on public.bonos_efectivo (caduca_en) where estado = 'pendiente';

-- Sin políticas: nadie lee ni escribe la tabla desde la web; todo pasa por las funciones.
alter table public.bonos_efectivo enable row level security;
revoke all on public.bonos_efectivo from anon, authenticated;
grant select, insert, update, delete on public.bonos_efectivo to service_role;

-- Una operación resuelta no cambia de estado y la foto de lo adquirido no cambia nunca.
create or replace function public.proteger_bono_efectivo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.cliente_id is distinct from old.cliente_id or new.organizador_id is distinct from old.organizador_id
     or new.origen is distinct from old.origen or new.metodo_pago is distinct from old.metodo_pago
     or new.bono_nombre is distinct from old.bono_nombre or new.precio_centimos is distinct from old.precio_centimos
     or new.moneda is distinct from old.moneda or new.sesiones is distinct from old.sesiones
     or new.plazo_dias is distinct from old.plazo_dias or new.creada_en is distinct from old.creada_en
     or new.caduca_en is distinct from old.caduca_en
     or (new.bono_id is distinct from old.bono_id and new.bono_id is not null)
     or (old.estado <> 'pendiente' and (new.estado is distinct from old.estado
         or new.cobro_declarado_en is distinct from old.cobro_declarado_en
         or new.cobro_declarado_por is distinct from old.cobro_declarado_por
         or (new.bono_cliente_id is distinct from old.bono_cliente_id and new.bono_cliente_id is not null)))
  then
    raise exception 'Esta operación ya no se puede modificar.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_proteger_bono_efectivo on public.bonos_efectivo;
create trigger trg_proteger_bono_efectivo before update on public.bonos_efectivo
  for each row execute function public.proteger_bono_efectivo();

-- ----------------------------------------------------------------------------
-- 2) Notificaciones: la de sql/092 con las categorías 'bonos_solicitudes' (organizador) y 'bonos_cliente'.
--    Como el resto, la preferencia apaga solo el push; la campana conserva el aviso.
-- ----------------------------------------------------------------------------
create or replace function public.generar_notificacion(
  p_usuario_id uuid,
  p_tipo       text,
  p_titulo     text,
  p_cuerpo     text,
  p_url        text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_categoria text;
  v_critica   boolean := false;
  v_activa    boolean;
begin
  case p_tipo
    when 'sesion_publicada' then
      v_categoria := 'publicaciones';
    when 'recordatorio_sesion_24h' then
      v_categoria := 'recordatorio_24h';
    when 'recordatorio_sesion_7h' then
      v_categoria := 'recordatorio_7h';
    when 'recordatorio_sesion_2h' then
      v_categoria := 'recordatorio_2h';
    when 'recordatorio_sesion_24h_entrenador' then
      v_categoria := 'recordatorio_24h_entrenador';
    when 'recordatorio_sesion_7h_entrenador' then
      v_categoria := 'recordatorio_7h_entrenador';
    when 'recordatorio_sesion_2h_entrenador' then
      v_categoria := 'recordatorio_2h_entrenador';
    when 'recordatorio_sesion_10min_entrenador' then
      v_categoria := 'recordatorio_10min_entrenador';
    when 'plazas_agotadas' then
      v_categoria := 'plazas_agotadas';
    when 'solicitud_valoracion' then
      v_categoria := 'solicitud_valoracion';
    when 'aviso_organizador' then
      v_categoria := 'avisos_organizador';
    when 'plaza_libre' then
      v_categoria := 'avisos_plazas';
    when 'bono_solicitud' then
      v_categoria := 'bonos_solicitudes';
    when 'bono_aceptado', 'bono_rechazado', 'bono_asignado', 'bono_caducado' then
      v_categoria := 'bonos_cliente';
    when 'sesion_cancelada', 'sesion_cancelada_minimo', 'sesion_cancelada_minimo_entrenador' then
      v_categoria := 'criticas';
      v_critica := true;
    else
      v_categoria := 'otras';
      v_critica := true;
  end case;

  begin
    insert into notificaciones_historial (usuario_id, tipo, titulo, cuerpo, url)
    values (p_usuario_id, p_tipo, p_titulo, p_cuerpo, p_url);
  exception when others then null; end;

  if v_critica then
    v_activa := true;
  else
    select coalesce(
      (select activo from preferencias_notificaciones
        where usuario_id = p_usuario_id and categoria = v_categoria),
      true
    ) into v_activa;
  end if;

  if v_activa then
    begin
      insert into notificaciones_cola (usuario_id, tipo, titulo, cuerpo, url)
      values (p_usuario_id, p_tipo, p_titulo, p_cuerpo, p_url);
    exception when others then null; end;
  end if;
end;
$$;

-- Un fallo al avisar nunca deshace ni repite la operación.
create or replace function public.avisar_bono(p_usuario uuid, p_tipo text, p_titulo text, p_cuerpo text, p_url text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    perform public.generar_notificacion(p_usuario, p_tipo, p_titulo, p_cuerpo, p_url);
  exception when others then
    raise warning 'avisar_bono: %', sqlerrm;
  end;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3) Utilidades internas
-- ----------------------------------------------------------------------------
create or replace function public.nombre_bono(p_sesiones integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p_sesiones is null then 'Bono de sesiones ilimitadas'
              when p_sesiones = 1 then 'Bono de 1 sesión'
              else 'Bono de ' || p_sesiones || ' sesiones' end
$$;

create or replace function public.hay_bloqueo_entre(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.bloqueos
                  where (bloqueador_id = a and bloqueado_id = b) or (bloqueador_id = b and bloqueado_id = a))
$$;

-- ¿Se puede vender en efectivo? Retirado o gratuito no. Con pagos online activos, vender bonos sigue exigiendo Pro.
create or replace function public.bono_vendible_en_efectivo(p_bono uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.bonos b
     where b.id = p_bono and b.activo and coalesce(b.precio, 0) > 0
       and (not coalesce((select pagos_activos from public.config_pagos where id), false)
            or public.pro_activo(b.trainer_id)))
$$;

-- Marca como caducadas las solicitudes vencidas (de una persona o todas) y avisa una sola vez.
create or replace function public.caducar_solicitudes_bono(p_usuario uuid default null)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  r   record;
  v_n integer := 0;
begin
  for r in
    update public.bonos_efectivo s
       set estado = 'caducada', resuelta_en = clock_timestamp()
     where s.id in (select x.id from public.bonos_efectivo x
                     where x.estado = 'pendiente' and x.caduca_en <= clock_timestamp()
                       and (p_usuario is null or x.cliente_id = p_usuario or x.organizador_id = p_usuario)
                     order by x.id
                       for update skip locked)
    returning s.cliente_id, s.organizador_id, s.bono_nombre
  loop
    v_n := v_n + 1;
    if exists (select 1 from auth.users where id = r.cliente_id)
       and not public.hay_bloqueo_entre(r.cliente_id, r.organizador_id) then
      perform public.avisar_bono(r.cliente_id, 'bono_caducado', 'Tu solicitud de bono ha caducado',
        'La solicitud del bono «' || r.bono_nombre || '» ha caducado porque no se confirmó a tiempo. Puedes solicitarlo de nuevo.',
        '/mis-reservas?pestana=bonos');
    end if;
  end loop;
  return v_n;
end;
$$;

-- Crea el bono utilizable. Misma fecha de fin que la compra online (sql/107). Solo se llama desde aquí.
create or replace function public.crear_bono_cliente_efectivo(p_bono uuid, p_cliente uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bono public.bonos%rowtype;
  v_id   uuid;
begin
  select * into v_bono from public.bonos where id = p_bono;
  -- El candado de sql/107 (con pagos activos solo se adquiere pagando) admite esta vía declarada por quien organiza.
  perform set_config('ruleafit.bono_pagado', '1', true);
  insert into public.bonos_clientes (bono_id, cliente_id, fecha_inicio, fecha_fin, sesiones_total)
  values (v_bono.id, p_cliente, now(),
          case when v_bono.plazo_dias = 0 then timestamptz '9999-12-31 00:00:00+00'
               else now() + make_interval(days => v_bono.plazo_dias) end,
          v_bono.numero_sesiones)
  returning id into v_id;
  perform set_config('ruleafit.bono_pagado', '', true);
  return v_id;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4) Alumno
-- ----------------------------------------------------------------------------
-- Qué bonos de un organizador admiten la solicitud en efectivo.
create or replace function public.bonos_en_efectivo(p_trainer uuid)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select b.id from public.bonos b
   where b.trainer_id = p_trainer and public.bono_vendible_en_efectivo(b.id)
     and not public.hay_bloqueo_entre(b.trainer_id, auth.uid())
$$;

create or replace function public.solicitar_bono_efectivo(p_bono_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_usuario uuid := auth.uid();
  v_bono    public.bonos%rowtype;
  v_sol     public.bonos_efectivo%rowtype;
  v_nombre  text;
  v_alias   text;
begin
  if v_usuario is null then
    raise exception 'Debes iniciar sesión.' using errcode = '28000';
  end if;
  perform pg_advisory_xact_lock(hashtext('bono_efectivo:' || v_usuario::text));
  select * into v_bono from public.bonos where id = p_bono_id for share;
  if not found or public.hay_bloqueo_entre(v_bono.trainer_id, v_usuario)
     or not public.bono_vendible_en_efectivo(p_bono_id) then
    raise exception 'Este bono no está disponible.' using errcode = 'P0001';
  end if;
  if v_bono.trainer_id = v_usuario then
    raise exception 'No puedes solicitar tu propio bono.' using errcode = '42501';
  end if;

  perform public.caducar_solicitudes_bono(v_usuario);
  select * into v_sol from public.bonos_efectivo
   where bono_id = p_bono_id and cliente_id = v_usuario and estado = 'pendiente';
  if found then
    return jsonb_build_object('ok', true, 'resultado', 'ya_pendiente', 'id', v_sol.id, 'caduca_en', v_sol.caduca_en);
  end if;
  -- Frenos contra el abuso (cada solicitud avisa a quien organiza).
  if (select count(*) from public.bonos_efectivo where cliente_id = v_usuario and estado = 'pendiente') >= 10 then
    raise exception 'Tienes demasiadas solicitudes pendientes. Cancela alguna antes de pedir otra.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.bonos_efectivo
       where cliente_id = v_usuario and bono_id = p_bono_id and origen = 'solicitud'
         and creada_en > now() - interval '24 hours') >= 5 then
    raise exception 'Has pedido este bono muchas veces hoy. Habla con quien organiza.' using errcode = 'P0001';
  end if;

  v_nombre := public.nombre_bono(v_bono.numero_sesiones);
  insert into public.bonos_efectivo (bono_id, cliente_id, organizador_id, origen, estado, bono_nombre, bono_descripcion,
                                     precio_centimos, sesiones, plazo_dias, creada_en, caduca_en)
  values (v_bono.id, v_usuario, v_bono.trainer_id, 'solicitud', 'pendiente', v_nombre, v_bono.descripcion,
          round(v_bono.precio * 100)::integer, v_bono.numero_sesiones, v_bono.plazo_dias,
          now(), now() + interval '168 hours')   -- 7 días exactos, sin depender del cambio de hora
  returning * into v_sol;

  select username into v_alias from public.perfiles where id = v_usuario;
  perform public.avisar_bono(v_bono.trainer_id, 'bono_solicitud', 'Nueva solicitud de bono',
    '@' || coalesce(v_alias, 'usuario') || ' ha solicitado el bono «' || v_nombre || '» para pagar en efectivo.',
    '/mis-clases?pestana=bonos&solicitudes=' || v_bono.id);
  return jsonb_build_object('ok', true, 'resultado', 'solicitada', 'id', v_sol.id, 'caduca_en', v_sol.caduca_en);
end;
$$;

create or replace function public.cancelar_solicitud_bono(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_usuario uuid := auth.uid();
  v_sol     public.bonos_efectivo%rowtype;
begin
  if v_usuario is null then
    raise exception 'Debes iniciar sesión.' using errcode = '28000';
  end if;
  select * into v_sol from public.bonos_efectivo where id = p_id and cliente_id = v_usuario for update;
  if not found then
    raise exception 'La solicitud no existe.' using errcode = 'P0002';
  end if;
  if v_sol.estado = 'cancelada' then
    return jsonb_build_object('ok', true, 'resultado', 'cancelada');
  end if;
  if v_sol.estado = 'pendiente' and v_sol.caduca_en <= clock_timestamp() then
    perform public.caducar_solicitudes_bono(v_usuario);
    return jsonb_build_object('ok', false, 'resultado', 'caducada');
  end if;
  if v_sol.estado <> 'pendiente' then
    raise exception 'Esta solicitud ya está resuelta.' using errcode = 'P0001';
  end if;
  update public.bonos_efectivo set estado = 'cancelada', resuelta_en = clock_timestamp() where id = p_id;
  return jsonb_build_object('ok', true, 'resultado', 'cancelada');
end;
$$;

-- Solicitudes propias (las asignaciones directas se ven como bonos normales).
create or replace function public.mis_solicitudes_bono()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_usuario uuid := auth.uid();
begin
  if v_usuario is null then
    raise exception 'Debes iniciar sesión.' using errcode = '28000';
  end if;
  perform public.caducar_solicitudes_bono(v_usuario);
  return jsonb_build_object(
    -- Bonos propios que se pagaron en efectivo (para etiquetarlos).
    'en_efectivo', coalesce((select jsonb_agg(s.bono_cliente_id) from public.bonos_efectivo s
                              where s.cliente_id = v_usuario and s.bono_cliente_id is not null), '[]'::jsonb),
    'solicitudes', coalesce((
      select jsonb_agg(to_jsonb(x) order by x.creada_en desc)
        from (select s.id, s.bono_id, s.bono_nombre, s.bono_descripcion, s.precio_centimos, s.estado,
                     s.creada_en, s.caduca_en, s.resuelta_en, p.username as organizador,
                     (s.bono_id is not null and public.bono_vendible_en_efectivo(s.bono_id)) as disponible
                from public.bonos_efectivo s
                left join public.perfiles p on p.id = s.organizador_id
               where s.cliente_id = v_usuario and s.origen = 'solicitud' and s.estado <> 'confirmada'
                 and not public.hay_bloqueo_entre(s.organizador_id, v_usuario)
               order by s.creada_en desc limit 50) x), '[]'::jsonb));
end;
$$;

-- ----------------------------------------------------------------------------
-- 5) Quien organiza
-- ----------------------------------------------------------------------------
create or replace function public.solicitudes_de_mis_bonos()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_usuario uuid := auth.uid();
begin
  if v_usuario is null then
    raise exception 'Debes iniciar sesión.' using errcode = '28000';
  end if;
  perform public.caducar_solicitudes_bono(v_usuario);
  return coalesce((
    select jsonb_agg(to_jsonb(x) order by x.creada_en desc)
      from (select s.id, s.bono_id, s.bono_cliente_id, s.bono_nombre, s.precio_centimos, s.sesiones, s.origen, s.estado,
                   s.creada_en, s.caduca_en, s.resuelta_en, s.cobro_declarado_en,
                   -- Quien te ha bloqueado no existe para ti; el apunte se conserva sin su nombre.
                   case when exists (select 1 from public.bloqueos b where b.bloqueador_id = s.cliente_id and b.bloqueado_id = v_usuario)
                        then 'usuario no disponible' else coalesce(p.username, 'usuario eliminado') end as cliente
              from public.bonos_efectivo s
              left join public.perfiles p on p.id = s.cliente_id
             where s.organizador_id = v_usuario
             order by (s.estado = 'pendiente') desc, s.creada_en desc limit 500) x), '[]'::jsonb);
end;
$$;

create or replace function public.confirmar_cobro_bono_efectivo(p_id uuid, p_he_cobrado boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_usuario uuid := auth.uid();
  v_sol     public.bonos_efectivo%rowtype;
  v_bono    public.bonos%rowtype;
  v_bc      uuid;
begin
  if v_usuario is null then
    raise exception 'Debes iniciar sesión.' using errcode = '28000';
  end if;
  if p_he_cobrado is not true then
    raise exception 'Confirma que has recibido el pago.' using errcode = 'P0001';
  end if;
  select * into v_sol from public.bonos_efectivo where id = p_id and organizador_id = v_usuario for update;
  if not found then
    raise exception 'La solicitud no existe.' using errcode = 'P0002';
  end if;
  if v_sol.estado = 'confirmada' then
    return jsonb_build_object('ok', true, 'resultado', 'ya_confirmada', 'bono_cliente_id', v_sol.bono_cliente_id);
  end if;
  if v_sol.estado = 'caducada' then
    return jsonb_build_object('ok', false, 'resultado', 'caducada');
  end if;
  if v_sol.estado <> 'pendiente' then
    raise exception 'Esta solicitud ya no se puede aceptar.' using errcode = 'P0001';
  end if;
  -- clock_timestamp(): cuenta el instante real, aunque la petición haya esperado el bloqueo.
  if v_sol.caduca_en <= clock_timestamp() then
    perform public.caducar_solicitudes_bono(v_usuario);
    return jsonb_build_object('ok', false, 'resultado', 'caducada');
  end if;

  select * into v_bono from public.bonos where id = v_sol.bono_id and trainer_id = v_usuario for share;
  if not found then
    raise exception 'El bono ya no existe.' using errcode = 'P0001';
  end if;
  if v_bono.numero_sesiones is distinct from v_sol.sesiones or v_bono.plazo_dias is distinct from v_sol.plazo_dias then
    raise exception 'Has cambiado las condiciones del bono desde la solicitud. Recházala y pide que lo solicite de nuevo.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from auth.users where id = v_sol.cliente_id)
     or public.hay_bloqueo_entre(v_usuario, v_sol.cliente_id) then
    raise exception 'Este usuario ya no puede recibir el bono.' using errcode = 'P0001';
  end if;
  if coalesce((select pagos_activos from public.config_pagos where id), false) and not public.pro_activo(v_usuario) then
    raise exception 'Para vender bonos necesitas la suscripción Pro activa.' using errcode = 'P0001';
  end if;

  v_bc := public.crear_bono_cliente_efectivo(v_bono.id, v_sol.cliente_id);
  update public.bonos_efectivo
     set estado = 'confirmada', bono_cliente_id = v_bc, resuelta_en = clock_timestamp(),
         cobro_declarado_en = clock_timestamp(), cobro_declarado_por = v_usuario
   where id = p_id;
  perform public.avisar_bono(v_sol.cliente_id, 'bono_aceptado', '¡Tu bono ha sido aceptado!',
    'Tu bono «' || v_sol.bono_nombre || '» ya está activo. Puedes utilizarlo para reservar tus clases.',
    '/mis-reservas?pestana=bonos&bono=' || v_bc);
  return jsonb_build_object('ok', true, 'resultado', 'confirmada', 'bono_cliente_id', v_bc);
end;
$$;

create or replace function public.rechazar_solicitud_bono(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_usuario uuid := auth.uid();
  v_sol     public.bonos_efectivo%rowtype;
begin
  if v_usuario is null then
    raise exception 'Debes iniciar sesión.' using errcode = '28000';
  end if;
  select * into v_sol from public.bonos_efectivo where id = p_id and organizador_id = v_usuario for update;
  if not found then
    raise exception 'La solicitud no existe.' using errcode = 'P0002';
  end if;
  if v_sol.estado = 'rechazada' then
    return jsonb_build_object('ok', true, 'resultado', 'rechazada');
  end if;
  if v_sol.estado = 'caducada' then
    return jsonb_build_object('ok', false, 'resultado', 'caducada');
  end if;
  if v_sol.estado <> 'pendiente' then
    raise exception 'Esta solicitud ya está resuelta.' using errcode = 'P0001';
  end if;
  if v_sol.caduca_en <= clock_timestamp() then
    perform public.caducar_solicitudes_bono(v_usuario);
    return jsonb_build_object('ok', false, 'resultado', 'caducada');
  end if;
  update public.bonos_efectivo set estado = 'rechazada', resuelta_en = clock_timestamp() where id = p_id;
  perform public.avisar_bono(v_sol.cliente_id, 'bono_rechazado', 'Tu solicitud de bono ha sido rechazada',
    'El organizador ha rechazado tu solicitud del bono «' || v_sol.bono_nombre || '». Puedes contactar con él para más información.',
    '/mis-reservas?pestana=bonos');
  return jsonb_build_object('ok', true, 'resultado', 'rechazada');
end;
$$;

-- Buscador para asignar: solo desde un bono propio, mínimo 3 caracteres, por el principio del @usuario, 8 como mucho.
create or replace function public.buscar_usuarios_para_bono(p_bono_id uuid, p_texto text)
returns table (id uuid, username text, foto_url text)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_usuario uuid := auth.uid();
  v_texto   text := lower(ltrim(btrim(coalesce(p_texto, '')), '@'));
begin
  if v_usuario is null then
    raise exception 'Debes iniciar sesión.' using errcode = '28000';
  end if;
  if not exists (select 1 from public.bonos b where b.id = p_bono_id and b.trainer_id = v_usuario) then
    raise exception 'El bono no existe.' using errcode = 'P0002';
  end if;
  if v_texto !~ '^[a-z0-9_]{3,20}$' then
    return;
  end if;
  return query
    select p.id, p.username, p.foto_url
      from public.perfiles p
     where lower(p.username) like replace(v_texto, '_', '\_') || '%'
       and p.id <> v_usuario
       and not public.hay_bloqueo_entre(v_usuario, p.id)
     order by (lower(p.username) = v_texto) desc, lower(p.username)
     limit 8;
end;
$$;

create or replace function public.asignar_bono_efectivo(
  p_bono_id uuid, p_cliente_id uuid, p_he_cobrado boolean, p_operacion uuid, p_repetir boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_usuario uuid := auth.uid();
  v_bono    public.bonos%rowtype;
  v_sol     public.bonos_efectivo%rowtype;
  v_bc      uuid;
  v_nombre  text;
begin
  if v_usuario is null then
    raise exception 'Debes iniciar sesión.' using errcode = '28000';
  end if;
  if p_he_cobrado is not true then
    raise exception 'Confirma que has recibido el pago.' using errcode = 'P0001';
  end if;
  if p_operacion is null then
    raise exception 'Falta el identificador de la operación.' using errcode = 'P0001';
  end if;
  select * into v_bono from public.bonos where id = p_bono_id and trainer_id = v_usuario for share;
  if not found then
    raise exception 'El bono no existe.' using errcode = 'P0002';
  end if;
  if p_cliente_id = v_usuario or not exists (select 1 from public.perfiles where id = p_cliente_id)
     or public.hay_bloqueo_entre(v_usuario, p_cliente_id) then
    raise exception 'No se puede asignar a este usuario.' using errcode = 'P0001';
  end if;
  -- Mismo candado que la solicitud del alumno: no se cruzan.
  perform pg_advisory_xact_lock(hashtext('bono_efectivo:' || p_cliente_id::text));

  select * into v_sol from public.bonos_efectivo where operacion = p_operacion;
  if found then
    if v_sol.organizador_id <> v_usuario or v_sol.bono_id is distinct from p_bono_id or v_sol.cliente_id <> p_cliente_id then
      raise exception 'Operación no válida.' using errcode = 'P0001';
    end if;
    return jsonb_build_object('ok', true, 'resultado', 'ya_asignado', 'bono_cliente_id', v_sol.bono_cliente_id);
  end if;
  if not public.bono_vendible_en_efectivo(p_bono_id) then
    raise exception 'Este bono no se puede vender ahora: está desactivado, es gratuito o te falta el Plan Pro.' using errcode = 'P0001';
  end if;

  -- Freno contra avisos masivos a desconocidos.
  if (select count(*) from public.bonos_efectivo
       where organizador_id = v_usuario and origen = 'asignacion' and creada_en > now() - interval '24 hours') >= 100 then
    raise exception 'Has asignado muchos bonos hoy. Inténtalo mañana.' using errcode = 'P0001';
  end if;

  perform public.caducar_solicitudes_bono(p_cliente_id);
  select * into v_sol from public.bonos_efectivo
   where bono_id = p_bono_id and cliente_id = p_cliente_id and estado = 'pendiente';
  if found then
    return jsonb_build_object('ok', false, 'resultado', 'solicitud_pendiente', 'id', v_sol.id,
      'precio_centimos', v_sol.precio_centimos, 'sesiones', v_sol.sesiones, 'caduca_en', v_sol.caduca_en);
  end if;
  -- Compra repetida legítima: se permite, pero preguntando si aún le queda saldo de este mismo bono.
  if p_repetir is not true and exists (
    select 1 from public.bonos_clientes bc
     where bc.bono_id = p_bono_id and bc.cliente_id = p_cliente_id and bc.anulado_en is null and bc.fecha_fin >= now()
       and (v_bono.numero_sesiones is null
            or (select count(*) from public.reservas r
                 where r.bono_cliente_id = bc.id and (r.estado = 'activa' or r.cancelacion_tardia)) < v_bono.numero_sesiones)
  ) then
    return jsonb_build_object('ok', false, 'resultado', 'ya_tiene_activo');
  end if;

  v_nombre := public.nombre_bono(v_bono.numero_sesiones);
  v_bc := public.crear_bono_cliente_efectivo(v_bono.id, p_cliente_id);
  insert into public.bonos_efectivo (bono_id, bono_cliente_id, cliente_id, organizador_id, origen, estado, bono_nombre,
                                     bono_descripcion, precio_centimos, sesiones, plazo_dias, resuelta_en,
                                     cobro_declarado_en, cobro_declarado_por, operacion)
  values (v_bono.id, v_bc, p_cliente_id, v_usuario, 'asignacion', 'confirmada', v_nombre,
          v_bono.descripcion, round(v_bono.precio * 100)::integer, v_bono.numero_sesiones, v_bono.plazo_dias, now(),
          now(), v_usuario, p_operacion);
  perform public.avisar_bono(p_cliente_id, 'bono_asignado', '¡Tienes un nuevo bono activo!',
    'Tu organizador te ha asignado el bono «' || v_nombre || '». Ya puedes utilizarlo para reservar.',
    '/mis-reservas?pestana=bonos&bono=' || v_bc);
  return jsonb_build_object('ok', true, 'resultado', 'asignado', 'bono_cliente_id', v_bc);
end;
$$;

-- ----------------------------------------------------------------------------
-- 6) Bloqueos: las solicitudes pendientes entre ambos se cierran sin avisar.
-- ----------------------------------------------------------------------------
create or replace function public.cerrar_solicitudes_bono_por_bloqueo()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.bonos_efectivo set estado = 'rechazada', resuelta_en = clock_timestamp()
   where estado = 'pendiente'
     and ((organizador_id = new.bloqueador_id and cliente_id = new.bloqueado_id)
          or (organizador_id = new.bloqueado_id and cliente_id = new.bloqueador_id));
  return null;
end;
$$;
drop trigger if exists trg_cerrar_solicitudes_bono_por_bloqueo on public.bloqueos;
create trigger trg_cerrar_solicitudes_bono_por_bloqueo after insert on public.bloqueos
  for each row execute function public.cerrar_solicitudes_bono_por_bloqueo();

-- ----------------------------------------------------------------------------
-- 7) adquirir_bono (sql/063): sin esto, el alumno se daría a sí mismo un bono de pago sin que nadie confirme el cobro.
--    Solo cambia la comprobación del precio. Los bonos gratuitos y los ya adquiridos siguen igual.
-- ----------------------------------------------------------------------------
create or replace function public.adquirir_bono(p_bono_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_usuario_id      uuid;
  v_bono            record;
  v_bono_cliente_id uuid;
  v_fecha_fin       timestamptz;
begin
  v_usuario_id := auth.uid();
  if v_usuario_id is null then
    raise exception 'Debes iniciar sesión para adquirir un bono.' using errcode = '28000';
  end if;

  select id, trainer_id, plazo_dias, activo, precio
    into v_bono
    from public.bonos
    where id = p_bono_id
    for update;

  if not found then
    raise exception 'El bono no existe.' using errcode = 'P0002';
  end if;

  if not v_bono.activo then
    raise exception 'Este bono ya no está disponible.' using errcode = 'P0001';
  end if;

  if v_bono.trainer_id = v_usuario_id then
    raise exception 'No puedes adquirir tu propio bono.' using errcode = '42501';
  end if;

  if coalesce(v_bono.precio, 0) > 0 then
    raise exception 'Este bono es de pago: solicítalo con «Pagar en efectivo».' using errcode = 'P0001';
  end if;

  v_fecha_fin := case when v_bono.plazo_dias = 0 then timestamptz '9999-12-31 00:00:00+00'
                      else now() + (v_bono.plazo_dias || ' days')::interval end;

  insert into public.bonos_clientes (bono_id, cliente_id, fecha_inicio, fecha_fin)
  values (p_bono_id, v_usuario_id, now(), v_fecha_fin)
  returning id into v_bono_cliente_id;

  return jsonb_build_object(
    'ok', true,
    'bono_cliente_id', v_bono_cliente_id,
    'fecha_fin', v_fecha_fin
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- 8) Permisos
-- ----------------------------------------------------------------------------
do $$
declare
  f text;
begin
  foreach f in array array[
    'proteger_bono_efectivo()', 'generar_notificacion(uuid, text, text, text, text)',
    'avisar_bono(uuid, text, text, text, text)', 'nombre_bono(integer)', 'hay_bloqueo_entre(uuid, uuid)',
    'bono_vendible_en_efectivo(uuid)', 'caducar_solicitudes_bono(uuid)', 'crear_bono_cliente_efectivo(uuid, uuid)',
    'cerrar_solicitudes_bono_por_bloqueo()'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
  foreach f in array array[
    'bonos_en_efectivo(uuid)', 'solicitar_bono_efectivo(uuid)', 'cancelar_solicitud_bono(uuid)', 'mis_solicitudes_bono()',
    'solicitudes_de_mis_bonos()', 'confirmar_cobro_bono_efectivo(uuid, boolean)', 'rechazar_solicitud_bono(uuid)',
    'buscar_usuarios_para_bono(uuid, text)', 'asignar_bono_efectivo(uuid, uuid, boolean, uuid, boolean)',
    'adquirir_bono(uuid)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
