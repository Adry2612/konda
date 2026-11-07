-- Esquema base de Konda.
-- Una cuenta posee recetas y una despensa; las recetas poseen ingredientes y pasos.

create extension if not exists pg_trgm with schema extensions;

create type public.difficulty_level as enum ('easy', 'medium', 'hard');
create type public.meal_type as enum ('breakfast', 'lunch', 'dinner', 'snack');
create type public.dish_type as enum ('spoon', 'quick', 'gourmet');
create type public.source_kind as enum ('youtube', 'text');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  locale text not null default 'es' check (locale in ('es', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) > 0),
  description text,
  prep_minutes integer check (prep_minutes is null or prep_minutes >= 0),
  cook_minutes integer check (cook_minutes is null or cook_minutes >= 0),
  difficulty public.difficulty_level not null,
  meal_type public.meal_type not null,
  dish_type public.dish_type not null,
  macros jsonb,
  tags text[] not null default '{}'::text[],
  source_url text check (source_url is null or source_url ~ '^https?://'),
  source_kind public.source_kind not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  position integer not null check (position >= 0),
  name text not null check (char_length(btrim(name)) > 0),
  normalized_name text not null check (char_length(btrim(normalized_name)) > 0),
  quantity numeric(10, 2) check (quantity is null or quantity >= 0),
  unit text,
  note text,
  unique (recipe_id, position)
);

create table public.recipe_steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  position integer not null check (position >= 0),
  instruction text not null check (char_length(btrim(instruction)) > 0),
  duration_seconds integer check (duration_seconds is null or duration_seconds > 0),
  unique (recipe_id, position)
);

create table public.pantry_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) > 0),
  normalized_name text not null check (char_length(btrim(normalized_name)) > 0),
  quantity numeric(10, 2) check (quantity is null or quantity >= 0),
  unit text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, normalized_name)
);

create index recipes_user_created_idx
  on public.recipes (user_id, created_at desc);

create index recipes_source_idx
  on public.recipes (user_id, source_url)
  where source_url is not null;

create index recipes_tags_idx
  on public.recipes using gin (tags);

create index recipes_title_trgm_idx
  on public.recipes using gin (title extensions.gin_trgm_ops);

create index recipe_ingredients_recipe_idx
  on public.recipe_ingredients (recipe_id);

create index recipe_ingredients_name_trgm_idx
  on public.recipe_ingredients using gin (normalized_name extensions.gin_trgm_ops);

create index recipe_steps_recipe_idx
  on public.recipe_steps (recipe_id);

create index pantry_items_user_idx
  on public.pantry_items (user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger recipes_set_updated_at
  before update on public.recipes
  for each row execute function public.set_updated_at();

create trigger pantry_items_set_updated_at
  before update on public.pantry_items
  for each row execute function public.set_updated_at();

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete
  on public.profiles, public.recipes, public.recipe_ingredients,
     public.recipe_steps, public.pantry_items
  to authenticated, service_role;

revoke all
  on public.profiles, public.recipes, public.recipe_ingredients,
     public.recipe_steps, public.pantry_items
  from anon;
