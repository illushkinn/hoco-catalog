-- Hoco Catalog v2 — esquema inicial
-- Ejecutar una sola vez en Supabase → SQL Editor → New query → Run.
-- No borra datos: usa IF NOT EXISTS / DO blocks.

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

do $$ begin
  create type public.catalog_source as enum ('hoco', 'supplier');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.product_status as enum ('available', 'out_of_stock', 'discontinued');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.price_currency as enum ('ARS', 'USD');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Catálogo
-- ---------------------------------------------------------------------------

create table if not exists public.categories (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  name          text not null,
  description   text,
  source        public.catalog_source not null default 'hoco',
  image_url     text,
  is_published  boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.categories is 'Categorías del catálogo (Hoco y proveedor mayorista).';

create table if not exists public.families (
  id            uuid primary key default gen_random_uuid(),
  category_id   uuid not null references public.categories(id) on delete restrict,
  slug          text not null unique,
  name          text not null,
  description   text,
  source        public.catalog_source not null default 'supplier',
  source_sheet  text,
  image_url     text,
  price_note    text,
  status        public.product_status not null default 'available',
  attributes    jsonb not null default '{}'::jsonb,
  is_published  boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.families is 'Familia o modelo: agrupa variantes (modelo/color) y se muestra como una card.';
comment on column public.families.price_note is 'Nota de la hoja del proveedor (ej: PRECIO FINAL CON IMPUESTOS).';
comment on column public.families.attributes is 'Datos flexibles: compatibilidad, connector, video_url, poster_url, etc.';

create table if not exists public.variants (
  id            uuid primary key default gen_random_uuid(),
  family_id     uuid not null references public.families(id) on delete cascade,
  sku           text not null,
  model         text not null,
  color         text,
  price_amount  numeric(12,2) not null check (price_amount >= 0),
  currency      public.price_currency not null default 'USD',
  status        public.product_status not null default 'available',
  attributes    jsonb not null default '{}'::jsonb,
  is_published  boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (family_id, sku)
);

comment on table public.variants is 'Fila real de precio: modelo + color + precio + estado.';

create table if not exists public.family_images (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families(id) on delete cascade,
  url         text not null,
  alt         text,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  unique (family_id, url)
);

create table if not exists public.variant_costs (
  variant_id  uuid primary key references public.variants(id) on delete cascade,
  cost_amount numeric(12,2) not null check (cost_amount >= 0),
  currency    public.price_currency not null default 'USD',
  updated_at  timestamptz not null default now()
);

comment on table public.variant_costs is 'Costo privado del proveedor. RLS sin políticas públicas: solo service_role.';

create table if not exists public.settings (
  key         text primary key,
  value       jsonb not null,
  description text,
  updated_at  timestamptz not null default now()
);

insert into public.settings (key, value, description) values
  ('usd_ars_rate', '{"rate": null, "source": "manual"}', 'Cotización USD a ARS para mostrar precios'),
  ('default_margin_pct', '{"percent": 0}', 'Margen por defecto sobre costo (0 = mismo precio)')
on conflict (key) do nothing;

create table if not exists public.import_runs (
  id            uuid primary key default gen_random_uuid(),
  source_file   text not null,
  sheet_name    text,
  status        text not null default 'pending',
  rows_read     integer not null default 0,
  rows_imported integer not null default 0,
  report        jsonb,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Índices
-- ---------------------------------------------------------------------------

create index if not exists categories_source_idx on public.categories (source);
create index if not exists families_category_idx on public.families (category_id);
create index if not exists families_source_idx on public.families (source);
create index if not exists families_published_idx on public.families (is_published);
create index if not exists families_name_trgm on public.families using gin (name gin_trgm_ops);
create index if not exists variants_family_idx on public.variants (family_id);
create index if not exists variants_status_idx on public.variants (status);
create index if not exists variants_model_trgm on public.variants using gin (model gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- updated_at automático
-- ---------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists categories_touch on public.categories;
create trigger categories_touch before update on public.categories
for each row execute function public.touch_updated_at();

drop trigger if exists families_touch on public.families;
create trigger families_touch before update on public.families
for each row execute function public.touch_updated_at();

drop trigger if exists variants_touch on public.variants;
create trigger variants_touch before update on public.variants
for each row execute function public.touch_updated_at();

drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before update on public.settings
for each row execute function public.touch_updated_at();

drop trigger if exists variant_costs_touch on public.variant_costs;
create trigger variant_costs_touch before update on public.variant_costs
for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Seguridad (RLS)
-- Lectura pública solo de filas publicadas. Escritura: service_role / dashboard.
-- ---------------------------------------------------------------------------

alter table public.categories enable row level security;
alter table public.families enable row level security;
alter table public.variants enable row level security;
alter table public.family_images enable row level security;
alter table public.settings enable row level security;
alter table public.variant_costs enable row level security;
alter table public.import_runs enable row level security;

drop policy if exists "public read categories" on public.categories;
create policy "public read categories"
  on public.categories for select to anon, authenticated
  using (is_published);

drop policy if exists "public read families" on public.families;
create policy "public read families"
  on public.families for select to anon, authenticated
  using (is_published);

drop policy if exists "public read variants" on public.variants;
create policy "public read variants"
  on public.variants for select to anon, authenticated
  using (is_published);

drop policy if exists "public read family images" on public.family_images;
create policy "public read family images"
  on public.family_images for select to anon, authenticated
  using (
    exists (
      select 1 from public.families f
      where f.id = family_images.family_id and f.is_published
    )
  );

drop policy if exists "public read settings" on public.settings;
create policy "public read settings"
  on public.settings for select to anon, authenticated
  using (true);

-- variant_costs e import_runs no tienen policy: solo service_role.

grant usage on schema public to anon, authenticated;
grant select on public.categories, public.families, public.variants,
  public.family_images, public.settings to anon, authenticated;
