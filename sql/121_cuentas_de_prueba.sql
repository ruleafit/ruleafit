-- ============================================================================
-- Ruleafit · 121_cuentas_de_prueba.sql
-- Límite de cobros para probar en real: solo pueden iniciar un pago (sesión, bono, Pro o renovación de Pro)
-- las cuentas de pagos_cuentas_prueba, mientras config_pagos.cobros_abiertos sea false.
-- Cerrado por defecto: sin fila de configuración y sin cuentas en la lista, no paga nadie.
-- No sustituye a pagos_activos (interruptor) ni a parada_cobros (freno).
-- Requiere sql/071, 099 y 107. Repetible. Reversión: sql/121_cuentas_de_prueba_reversion.sql.
--
--   Añadir una cuenta:  insert into public.pagos_cuentas_prueba (usuario_id, nota)
--                       select id, 'prueba' from auth.users where email = '<correo>';
--   Abrir a todos:      update public.config_pagos set cobros_abiertos = true where id;
-- ============================================================================
alter table public.config_pagos add column if not exists cobros_abiertos boolean not null default false;

create table if not exists public.pagos_cuentas_prueba (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  nota       text,
  creada_en  timestamptz not null default now()
);
-- Solo servidor: sin políticas y sin permisos para anon ni authenticated.
alter table public.pagos_cuentas_prueba enable row level security;
revoke all on public.pagos_cuentas_prueba from public, anon, authenticated;
grant select, insert, update, delete on public.pagos_cuentas_prueba to service_role;

-- Un único punto para todos los caminos de cobro: al insertar el pago, venga de la función que venga.
create or replace function public.exigir_cuenta_habilitada()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario uuid := case tg_table_name when 'cobros' then (to_jsonb(new) ->> 'cliente_id')::uuid
                                       else (to_jsonb(new) ->> 'usuario_id')::uuid end;
begin
  if exists (select 1 from public.config_pagos c where c.id and c.cobros_abiertos) then
    return new;
  end if;
  if exists (select 1 from public.pagos_cuentas_prueba p where p.usuario_id = v_usuario) then
    return new;
  end if;
  raise exception 'Los pagos todavía no están disponibles.' using errcode = 'P0001';
end;
$$;
revoke all on function public.exigir_cuenta_habilitada() from public, anon, authenticated;

drop trigger if exists cobros_cuenta_habilitada on public.cobros;
create trigger cobros_cuenta_habilitada before insert on public.cobros
  for each row execute function public.exigir_cuenta_habilitada();

drop trigger if exists pagos_pro_cuenta_habilitada on public.pagos_pro;
create trigger pagos_pro_cuenta_habilitada before insert on public.pagos_pro
  for each row execute function public.exigir_cuenta_habilitada();
