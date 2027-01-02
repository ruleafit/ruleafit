-- Reversión de sql/131_foto_sesion.sql. Las columnas se conservan por seguridad
-- (se pueden borrar a mano si ninguna sesión tiene foto propia).
drop trigger if exists trg_ocultar_foto_denunciada on public.denuncias;
drop trigger if exists trg_preparar_denuncia_foto on public.denuncias;
drop trigger if exists trg_proteger_foto_clase on public.clases;
drop function if exists public.ocultar_foto_denunciada();
drop function if exists public.preparar_denuncia_foto();
drop function if exists public.proteger_foto_clase();
drop function if exists public.fijar_foto_sesion(uuid, text, text);
drop function if exists public.guardar_foto_favorita(text);
drop function if exists public.fotos_sesion_huerfanas(uuid, text[]);
drop function if exists public.foto_sesion_url_valida(text, uuid);
drop table if exists public.foto_sesion_favorita;
delete from public.denuncias where tipo = 'foto_sesion';
alter table public.denuncias drop constraint if exists denuncias_tipo_check;
alter table public.denuncias add constraint denuncias_tipo_check check (tipo in ('sesion', 'usuario', 'titulacion'));
alter table public.denuncias drop constraint if exists denuncias_motivo_check;
alter table public.denuncias add constraint denuncias_motivo_check check (motivo in (
  'contenido_inapropiado', 'estafa', 'suplantacion', 'acoso', 'peligro', 'otro', 'titulacion_falsa', 'datos_incorrectos'));
drop policy if exists "fotos-sesiones: lectura publica" on storage.objects;
drop policy if exists "fotos-sesiones: subir la propia" on storage.objects;
drop policy if exists "fotos-sesiones: borrar la propia" on storage.objects;
-- El bucket 'fotos-sesiones' se vacía y borra desde el panel de Storage.
