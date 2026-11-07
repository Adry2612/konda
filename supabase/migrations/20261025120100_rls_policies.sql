-- Aislamiento por cuenta: cada fila pertenece a un usuario y solo ese usuario
-- puede leerla o modificarla. service_role conserva el bypass habitual de
-- Supabase para tareas administrativas.

alter table public.profiles enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.recipe_steps enable row level security;
alter table public.pantry_items enable row level security;

create policy profiles_select_own
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy profiles_insert_own
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

create policy profiles_update_own
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy recipes_select_own
  on public.recipes for select to authenticated
  using (user_id = (select auth.uid()));

create policy recipes_insert_own
  on public.recipes for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy recipes_update_own
  on public.recipes for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy recipes_delete_own
  on public.recipes for delete to authenticated
  using (user_id = (select auth.uid()));

create policy recipe_ingredients_select_own
  on public.recipe_ingredients for select to authenticated
  using (
    exists (
      select 1
      from public.recipes r
      where r.id = recipe_id
        and r.user_id = (select auth.uid())
    )
  );

create policy recipe_ingredients_insert_own
  on public.recipe_ingredients for insert to authenticated
  with check (
    exists (
      select 1
      from public.recipes r
      where r.id = recipe_id
        and r.user_id = (select auth.uid())
    )
  );

create policy recipe_ingredients_update_own
  on public.recipe_ingredients for update to authenticated
  using (
    exists (
      select 1
      from public.recipes r
      where r.id = recipe_id
        and r.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.recipes r
      where r.id = recipe_id
        and r.user_id = (select auth.uid())
    )
  );

create policy recipe_ingredients_delete_own
  on public.recipe_ingredients for delete to authenticated
  using (
    exists (
      select 1
      from public.recipes r
      where r.id = recipe_id
        and r.user_id = (select auth.uid())
    )
  );

create policy recipe_steps_select_own
  on public.recipe_steps for select to authenticated
  using (
    exists (
      select 1
      from public.recipes r
      where r.id = recipe_id
        and r.user_id = (select auth.uid())
    )
  );

create policy recipe_steps_insert_own
  on public.recipe_steps for insert to authenticated
  with check (
    exists (
      select 1
      from public.recipes r
      where r.id = recipe_id
        and r.user_id = (select auth.uid())
    )
  );

create policy recipe_steps_update_own
  on public.recipe_steps for update to authenticated
  using (
    exists (
      select 1
      from public.recipes r
      where r.id = recipe_id
        and r.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.recipes r
      where r.id = recipe_id
        and r.user_id = (select auth.uid())
    )
  );

create policy recipe_steps_delete_own
  on public.recipe_steps for delete to authenticated
  using (
    exists (
      select 1
      from public.recipes r
      where r.id = recipe_id
        and r.user_id = (select auth.uid())
    )
  );

create policy pantry_items_select_own
  on public.pantry_items for select to authenticated
  using (user_id = (select auth.uid()));

create policy pantry_items_insert_own
  on public.pantry_items for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy pantry_items_update_own
  on public.pantry_items for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy pantry_items_delete_own
  on public.pantry_items for delete to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
