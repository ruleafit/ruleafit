-- ============================================================================
-- Reversión de sql/118. Quita las funciones y devuelve generar_notificacion (sql/092) y adquirir_bono (sql/063).
-- NO borra datos: la tabla bonos_efectivo (registro de ventas declaradas y solicitudes) y los bonos ya activados se
-- conservan. Las solicitudes pendientes quedan sin poder aceptarse. Antes: 118_bonos_efectivo_cron_baja.sql si se
-- instaló el cron, y publicar la web anterior. Ojo: vuelve a permitir «Adquirir» gratis bonos con precio.
-- ============================================================================
drop trigger if exists trg_cerrar_solicitudes_bono_por_bloqueo on public.bloqueos;
drop function if exists public.cerrar_solicitudes_bono_por_bloqueo();
drop function if exists public.asignar_bono_efectivo(uuid, uuid, boolean, uuid, boolean);
drop function if exists public.buscar_usuarios_para_bono(uuid, text);
drop function if exists public.rechazar_solicitud_bono(uuid);
drop function if exists public.confirmar_cobro_bono_efectivo(uuid, boolean);
drop function if exists public.solicitudes_de_mis_bonos();
drop function if exists public.mis_solicitudes_bono();
drop function if exists public.cancelar_solicitud_bono(uuid);
drop function if exists public.solicitar_bono_efectivo(uuid);
drop function if exists public.bonos_en_efectivo(uuid);
drop function if exists public.crear_bono_cliente_efectivo(uuid, uuid);
drop function if exists public.caducar_solicitudes_bono(uuid);
drop function if exists public.bono_vendible_en_efectivo(uuid);
drop function if exists public.hay_bloqueo_entre(uuid, uuid);
drop function if exists public.nombre_bono(integer);
drop function if exists public.avisar_bono(uuid, text, text, text, text);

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

  select id, trainer_id, plazo_dias, activo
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

  v_fecha_fin := now() + (v_bono.plazo_dias || ' days')::interval;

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
