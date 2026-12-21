-- Plan semanal de comidas: una entrada por receta asignada a un día y hueco.
-- Idempotente: crea la tabla, el índice y las políticas RLS si no existen.

create table if not exists public.meal_plan_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_date date not null,
  meal text not null check (meal in ('breakfast', 'lunch', 'dinner', 'snack')),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, plan_date, meal, recipe_id)
);

create index if not exists meal_plan_entries_user_date_idx
  on public.meal_plan_entries (user_id, plan_date);

alter table public.meal_plan_entries enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'meal_plan_entries'
      and policyname = 'meal_plan_entries_select_own'
  ) then
    create policy meal_plan_entries_select_own
      on public.meal_plan_entries
      for select
      using (user_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'meal_plan_entries'
      and policyname = 'meal_plan_entries_insert_own'
  ) then
    create policy meal_plan_entries_insert_own
      on public.meal_plan_entries
      for insert
      with check (
        user_id = auth.uid()
        and exists (
          select 1 from public.recipes r
          where r.id = recipe_id
            and r.user_id = auth.uid()
        )
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'meal_plan_entries'
      and policyname = 'meal_plan_entries_update_own'
  ) then
    create policy meal_plan_entries_update_own
      on public.meal_plan_entries
      for update
      using (user_id = auth.uid())
      with check (
        user_id = auth.uid()
        and exists (
          select 1 from public.recipes r
          where r.id = recipe_id
            and r.user_id = auth.uid()
        )
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'meal_plan_entries'
      and policyname = 'meal_plan_entries_delete_own'
  ) then
    create policy meal_plan_entries_delete_own
      on public.meal_plan_entries
      for delete
      using (user_id = auth.uid());
  end if;
end;
$$;

grant select, insert, update, delete on public.meal_plan_entries to authenticated;
