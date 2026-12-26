-- 130_cron_barrido_verificaciones.sql
-- Cada 10 minutos reanaliza UNA vez y, si sigue sin resolverse, avisa al administrador de las verificaciones pendientes cuyo
-- aviso no salió (página cerrada, conexión cortada, análisis demasiado largo).
-- Requiere pg_cron y pg_net. Sustituir <CRON_SECRET> por el valor real (no se
-- versiona). NO está ejecutado en ninguna base.
select cron.schedule(
  'barrido-verificaciones',
  '*/10 * * * *',
  $$
  select net.http_post(
    url     := 'https://www.ruleafit.com/api/verificaciones/barrido',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer <CRON_SECRET>'
    )
  );
  $$
);
