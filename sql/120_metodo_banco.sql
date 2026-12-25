-- ============================================================================
-- Ruleafit · 120_metodo_banco.sql
-- Guarda el método con el que se pagó según el aviso del banco (Ds_ProcessedPayMethod), tal cual, sin interpretar:
-- sus valores para Bizum y Google Pay están sin confirmar. cobros.metodo sigue siendo el botón que se pulsó.
-- Requiere sql/071. Repetible. Reversión: sql/120_metodo_banco_reversion.sql.
-- ============================================================================
alter table public.cobros add column if not exists metodo_banco text;
grant update (metodo_banco) on public.cobros to service_role;
