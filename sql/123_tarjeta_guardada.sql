-- ============================================================================
-- Ruleafit · 123_tarjeta_guardada.sql
-- Pago por referencia: el banco guarda la tarjeta y Ruleafit solo conserva la referencia que devuelve (no sirve
-- fuera de este comercio), la caducidad y, si el banco las manda, las 4 últimas cifras. Una tarjeta por usuario y solo
-- si marca la casilla al pagar. La leen y la escriben solo las rutas del servidor. Requiere sql/071. Repetible.
-- Reversión: sql/123_tarjeta_guardada_reversion.sql.
-- ============================================================================
create table if not exists public.tarjetas_guardadas (
  usuario_id     uuid primary key references auth.users(id) on delete cascade,
  identificador  text not null,
  cof_txnid      text,
  caducidad      text check (caducidad ~ '^[0-9]{4}$'),   -- AAMM
  ultimos4       text check (ultimos4 ~ '^[0-9]{4}$'),
  guardada_en    timestamptz not null default now()
);
alter table public.tarjetas_guardadas enable row level security;
revoke all on public.tarjetas_guardadas from anon, authenticated;
grant select, insert, update, delete on public.tarjetas_guardadas to service_role;

-- El usuario marcó «guardar mi tarjeta» en este pago.
alter table public.cobros add column if not exists guardar_tarjeta boolean not null default false;
grant update (guardar_tarjeta) on public.cobros to service_role;
