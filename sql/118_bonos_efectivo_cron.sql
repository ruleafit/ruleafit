-- ============================================================================
-- Ruleafit · 118_bonos_efectivo_cron.sql
-- OPCIONAL y SOLO con autorización expresa en producción. Cada 10 minutos marca como caducadas las solicitudes de
-- bono en efectivo con más de 168 h y avisa al alumno una vez. Sin este cron nada vencido se puede aceptar igualmente
-- (lo comprueba cada función) y el aviso sale cuando alguno de los dos abre su pantalla de bonos.
-- Es SQL puro: no llama a la web ni lleva secretos. Requiere sql/118 y pg_cron. Baja: 118_bonos_efectivo_cron_baja.sql
-- ============================================================================
select cron.schedule('caducar-solicitudes-bono', '*/10 * * * *', $$select public.caducar_solicitudes_bono();$$);
