-- Recomendaciones de maridaje por receta e idioma.
-- Idempotente: crea la tabla, el índice y las políticas RLS si no existen.

create table if not exists public.recipe_pairings (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  profile jsonb not null,
  profile_version integer not null check (profile_version > 0),
  recommendations jsonb not null,
  catalog_version text not null,
  locale text not null check (locale in ('es', 'en')),
  generated_at timestamptz not null default now(),
  unique (recipe_id, locale)
);

create index if not exists recipe_pairings_user_id_idx
  on public.recipe_pairings (user_id);

alter table public.recipe_pairings enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'recipe_pairings'
      and policyname = 'recipe_pairings_select_own'
  ) then
    create policy recipe_pairings_select_own
      on public.recipe_pairings
      for select
      using (user_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'recipe_pairings'
      and policyname = 'recipe_pairings_insert_own'
  ) then
    create policy recipe_pairings_insert_own
      on public.recipe_pairings
      for insert
      with check (user_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'recipe_pairings'
      and policyname = 'recipe_pairings_update_own'
  ) then
    create policy recipe_pairings_update_own
      on public.recipe_pairings
      for update
      using (user_id = auth.uid())
      with check (user_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'recipe_pairings'
      and policyname = 'recipe_pairings_delete_own'
  ) then
    create policy recipe_pairings_delete_own
      on public.recipe_pairings
      for delete
      using (user_id = auth.uid());
  end if;
end;
$$;

grant select, insert, update, delete on public.recipe_pairings to authenticated;
