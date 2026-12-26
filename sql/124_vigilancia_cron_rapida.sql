-- 124. La revisión de salud (sql/099, redefinida en 117) recorría todo el historial de pg_cron y superaba los
-- 8 s de límite de la API (error 57014) con unas 700.000 filas. Ahora solo mira las últimas 5.000 ejecuciones
-- (por clave primaria), que cubren de sobra la última hora. Reejecutar 099 o 117 obliga a volver a ejecutar 124.
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.revisar_salud_pagos()'::regprocedure);
  if d like '%max(runid)%' then return; end if;
  n := replace(d, 'on d.jobid = j.jobid and d.start_time',
    'on d.jobid = j.jobid and d.runid > (select max(runid) from cron.job_run_details) - 5000 and d.start_time');
  if n = d then raise exception '124: no se ha encontrado la consulta a sustituir'; end if;
  execute n;
end $$;
