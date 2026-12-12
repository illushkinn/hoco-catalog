-- Telemetria del catalogo: eventos anonimos de uso (busquedas, vistas,
-- carrito, clics a WhatsApp). La escribe solo la funcion /api/track con
-- service_role; anon/authenticated no tienen acceso (sin politicas RLS).
create table if not exists public.web_events (
  id         uuid primary key default gen_random_uuid(),
  visitor_id text not null,
  session_id text,
  type       text not null,
  path       text,
  data       jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists web_events_type_created_idx
  on public.web_events (type, created_at desc);

create index if not exists web_events_visitor_created_idx
  on public.web_events (visitor_id, created_at desc);

alter table public.web_events enable row level security;
