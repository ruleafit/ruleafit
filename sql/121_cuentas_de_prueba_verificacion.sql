-- Comprobación de sql/121 (solo lectura). Todo debe salir true salvo las dos últimas columnas, que informan.
select
  (select count(*) = 2 from pg_trigger where tgname in ('cobros_cuenta_habilitada', 'pagos_pro_cuenta_habilitada')
     and tgenabled = 'O') as triggers_puestos,
  not has_table_privilege('anon', 'public.pagos_cuentas_prueba', 'select') as anon_sin_acceso,
  not has_table_privilege('authenticated', 'public.pagos_cuentas_prueba', 'insert') as usuario_no_se_apunta,
  (select relrowsecurity from pg_class where oid = 'public.pagos_cuentas_prueba'::regclass) as rls_activa,
  (select cobros_abiertos from public.config_pagos where id) as abierto_a_todos,
  (select count(*) from public.pagos_cuentas_prueba) as cuentas_habilitadas;
