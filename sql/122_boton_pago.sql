-- ============================================================================
-- Ruleafit · 122_boton_pago.sql
-- Anota qué botón de pago se pulsó (tarjeta, bizum o googlepay). El banco no lo distingue en su aviso: tarjeta y
-- Google Pay llegan igual. cobros.metodo no cambia. Requiere sql/071. Repetible. Reversión: sql/122_boton_pago_reversion.sql.
-- ============================================================================
alter table public.cobros add column if not exists boton_pago text;
grant update (boton_pago) on public.cobros to service_role;
