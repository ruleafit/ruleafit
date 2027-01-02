-- Verificación de sql/131 (solo lectura): debe devolver 7 filas con ok = true.
select 'columnas clases' as comprobacion,
  (select count(*) = 3 from information_schema.columns where table_schema='public' and table_name='clases' and column_name in ('foto_url','foto_oculta','foto_revisada')) as ok
union all select 'tabla favorita', to_regclass('public.foto_sesion_favorita') is not null
union all select 'rpc fijar_foto_sesion', to_regprocedure('public.fijar_foto_sesion(uuid,text,text)') is not null
union all select 'rpc guardar_foto_favorita', to_regprocedure('public.guardar_foto_favorita(text)') is not null
union all select 'triggers', (select count(*) = 3 from pg_trigger where tgname in ('trg_proteger_foto_clase','trg_preparar_denuncia_foto','trg_ocultar_foto_denunciada'))
union all select 'bucket', exists (select 1 from storage.buckets where id='fotos-sesiones' and public)
union all select 'politicas storage', (select count(*) = 3 from pg_policies where schemaname='storage' and tablename='objects' and policyname like 'fotos-sesiones:%');
