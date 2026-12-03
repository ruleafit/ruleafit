-- Verificación de 118 (solo lectura). Es una sola fila: todas las columnas deben salir true.
select (select relrowsecurity from pg_class where oid = 'public.bonos_efectivo'::regclass) as rls_activa,
       not has_table_privilege('authenticated', 'public.bonos_efectivo', 'select')
         and not has_table_privilege('anon', 'public.bonos_efectivo', 'select') as tabla_cerrada,
       has_function_privilege('authenticated', 'public.solicitar_bono_efectivo(uuid)', 'execute') as solicitar,
       has_function_privilege('authenticated', 'public.asignar_bono_efectivo(uuid, uuid, boolean, uuid, boolean)', 'execute') as asignar,
       not has_function_privilege('anon', 'public.solicitar_bono_efectivo(uuid)', 'execute')
         and not has_function_privilege('anon', 'public.buscar_usuarios_para_bono(uuid, text)', 'execute') as anonimo_bloqueado,
       not has_function_privilege('authenticated', 'public.crear_bono_cliente_efectivo(uuid, uuid)', 'execute')
         and not has_function_privilege('authenticated', 'public.caducar_solicitudes_bono(uuid)', 'execute')
         and not has_function_privilege('authenticated', 'public.generar_notificacion(uuid, text, text, text, text)', 'execute') as internas_cerradas,
       position('bonos_cliente' in pg_get_functiondef('public.generar_notificacion(uuid, text, text, text, text)'::regprocedure)) > 0 as avisos,
       position('Pagar en efectivo' in pg_get_functiondef('public.adquirir_bono(uuid)'::regprocedure)) > 0 as adquirir_solo_gratis;
