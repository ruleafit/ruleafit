-- Verificación de 132: la función contiene la actualización de la cabecera (debe devolver true).
select position('series_sesiones s' in pg_get_functiondef('public.editar_serie(uuid,text,jsonb)'::regprocedure)) > 0 as cabecera_se_actualiza;
