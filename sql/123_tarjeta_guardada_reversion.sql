-- Reversión de sql/123: borra las referencias guardadas.
drop table if exists public.tarjetas_guardadas;
alter table public.cobros drop column if exists guardar_tarjeta;
