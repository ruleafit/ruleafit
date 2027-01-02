-- ============================================================================
-- Ruleafit · 131_foto_sesion.sql
-- Foto propia en las sesiones (opcional). Sin foto propia se usa la de la
-- categoría, como hasta ahora.
--
-- Qué hace:
--  1) clases.foto_url / foto_oculta / foto_revisada.
--  2) Foto favorita por usuario («usar siempre esta foto») en tabla privada.
--  3) Bucket público «fotos-sesiones» (máx. 2 MB, jpeg/png/webp) y sus políticas:
--     cada usuario solo escribe/borra en su carpeta <user_id>/.
--  4) Trigger que impide cambiar foto_url/foto_oculta/foto_revisada con UPDATE
--     directo; solo por las RPC de abajo o por el servidor (clave de servicio).
--  5) RPC fijar_foto_sesion (una sesión o una serie) y guardar_foto_favorita;
--     devuelven las URLs que se quedan sin uso para que el cliente borre el archivo.
--  6) Denuncia de foto (tipo 'foto_sesion' en public.denuncias, mismo panel y
--     mismo aviso por correo al administrador): con 2 denunciantes distintos la
--     foto se oculta sola (la sesión sigue activa con la foto de la categoría) y
--     se avisa al organizador. Solo el administrador la repone (foto_revisada).
--
-- NO toca editar_clase, editar_serie, publicar_serie, mis_clases ni pagos.
-- Reversión: sql/131_foto_sesion_reversion.sql. Verificación: _verificacion.sql.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1) Columnas
-- ----------------------------------------------------------------------------
alter table public.clases add column if not exists foto_url text;
alter table public.clases add column if not exists foto_oculta boolean not null default false;
alter table public.clases add column if not exists foto_revisada boolean not null default false;

alter table public.clases drop constraint if exists clases_foto_url_longitud;
alter table public.clases
  add constraint clases_foto_url_longitud check (foto_url is null or char_length(foto_url) <= 400);

-- ----------------------------------------------------------------------------
-- 2) Validación de URL: solo archivos del bucket y de la carpeta del propio usuario
-- ----------------------------------------------------------------------------
create or replace function public.foto_sesion_url_valida(p_url text, p_uid uuid)
returns boolean
language sql
immutable
set search_path = public
as $$
  select p_url ~ ('^https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/fotos-sesiones/'
                  || p_uid::text || '/[A-Za-z0-9._-]{1,120}$')
$$;

-- ----------------------------------------------------------------------------
-- 3) Foto favorita (privada)
-- ----------------------------------------------------------------------------
create table if not exists public.foto_sesion_favorita (
  usuario_id  uuid primary key references auth.users(id) on delete cascade,
  url         text not null check (char_length(url) <= 400),
  actualizada timestamptz not null default now()
);

alter table public.foto_sesion_favorita enable row level security;

drop policy if exists "ver mi foto favorita" on public.foto_sesion_favorita;
create policy "ver mi foto favorita"
  on public.foto_sesion_favorita
  for select
  to authenticated
  using (usuario_id = auth.uid());

revoke all on public.foto_sesion_favorita from public, anon, authenticated;
grant select on public.foto_sesion_favorita to authenticated;

-- ----------------------------------------------------------------------------
-- 4) Trigger de protección de columnas de foto
--    · INSERT directo: foto_oculta/foto_revisada siempre false; la URL debe ser
--      un archivo propio del bucket (o null).
--    · UPDATE directo: las tres columnas se conservan. Solo cambian con la marca
--      'ruleafit.foto_rpc' (RPC de abajo) o con la clave de servicio / SQL Editor.
-- ----------------------------------------------------------------------------
create or replace function public.proteger_foto_clase()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_restringido boolean := coalesce(auth.role(), '') in ('authenticated', 'anon');
  v_rpc         boolean := coalesce(current_setting('ruleafit.foto_rpc', true), '') = 'on';
begin
  if tg_op = 'INSERT' then
    if v_restringido and not v_rpc then
      new.foto_oculta := false;
      new.foto_revisada := false;
      if new.foto_url is not null and not public.foto_sesion_url_valida(new.foto_url, new.trainer_id) then
        raise exception 'La foto de la sesión no es válida.' using errcode = 'P0001';
      end if;
    end if;
    return new;
  end if;

  if v_restringido and not v_rpc then
    new.foto_url := old.foto_url;
    new.foto_oculta := old.foto_oculta;
    new.foto_revisada := old.foto_revisada;
  end if;
  return new;
end;
$$;

revoke all on function public.proteger_foto_clase() from public, anon, authenticated;

drop trigger if exists trg_proteger_foto_clase on public.clases;
create trigger trg_proteger_foto_clase
  before insert or update on public.clases
  for each row execute function public.proteger_foto_clase();

-- ----------------------------------------------------------------------------
-- 5) RPC de usuario
-- ----------------------------------------------------------------------------
-- URLs de un conjunto que ya no usa ninguna sesión del usuario ni su favorita.
create or replace function public.fotos_sesion_huerfanas(p_uid uuid, p_urls text[])
returns text[]
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(array_agg(u), '{}')
    from unnest(coalesce(p_urls, '{}')) as u
   where u is not null
     and not exists (select 1 from public.clases c where c.trainer_id = p_uid and c.foto_url = u)
     and not exists (select 1 from public.foto_sesion_favorita f where f.usuario_id = p_uid and f.url = u)
$$;

revoke all on function public.fotos_sesion_huerfanas(uuid, text[]) from public, anon, authenticated;

-- Pone (o quita, con null) la foto de una sesión o de varias de su serie.
-- Devuelve las URLs anteriores que se quedan sin uso (el cliente borra el archivo).
create or replace function public.fijar_foto_sesion(p_clase_id uuid, p_alcance text, p_url text)
returns text[]
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid     uuid := auth.uid();
  v_ids     uuid[];
  v_antiguas text[];
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión.' using errcode = '28000';
  end if;
  if p_url is not null and not public.foto_sesion_url_valida(p_url, v_uid) then
    raise exception 'La foto no es válida.' using errcode = 'P0001';
  end if;

  select array_agg(o.id) into v_ids from public.serie_sesiones_objetivo(p_clase_id, p_alcance) o;
  if v_ids is null then
    raise exception 'No hay sesiones a las que cambiar la foto (ya empezaron o están canceladas).' using errcode = 'P0001';
  end if;

  select coalesce(array_agg(distinct c.foto_url), '{}') into v_antiguas
    from public.clases c
   where c.id = any(v_ids) and c.foto_url is not null and c.foto_url is distinct from p_url;

  perform set_config('ruleafit.foto_rpc', 'on', true);
  update public.clases
     set foto_url = p_url, foto_oculta = false, foto_revisada = false
   where id = any(v_ids) and foto_url is distinct from p_url;
  perform set_config('ruleafit.foto_rpc', 'off', true);

  return public.fotos_sesion_huerfanas(v_uid, v_antiguas);
end;
$$;

revoke all on function public.fijar_foto_sesion(uuid, text, text) from public, anon;
grant execute on function public.fijar_foto_sesion(uuid, text, text) to authenticated;

-- Guarda (o quita, con null) la foto favorita para publicar.
create or replace function public.guardar_foto_favorita(p_url text)
returns text[]
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid     uuid := auth.uid();
  v_antigua text;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión.' using errcode = '28000';
  end if;
  if p_url is not null and not public.foto_sesion_url_valida(p_url, v_uid) then
    raise exception 'La foto no es válida.' using errcode = 'P0001';
  end if;

  select url into v_antigua from public.foto_sesion_favorita where usuario_id = v_uid;

  if p_url is null then
    delete from public.foto_sesion_favorita where usuario_id = v_uid;
  else
    insert into public.foto_sesion_favorita (usuario_id, url) values (v_uid, p_url)
    on conflict (usuario_id) do update set url = excluded.url, actualizada = now();
  end if;

  if v_antigua is null or v_antigua is not distinct from p_url then
    return '{}';
  end if;
  return public.fotos_sesion_huerfanas(v_uid, array[v_antigua]);
end;
$$;

revoke all on function public.guardar_foto_favorita(text) from public, anon;
grant execute on function public.guardar_foto_favorita(text) to authenticated;

-- ----------------------------------------------------------------------------
-- 6) Denuncias de foto (public.denuncias, tipo 'foto_sesion')
-- ----------------------------------------------------------------------------
alter table public.denuncias add column if not exists foto_denunciada text;

alter table public.denuncias drop constraint if exists denuncias_tipo_check;
alter table public.denuncias
  add constraint denuncias_tipo_check check (tipo in ('sesion', 'usuario', 'titulacion', 'foto_sesion'));

alter table public.denuncias drop constraint if exists denuncias_motivo_check;
alter table public.denuncias
  add constraint denuncias_motivo_check check (motivo in (
    'contenido_inapropiado', 'estafa', 'suplantacion', 'acoso', 'peligro', 'otro',
    'titulacion_falsa', 'datos_incorrectos',
    'foto_sexual', 'foto_drogas', 'foto_violenta', 'foto_menores', 'foto_derechos', 'foto_otro'));

-- Antes de guardar: el servidor fija a quién se denuncia y qué foto era.
create or replace function public.preparar_denuncia_foto()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clase public.clases%rowtype;
begin
  if new.tipo <> 'foto_sesion' then
    new.foto_denunciada := null;
    return new;
  end if;

  select * into v_clase from public.clases where id = new.objetivo_id;
  if not found or v_clase.foto_url is null or public.me_ha_bloqueado(v_clase.trainer_id) then
    raise exception 'Esa foto ya no está disponible.' using errcode = 'P0001';
  end if;
  if v_clase.trainer_id = new.denunciante_id then
    raise exception 'No puedes denunciar tu propia foto.' using errcode = 'P0001';
  end if;
  if v_clase.foto_revisada then
    raise exception 'Esta foto ya ha sido revisada por el equipo de Ruleafit.' using errcode = 'P0001';
  end if;
  if v_clase.foto_oculta then
    raise exception 'Esta foto ya está en revisión.' using errcode = 'P0001';
  end if;
  if new.motivo not like 'foto\_%' then
    raise exception 'Motivo no válido.' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(new.comentario, ''))) < 10 then
    raise exception 'Explica por qué denuncias la foto (al menos 10 caracteres).' using errcode = 'P0001';
  end if;

  new.usuario_denunciado_id := v_clase.trainer_id;
  new.foto_denunciada := v_clase.foto_url;
  new.estado := 'pendiente';
  return new;
end;
$$;

revoke all on function public.preparar_denuncia_foto() from public, anon, authenticated;

drop trigger if exists trg_preparar_denuncia_foto on public.denuncias;
create trigger trg_preparar_denuncia_foto
  before insert on public.denuncias
  for each row execute function public.preparar_denuncia_foto();

-- Después de guardar: con 2 denunciantes distintos pendientes sobre la MISMA foto, se oculta.
-- Blindado: si falla, la denuncia queda guardada igualmente (y llega al administrador).
create or replace function public.ocultar_foto_denunciada()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_n     integer;
  v_clase record;
begin
  if new.tipo <> 'foto_sesion' then
    return new;
  end if;

  begin
    select count(distinct d.denunciante_id) into v_n
      from public.denuncias d
     where d.tipo = 'foto_sesion' and d.objetivo_id = new.objetivo_id
       and d.foto_denunciada = new.foto_denunciada and d.estado = 'pendiente';

    if v_n >= 2 then
      perform set_config('ruleafit.foto_rpc', 'on', true);
      update public.clases
         set foto_oculta = true
       where id = new.objetivo_id and foto_url = new.foto_denunciada
         and not foto_revisada and not foto_oculta
       returning trainer_id, titulo into v_clase;
      perform set_config('ruleafit.foto_rpc', 'off', true);

      if v_clase.trainer_id is not null then
        perform public.generar_notificacion(
          v_clase.trainer_id,
          'foto_sesion_revision',
          'Tu foto está en revisión',
          'Hemos ocultado temporalmente la foto de tu sesión «' || v_clase.titulo
            || '» tras recibir denuncias. Mientras tanto se muestra la foto de la categoría. Ruleafit la revisará.',
          '/mis-clases'
        );
      end if;
    end if;
  exception when others then
    perform set_config('ruleafit.foto_rpc', 'off', true);
    raise warning 'ocultar_foto_denunciada: %', sqlerrm;
  end;
  return new;
end;
$$;

revoke all on function public.ocultar_foto_denunciada() from public, anon, authenticated;

drop trigger if exists trg_ocultar_foto_denunciada on public.denuncias;
create trigger trg_ocultar_foto_denunciada
  after insert on public.denuncias
  for each row execute function public.ocultar_foto_denunciada();

-- ----------------------------------------------------------------------------
-- 7) Almacén de fotos de sesiones
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-sesiones', 'fotos-sesiones', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "fotos-sesiones: lectura publica" on storage.objects;
create policy "fotos-sesiones: lectura publica"
  on storage.objects for select to public
  using (bucket_id = 'fotos-sesiones');

drop policy if exists "fotos-sesiones: subir la propia" on storage.objects;
create policy "fotos-sesiones: subir la propia"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos-sesiones' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "fotos-sesiones: borrar la propia" on storage.objects;
create policy "fotos-sesiones: borrar la propia"
  on storage.objects for delete to authenticated
  using (bucket_id = 'fotos-sesiones' and auth.uid()::text = (storage.foldername(name))[1]);
