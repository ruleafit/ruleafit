-- Baja del cron de 118_bonos_efectivo_cron.sql.
select cron.unschedule('caducar-solicitudes-bono') where exists (select 1 from cron.job where jobname = 'caducar-solicitudes-bono');
