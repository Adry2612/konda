-- Konda: esquema completo para un proyecto de Supabase alojado nuevo.
-- Ejecuta este archivo una sola vez desde el SQL Editor del panel.
-- Si prefieres la CLI: npx supabase link --project-ref <ref> && npx supabase db push

begin;

-- ===== 20261025120000_init_schema.sql =====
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

-- ===== 20261025120100_rls_policies.sql =====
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

-- ===== 20261025120200_create_recipe.sql =====
-- Crea una receta con sus ingredientes y pasos en una sola transacción.
-- El cliente envía nombres normalizados; la función no inventa datos.

create or replace function public.create_recipe(payload jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_recipe_id uuid;
  owner_id uuid := auth.uid();
  item jsonb;
  position integer := 0;
  tags text[];
begin
  if owner_id is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if coalesce(jsonb_array_length(payload -> 'ingredients'), 0) = 0 then
    raise exception 'ingredients required' using errcode = '22000';
  end if;

  if coalesce(jsonb_array_length(payload -> 'steps'), 0) = 0 then
    raise exception 'steps required' using errcode = '22000';
  end if;

  select coalesce(array_agg(value), '{}')
    into tags
  from jsonb_array_elements_text(coalesce(payload -> 'tags', '[]'::jsonb)) as value;

  insert into public.recipes (
    user_id,
    title,
    description,
    prep_minutes,
    cook_minutes,
    difficulty,
    meal_type,
    dish_type,
    macros,
    tags,
    source_url,
    source_kind
  )
  values (
    owner_id,
    payload ->> 'title',
    nullif(payload ->> 'description', ''),
    (payload ->> 'prepMinutes')::integer,
    (payload ->> 'cookMinutes')::integer,
    (payload ->> 'difficulty')::public.difficulty_level,
    (payload ->> 'mealType')::public.meal_type,
    (payload ->> 'dishType')::public.dish_type,
    case
      when payload -> 'macros' is null or payload -> 'macros' = 'null'::jsonb then null
      else payload -> 'macros'
    end,
    tags,
    nullif(payload ->> 'sourceUrl', ''),
    (payload ->> 'sourceKind')::public.source_kind
  )
  returning id into new_recipe_id;

  for item in
    select value
    from jsonb_array_elements(payload -> 'ingredients')
  loop
    insert into public.recipe_ingredients (
      recipe_id,
      position,
      name,
      normalized_name,
      quantity,
      unit,
      note
    )
    values (
      new_recipe_id,
      position,
      item ->> 'name',
      item ->> 'normalizedName',
      (item ->> 'quantity')::numeric,
      nullif(item ->> 'unit', ''),
      nullif(item ->> 'note', '')
    );

    position := position + 1;
  end loop;

  position := 0;

  for item in
    select value
    from jsonb_array_elements(payload -> 'steps')
  loop
    insert into public.recipe_steps (
      recipe_id,
      position,
      instruction,
      duration_seconds
    )
    values (
      new_recipe_id,
      position,
      item ->> 'instruction',
      (item ->> 'durationSeconds')::integer
    );

    position := position + 1;
  end loop;

  return new_recipe_id;
end;
$$;

grant execute on function public.create_recipe(jsonb) to authenticated;

-- ===== 20261025120300_library_search.sql =====
-- Búsqueda y filtros de la biblioteca.
-- normalize_text permite comparar sin mayúsculas ni acentos tanto títulos
-- como ingredientes.

create extension if not exists unaccent with schema extensions;

create or replace function public.normalize_text(value text)
returns text
language sql
immutable
strict
set search_path = ''
as $$
  select extensions.unaccent(lower(value));
$$;

create index recipes_title_normalized_trgm_idx
  on public.recipes using gin (public.normalize_text(title) extensions.gin_trgm_ops);

create or replace function public.list_recipes(
  search_query text default null,
  meal_filter public.meal_type default null,
  dish_filter public.dish_type default null,
  max_minutes integer default null
)
returns setof public.recipes
language sql
stable
security invoker
set search_path = ''
as $$
  select r.*
  from public.recipes r
  where r.user_id = auth.uid()
    and (meal_filter is null or r.meal_type = meal_filter)
    and (dish_filter is null or r.dish_type = dish_filter)
    and (
      max_minutes is null
      or coalesce(r.prep_minutes, 0) + coalesce(r.cook_minutes, 0) <= max_minutes
    )
    and (
      search_query is null
      or btrim(search_query) = ''
      or public.normalize_text(r.title) like '%' || public.normalize_text(btrim(search_query)) || '%'
      or exists (
        select 1
        from public.recipe_ingredients i
        where i.recipe_id = r.id
          and i.normalized_name like '%' || public.normalize_text(btrim(search_query)) || '%'
      )
    )
  order by r.created_at desc;
$$;

grant execute on function public.list_recipes(
  text,
  public.meal_type,
  public.dish_type,
  integer
) to authenticated;

-- ===== 20261025120400_pantry.sql =====
-- Despensa: alta idempotente por nombre normalizado y ranking de recetas.

create or replace function public.add_pantry_item(
  p_name text,
  p_normalized_name text,
  p_quantity numeric default null,
  p_unit text default null
)
returns public.pantry_items
language plpgsql
security invoker
set search_path = ''
as $$
declare
  result public.pantry_items;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  insert into public.pantry_items as target (
    user_id,
    name,
    normalized_name,
    quantity,
    unit
  )
  values (
    auth.uid(),
    p_name,
    p_normalized_name,
    p_quantity,
    p_unit
  )
  on conflict (user_id, normalized_name) do update
    set name = excluded.name,
        quantity = coalesce(excluded.quantity, target.quantity),
        unit = coalesce(excluded.unit, target.unit),
        updated_at = now()
  returning * into result;

  return result;
end;
$$;

create or replace function public.pantry_recipe_matches()
returns table (
  recipe_id uuid,
  title text,
  total_minutes integer,
  total_ingredients integer,
  missing_count integer,
  missing_names text[],
  coverage numeric
)
language sql
stable
security invoker
set search_path = ''
as $$
  with user_pantry as (
    select normalized_name
    from public.pantry_items
    where user_id = auth.uid()
  ),
  stats as (
    select
      r.id,
      r.title,
      coalesce(r.prep_minutes, 0) + coalesce(r.cook_minutes, 0) as total_minutes,
      count(i.id) as total_ingredients,
      count(i.id) filter (
        where not exists (
          select 1
          from user_pantry p
          where p.normalized_name = i.normalized_name
        )
      ) as missing_count,
      coalesce(
        array_agg(i.name order by i.position) filter (
          where not exists (
            select 1
            from user_pantry p
            where p.normalized_name = i.normalized_name
          )
        ),
        '{}'
      ) as missing_names
    from public.recipes r
    left join public.recipe_ingredients i on i.recipe_id = r.id
    where r.user_id = auth.uid()
    group by r.id
  )
  select
    s.id,
    s.title,
    s.total_minutes::integer,
    s.total_ingredients::integer,
    s.missing_count::integer,
    s.missing_names,
    case
      when s.total_ingredients = 0 then 1::numeric
      else (s.total_ingredients - s.missing_count)::numeric / s.total_ingredients
    end as coverage
  from stats s
  where s.missing_count <= 2
  order by coverage desc, s.total_minutes asc, s.title asc;
$$;

grant execute on function public.add_pantry_item(text, text, numeric, text)
  to authenticated;
grant execute on function public.pantry_recipe_matches() to authenticated;

commit;

-- ===== 20261105150000_recipe_categories_and_ingredient_steps.sql =====

-- Categoría de plato por receta y primer paso de uso por ingrediente.

do $$
begin
  if not exists (
    select 1 from pg_type where typname = 'dish_category'
  ) then
    create type public.dish_category as enum (
      'rice',
      'pasta',
      'meat',
      'fish',
      'vegetables',
      'legumes',
      'soups',
      'eggs',
      'salads',
      'sauces',
      'desserts',
      'breakfast',
      'appetizers',
      'other'
    );
  end if;
end
$$;

alter table public.recipes
  add column if not exists category public.dish_category not null default 'other';

create index if not exists recipes_user_category_idx
  on public.recipes (user_id, category);

alter table public.recipe_ingredients
  add column if not exists first_step integer
    check (first_step is null or first_step >= 1);

-- Relleno aproximado para las recetas existentes. Es best-effort: lo que no
-- encaja queda en 'other' y se puede corregir al recapturar la receta.
update public.recipes
set category = (case
  when public.normalize_text(
    title || ' ' || coalesce(description, '') || ' ' ||
    coalesce(array_to_string(tags, ' '), '')
  ) like any (array[
    '%postre%', '%tarta%', '%dulce%', '%helado%', '%galleta%',
    '%brownie%', '%dessert%', '%cake%'
  ]) then 'desserts'
  when public.normalize_text(
    title || ' ' || coalesce(description, '') || ' ' ||
    coalesce(array_to_string(tags, ' '), '')
  ) like any (array[
    '%desayuno%', '%tostada%', '%tortita%', '%pancake%', '%avena%',
    '%breakfast%'
  ]) then 'breakfast'
  when public.normalize_text(
    title || ' ' || coalesce(description, '') || ' ' ||
    coalesce(array_to_string(tags, ' '), '')
  ) like any (array['%ensalada%', '%salad%']) then 'salads'
  when public.normalize_text(
    title || ' ' || coalesce(description, '') || ' ' ||
    coalesce(array_to_string(tags, ' '), '')
  ) like any (array['%sopa%', '%crema%', '%caldo%', '%soup%', '%broth%']) then 'soups'
  when public.normalize_text(
    title || ' ' || coalesce(description, '') || ' ' ||
    coalesce(array_to_string(tags, ' '), '')
  ) like any (array['%salsa%', '%aliño%', '%sauce%', '%dressing%']) then 'sauces'
  when public.normalize_text(
    title || ' ' || coalesce(description, '') || ' ' ||
    coalesce(array_to_string(tags, ' '), '')
  ) like any (array['%arroz%', '%risotto%', '%paella%', '%rice%']) then 'rice'
  when public.normalize_text(
    title || ' ' || coalesce(description, '') || ' ' ||
    coalesce(array_to_string(tags, ' '), '')
  ) like any (array[
    '%pasta%', '%espagueti%', '%spaghetti%', '%macarron%', '%lasaña%',
    '%lasagna%', '%fideo%', '%noodle%'
  ]) then 'pasta'
  when public.normalize_text(
    title || ' ' || coalesce(description, '') || ' ' ||
    coalesce(array_to_string(tags, ' '), '')
  ) like any (array[
    '%lenteja%', '%garbanzo%', '%alubia%', '%frijol%', '%legumbre%',
    '%chickpea%', '%lentil%', '%bean%'
  ]) then 'legumes'
  when public.normalize_text(
    title || ' ' || coalesce(description, '') || ' ' ||
    coalesce(array_to_string(tags, ' '), '')
  ) like any (array['%huevo%', '%tortilla%', '%omelette%', '%egg%']) then 'eggs'
  when public.normalize_text(
    title || ' ' || coalesce(description, '') || ' ' ||
    coalesce(array_to_string(tags, ' '), '')
  ) like any (array[
    '%pescado%', '%salmon%', '%atun%', '%gamba%', '%marisco%', '%fish%',
    '%shrimp%', '%seafood%'
  ]) then 'fish'
  when public.normalize_text(
    title || ' ' || coalesce(description, '') || ' ' ||
    coalesce(array_to_string(tags, ' '), '')
  ) like any (array[
    '%carne%', '%pollo%', '%ternera%', '%cerdo%', '%cordero%', '%beef%',
    '%chicken%', '%pork%', '%meat%'
  ]) then 'meat'
  when public.normalize_text(
    title || ' ' || coalesce(description, '') || ' ' ||
    coalesce(array_to_string(tags, ' '), '')
  ) like any (array[
    '%verdura%', '%berenjena%', '%calabacin%', '%brocoli%', '%vegetable%'
  ]) then 'vegetables'
  when public.normalize_text(
    title || ' ' || coalesce(description, '') || ' ' ||
    coalesce(array_to_string(tags, ' '), '')
  ) like any (array['%aperitivo%', '%tapa%', '%entrante%', '%appetizer%'])
    then 'appetizers'
  else 'other'
end)::public.dish_category;

-- create_recipe guarda la categoría y el primer paso de cada ingrediente.
create or replace function public.create_recipe(payload jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_recipe_id uuid;
  owner_id uuid := auth.uid();
  item jsonb;
  position integer := 0;
  tags text[];
begin
  if owner_id is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if coalesce(jsonb_array_length(payload -> 'ingredients'), 0) = 0 then
    raise exception 'ingredients required' using errcode = '22000';
  end if;

  if coalesce(jsonb_array_length(payload -> 'steps'), 0) = 0 then
    raise exception 'steps required' using errcode = '22000';
  end if;

  select coalesce(array_agg(value), '{}')
    into tags
  from jsonb_array_elements_text(coalesce(payload -> 'tags', '[]'::jsonb)) as value;

  insert into public.recipes (
    user_id,
    title,
    description,
    prep_minutes,
    cook_minutes,
    difficulty,
    meal_type,
    dish_type,
    category,
    macros,
    tags,
    source_url,
    source_kind
  )
  values (
    owner_id,
    payload ->> 'title',
    nullif(payload ->> 'description', ''),
    (payload ->> 'prepMinutes')::integer,
    (payload ->> 'cookMinutes')::integer,
    (payload ->> 'difficulty')::public.difficulty_level,
    (payload ->> 'mealType')::public.meal_type,
    (payload ->> 'dishType')::public.dish_type,
    (payload ->> 'category')::public.dish_category,
    case
      when payload -> 'macros' is null or payload -> 'macros' = 'null'::jsonb then null
      else payload -> 'macros'
    end,
    tags,
    nullif(payload ->> 'sourceUrl', ''),
    (payload ->> 'sourceKind')::public.source_kind
  )
  returning id into new_recipe_id;

  for item in
    select value
    from jsonb_array_elements(payload -> 'ingredients')
  loop
    insert into public.recipe_ingredients (
      recipe_id,
      position,
      name,
      normalized_name,
      quantity,
      unit,
      note,
      first_step
    )
    values (
      new_recipe_id,
      position,
      item ->> 'name',
      item ->> 'normalizedName',
      (item ->> 'quantity')::numeric,
      nullif(item ->> 'unit', ''),
      nullif(item ->> 'note', ''),
      (item ->> 'firstStep')::integer
    );

    position := position + 1;
  end loop;

  position := 0;

  for item in
    select value
    from jsonb_array_elements(payload -> 'steps')
  loop
    insert into public.recipe_steps (
      recipe_id,
      position,
      instruction,
      duration_seconds
    )
    values (
      new_recipe_id,
      position,
      item ->> 'instruction',
      (item ->> 'durationSeconds')::integer
    );

    position := position + 1;
  end loop;

  return new_recipe_id;
end;
$$;

grant execute on function public.create_recipe(jsonb) to authenticated;

-- list_recipes admite el filtro por categoría.
drop function if exists public.list_recipes(
  text,
  public.meal_type,
  public.dish_type,
  integer
);

create or replace function public.list_recipes(
  search_query text default null,
  meal_filter public.meal_type default null,
  dish_filter public.dish_type default null,
  max_minutes integer default null,
  category_filter public.dish_category default null
)
returns setof public.recipes
language sql
stable
security invoker
set search_path = ''
as $$
  select r.*
  from public.recipes r
  where r.user_id = auth.uid()
    and (meal_filter is null or r.meal_type = meal_filter)
    and (dish_filter is null or r.dish_type = dish_filter)
    and (category_filter is null or r.category = category_filter)
    and (
      max_minutes is null
      or coalesce(r.prep_minutes, 0) + coalesce(r.cook_minutes, 0) <= max_minutes
    )
    and (
      search_query is null
      or btrim(search_query) = ''
      or public.normalize_text(r.title) like '%' || public.normalize_text(btrim(search_query)) || '%'
      or exists (
        select 1
        from public.recipe_ingredients i
        where i.recipe_id = r.id
          and i.normalized_name like '%' || public.normalize_text(btrim(search_query)) || '%'
      )
    )
  order by r.created_at desc;
$$;

grant execute on function public.list_recipes(
  text,
  public.meal_type,
  public.dish_type,
  integer,
  public.dish_category
) to authenticated;

-- ===== 20261105200000_recipe_times_servings_classification.sql =====

-- Tiempo de espera, comensales y clasificación básica por receta.
-- Todo es aditivo y nullable: las recetas anteriores siguen leyéndose.

do $$
begin
  if not exists (
    select 1 from pg_type where typname = 'cooking_method'
  ) then
    create type public.cooking_method as enum (
      'oven',
      'pan',
      'grill',
      'stew',
      'boil',
      'fry',
      'steam',
      'raw',
      'other'
    );
  end if;
end
$$;

alter table public.recipes
  add column if not exists wait_minutes integer
    check (wait_minutes is null or wait_minutes >= 0);

alter table public.recipes
  add column if not exists servings integer
    check (servings is null or (servings >= 1 and servings <= 50));

alter table public.recipes
  add column if not exists servings_estimated boolean;

alter table public.recipes
  add column if not exists cooking_method public.cooking_method;

alter table public.recipes
  add column if not exists main_ingredient text
    check (main_ingredient is null or char_length(btrim(main_ingredient)) > 0);

-- create_recipe guarda el tiempo de espera, los comensales y la clasificación.
create or replace function public.create_recipe(payload jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_recipe_id uuid;
  owner_id uuid := auth.uid();
  item jsonb;
  position integer := 0;
  tags text[];
begin
  if owner_id is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if coalesce(jsonb_array_length(payload -> 'ingredients'), 0) = 0 then
    raise exception 'ingredients required' using errcode = '22000';
  end if;

  if coalesce(jsonb_array_length(payload -> 'steps'), 0) = 0 then
    raise exception 'steps required' using errcode = '22000';
  end if;

  select coalesce(array_agg(value), '{}')
    into tags
  from jsonb_array_elements_text(coalesce(payload -> 'tags', '[]'::jsonb)) as value;

  insert into public.recipes (
    user_id,
    title,
    description,
    prep_minutes,
    cook_minutes,
    wait_minutes,
    servings,
    servings_estimated,
    difficulty,
    meal_type,
    dish_type,
    category,
    cooking_method,
    main_ingredient,
    macros,
    tags,
    source_url,
    source_kind
  )
  values (
    owner_id,
    payload ->> 'title',
    nullif(payload ->> 'description', ''),
    (payload ->> 'prepMinutes')::integer,
    (payload ->> 'cookMinutes')::integer,
    (payload ->> 'waitMinutes')::integer,
    (payload ->> 'servings')::integer,
    (payload ->> 'servingsEstimated')::boolean,
    (payload ->> 'difficulty')::public.difficulty_level,
    (payload ->> 'mealType')::public.meal_type,
    (payload ->> 'dishType')::public.dish_type,
    (payload ->> 'category')::public.dish_category,
    nullif(payload ->> 'cookingMethod', '')::public.cooking_method,
    nullif(payload ->> 'mainIngredient', ''),
    case
      when payload -> 'macros' is null or payload -> 'macros' = 'null'::jsonb then null
      else payload -> 'macros'
    end,
    tags,
    nullif(payload ->> 'sourceUrl', ''),
    (payload ->> 'sourceKind')::public.source_kind
  )
  returning id into new_recipe_id;

  for item in
    select value
    from jsonb_array_elements(payload -> 'ingredients')
  loop
    insert into public.recipe_ingredients (
      recipe_id,
      position,
      name,
      normalized_name,
      quantity,
      unit,
      note,
      first_step
    )
    values (
      new_recipe_id,
      position,
      item ->> 'name',
      item ->> 'normalizedName',
      (item ->> 'quantity')::numeric,
      nullif(item ->> 'unit', ''),
      nullif(item ->> 'note', ''),
      (item ->> 'firstStep')::integer
    );

    position := position + 1;
  end loop;

  position := 0;

  for item in
    select value
    from jsonb_array_elements(payload -> 'steps')
  loop
    insert into public.recipe_steps (
      recipe_id,
      position,
      instruction,
      duration_seconds
    )
    values (
      new_recipe_id,
      position,
      item ->> 'instruction',
      (item ->> 'durationSeconds')::integer
    );

    position := position + 1;
  end loop;

  return new_recipe_id;
end;
$$;

grant execute on function public.create_recipe(jsonb) to authenticated;

-- ===== 20261105210000_recipe_equipment.sql =====

-- Utensilios y herramientas necesarios por receta.

alter table public.recipes
  add column if not exists equipment text[] not null default '{}'::text[];

-- create_recipe guarda también los utensilios.
create or replace function public.create_recipe(payload jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_recipe_id uuid;
  owner_id uuid := auth.uid();
  item jsonb;
  position integer := 0;
  tags text[];
  equipment text[];
begin
  if owner_id is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if coalesce(jsonb_array_length(payload -> 'ingredients'), 0) = 0 then
    raise exception 'ingredients required' using errcode = '22000';
  end if;

  if coalesce(jsonb_array_length(payload -> 'steps'), 0) = 0 then
    raise exception 'steps required' using errcode = '22000';
  end if;

  select coalesce(array_agg(value), '{}')
    into tags
  from jsonb_array_elements_text(coalesce(payload -> 'tags', '[]'::jsonb)) as value;

  select coalesce(array_agg(value), '{}')
    into equipment
  from jsonb_array_elements_text(coalesce(payload -> 'equipment', '[]'::jsonb)) as value;

  insert into public.recipes (
    user_id,
    title,
    description,
    prep_minutes,
    cook_minutes,
    wait_minutes,
    servings,
    servings_estimated,
    difficulty,
    meal_type,
    dish_type,
    category,
    cooking_method,
    main_ingredient,
    equipment,
    macros,
    tags,
    source_url,
    source_kind
  )
  values (
    owner_id,
    payload ->> 'title',
    nullif(payload ->> 'description', ''),
    (payload ->> 'prepMinutes')::integer,
    (payload ->> 'cookMinutes')::integer,
    (payload ->> 'waitMinutes')::integer,
    (payload ->> 'servings')::integer,
    (payload ->> 'servingsEstimated')::boolean,
    (payload ->> 'difficulty')::public.difficulty_level,
    (payload ->> 'mealType')::public.meal_type,
    (payload ->> 'dishType')::public.dish_type,
    (payload ->> 'category')::public.dish_category,
    nullif(payload ->> 'cookingMethod', '')::public.cooking_method,
    nullif(payload ->> 'mainIngredient', ''),
    equipment,
    case
      when payload -> 'macros' is null or payload -> 'macros' = 'null'::jsonb then null
      else payload -> 'macros'
    end,
    tags,
    nullif(payload ->> 'sourceUrl', ''),
    (payload ->> 'sourceKind')::public.source_kind
  )
  returning id into new_recipe_id;

  for item in
    select value
    from jsonb_array_elements(payload -> 'ingredients')
  loop
    insert into public.recipe_ingredients (
      recipe_id,
      position,
      name,
      normalized_name,
      quantity,
      unit,
      note,
      first_step
    )
    values (
      new_recipe_id,
      position,
      item ->> 'name',
      item ->> 'normalizedName',
      (item ->> 'quantity')::numeric,
      nullif(item ->> 'unit', ''),
      nullif(item ->> 'note', ''),
      (item ->> 'firstStep')::integer
    );

    position := position + 1;
  end loop;

  position := 0;

  for item in
    select value
    from jsonb_array_elements(payload -> 'steps')
  loop
    insert into public.recipe_steps (
      recipe_id,
      position,
      instruction,
      duration_seconds
    )
    values (
      new_recipe_id,
      position,
      item ->> 'instruction',
      (item ->> 'durationSeconds')::integer
    );

    position := position + 1;
  end loop;

  return new_recipe_id;
end;
$$;

grant execute on function public.create_recipe(jsonb) to authenticated;

-- ===== 20261105220000_recipe_cover_images.sql =====

-- Portadas de receta: variante de vídeo, imagen de banco y su atribución.
-- Idempotente: se puede aplicar sobre una base que ya tenga parte del cambio.

alter table public.recipes
  add column if not exists cover_frame text,
  add column if not exists cover_path text,
  add column if not exists cover_credit jsonb;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'recipes_cover_frame_check'
  ) then
    alter table public.recipes
      add constraint recipes_cover_frame_check
      check (
        cover_frame is null
        or cover_frame in ('maxres', 'hq1', 'hq2', 'hq3')
      );
  end if;
end
$$;

-- Bucket público de lectura; la escritura queda limitada a la carpeta de cada
-- usuario por las políticas de storage.objects.
insert into storage.buckets (id, name, public)
values ('recipe-covers', 'recipe-covers', true)
on conflict (id) do update set public = true;

drop policy if exists "recipe covers: leer la carpeta propia" on storage.objects;
create policy "recipe covers: leer la carpeta propia"
  on storage.objects for select
  using (
    bucket_id = 'recipe-covers'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "recipe covers: subir a la carpeta propia" on storage.objects;
create policy "recipe covers: subir a la carpeta propia"
  on storage.objects for insert
  with check (
    bucket_id = 'recipe-covers'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "recipe covers: actualizar la carpeta propia" on storage.objects;
create policy "recipe covers: actualizar la carpeta propia"
  on storage.objects for update
  using (
    bucket_id = 'recipe-covers'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  )
  with check (
    bucket_id = 'recipe-covers'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "recipe covers: borrar la carpeta propia" on storage.objects;
create policy "recipe covers: borrar la carpeta propia"
  on storage.objects for delete
  using (
    bucket_id = 'recipe-covers'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

-- create_recipe guarda también la portada elegida.
create or replace function public.create_recipe(payload jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_recipe_id uuid;
  owner_id uuid := auth.uid();
  item jsonb;
  position integer := 0;
  tags text[];
  equipment text[];
begin
  if owner_id is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if coalesce(jsonb_array_length(payload -> 'ingredients'), 0) = 0 then
    raise exception 'ingredients required' using errcode = '22000';
  end if;

  if coalesce(jsonb_array_length(payload -> 'steps'), 0) = 0 then
    raise exception 'steps required' using errcode = '22000';
  end if;

  select coalesce(array_agg(value), '{}')
    into tags
  from jsonb_array_elements_text(coalesce(payload -> 'tags', '[]'::jsonb)) as value;

  select coalesce(array_agg(value), '{}')
    into equipment
  from jsonb_array_elements_text(coalesce(payload -> 'equipment', '[]'::jsonb)) as value;

  insert into public.recipes (
    user_id,
    title,
    description,
    prep_minutes,
    cook_minutes,
    wait_minutes,
    servings,
    servings_estimated,
    difficulty,
    meal_type,
    dish_type,
    category,
    cooking_method,
    main_ingredient,
    equipment,
    macros,
    tags,
    source_url,
    source_kind,
    cover_frame,
    cover_path,
    cover_credit
  )
  values (
    owner_id,
    payload ->> 'title',
    nullif(payload ->> 'description', ''),
    (payload ->> 'prepMinutes')::integer,
    (payload ->> 'cookMinutes')::integer,
    (payload ->> 'waitMinutes')::integer,
    (payload ->> 'servings')::integer,
    (payload ->> 'servingsEstimated')::boolean,
    (payload ->> 'difficulty')::public.difficulty_level,
    (payload ->> 'mealType')::public.meal_type,
    (payload ->> 'dishType')::public.dish_type,
    (payload ->> 'category')::public.dish_category,
    nullif(payload ->> 'cookingMethod', '')::public.cooking_method,
    nullif(payload ->> 'mainIngredient', ''),
    equipment,
    case
      when payload -> 'macros' is null or payload -> 'macros' = 'null'::jsonb then null
      else payload -> 'macros'
    end,
    tags,
    nullif(payload ->> 'sourceUrl', ''),
    (payload ->> 'sourceKind')::public.source_kind,
    nullif(payload ->> 'coverFrame', ''),
    nullif(payload ->> 'coverPath', ''),
    case
      when payload -> 'coverCredit' is null
        or payload -> 'coverCredit' = 'null'::jsonb then null
      else payload -> 'coverCredit'
    end
  )
  returning id into new_recipe_id;

  for item in
    select value
    from jsonb_array_elements(payload -> 'ingredients')
  loop
    insert into public.recipe_ingredients (
      recipe_id,
      position,
      name,
      normalized_name,
      quantity,
      unit,
      note,
      first_step
    )
    values (
      new_recipe_id,
      position,
      item ->> 'name',
      item ->> 'normalizedName',
      (item ->> 'quantity')::numeric,
      nullif(item ->> 'unit', ''),
      nullif(item ->> 'note', ''),
      (item ->> 'firstStep')::integer
    );

    position := position + 1;
  end loop;

  position := 0;

  for item in
    select value
    from jsonb_array_elements(payload -> 'steps')
  loop
    insert into public.recipe_steps (
      recipe_id,
      position,
      instruction,
      duration_seconds
    )
    values (
      new_recipe_id,
      position,
      item ->> 'instruction',
      (item ->> 'durationSeconds')::integer
    );

    position := position + 1;
  end loop;

  return new_recipe_id;
end;
$$;

grant execute on function public.create_recipe(jsonb) to authenticated;

-- ===== 20261105230000_recipe_styled.sql =====

-- Narración opcional de los pasos para los modos de chef.
-- Idempotente: añade la columna y actualiza la función transaccional.

alter table public.recipes
  add column if not exists styled jsonb;

-- create_recipe guarda también la narración elegida.
create or replace function public.create_recipe(payload jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_recipe_id uuid;
  owner_id uuid := auth.uid();
  item jsonb;
  position integer := 0;
  tags text[];
  equipment text[];
begin
  if owner_id is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if coalesce(jsonb_array_length(payload -> 'ingredients'), 0) = 0 then
    raise exception 'ingredients required' using errcode = '22000';
  end if;

  if coalesce(jsonb_array_length(payload -> 'steps'), 0) = 0 then
    raise exception 'steps required' using errcode = '22000';
  end if;

  select coalesce(array_agg(value), '{}')
    into tags
  from jsonb_array_elements_text(coalesce(payload -> 'tags', '[]'::jsonb)) as value;

  select coalesce(array_agg(value), '{}')
    into equipment
  from jsonb_array_elements_text(coalesce(payload -> 'equipment', '[]'::jsonb)) as value;

  insert into public.recipes (
    user_id,
    title,
    description,
    prep_minutes,
    cook_minutes,
    wait_minutes,
    servings,
    servings_estimated,
    difficulty,
    meal_type,
    dish_type,
    category,
    cooking_method,
    main_ingredient,
    equipment,
    macros,
    tags,
    source_url,
    source_kind,
    cover_frame,
    cover_path,
    cover_credit,
    styled
  )
  values (
    owner_id,
    payload ->> 'title',
    nullif(payload ->> 'description', ''),
    (payload ->> 'prepMinutes')::integer,
    (payload ->> 'cookMinutes')::integer,
    (payload ->> 'waitMinutes')::integer,
    (payload ->> 'servings')::integer,
    (payload ->> 'servingsEstimated')::boolean,
    (payload ->> 'difficulty')::public.difficulty_level,
    (payload ->> 'mealType')::public.meal_type,
    (payload ->> 'dishType')::public.dish_type,
    (payload ->> 'category')::public.dish_category,
    nullif(payload ->> 'cookingMethod', '')::public.cooking_method,
    nullif(payload ->> 'mainIngredient', ''),
    equipment,
    case
      when payload -> 'macros' is null or payload -> 'macros' = 'null'::jsonb then null
      else payload -> 'macros'
    end,
    tags,
    nullif(payload ->> 'sourceUrl', ''),
    (payload ->> 'sourceKind')::public.source_kind,
    nullif(payload ->> 'coverFrame', ''),
    nullif(payload ->> 'coverPath', ''),
    case
      when payload -> 'coverCredit' is null
        or payload -> 'coverCredit' = 'null'::jsonb then null
      else payload -> 'coverCredit'
    end,
    case
      when payload -> 'styled' is null or payload -> 'styled' = 'null'::jsonb then null
      else payload -> 'styled'
    end
  )
  returning id into new_recipe_id;

  for item in
    select value
    from jsonb_array_elements(payload -> 'ingredients')
  loop
    insert into public.recipe_ingredients (
      recipe_id,
      position,
      name,
      normalized_name,
      quantity,
      unit,
      note,
      first_step
    )
    values (
      new_recipe_id,
      position,
      item ->> 'name',
      item ->> 'normalizedName',
      (item ->> 'quantity')::numeric,
      nullif(item ->> 'unit', ''),
      nullif(item ->> 'note', ''),
      (item ->> 'firstStep')::integer
    );

    position := position + 1;
  end loop;

  position := 0;

  for item in
    select value
    from jsonb_array_elements(payload -> 'steps')
  loop
    insert into public.recipe_steps (
      recipe_id,
      position,
      instruction,
      duration_seconds
    )
    values (
      new_recipe_id,
      position,
      item ->> 'instruction',
      (item ->> 'durationSeconds')::integer
    );

    position := position + 1;
  end loop;

  return new_recipe_id;
end;
$$;

grant execute on function public.create_recipe(jsonb) to authenticated;

-- ===== 20261105240000_social_source_kinds.sql =====

-- Orígenes sociales admitidos: TikTok e Instagram.
-- Aditivo e idempotente: las recetas existentes conservan su source_kind.

alter type public.source_kind add value if not exists 'tiktok';
alter type public.source_kind add value if not exists 'instagram';

-- ===== 20261105250000_prep_and_temperatures.sql =====

-- Mise en place opcional y temperaturas por paso.
-- Idempotente: añade columnas, la restricción de tipo y actualiza create_recipe.

alter table public.recipes
  add column if not exists mise_en_place text[];

alter table public.recipe_steps
  add column if not exists temperatures jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'recipe_steps_temperatures_array'
      and conrelid = 'public.recipe_steps'::regclass
  ) then
    alter table public.recipe_steps
      add constraint recipe_steps_temperatures_array
      check (jsonb_typeof(temperatures) = 'array');
  end if;
end;
$$;

-- create_recipe guarda el mise en place y las temperaturas de cada paso.
create or replace function public.create_recipe(payload jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_recipe_id uuid;
  owner_id uuid := auth.uid();
  item jsonb;
  position integer := 0;
  tags text[];
  equipment text[];
begin
  if owner_id is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if coalesce(jsonb_array_length(payload -> 'ingredients'), 0) = 0 then
    raise exception 'ingredients required' using errcode = '22000';
  end if;

  if coalesce(jsonb_array_length(payload -> 'steps'), 0) = 0 then
    raise exception 'steps required' using errcode = '22000';
  end if;

  select coalesce(array_agg(value), '{}')
    into tags
  from jsonb_array_elements_text(coalesce(payload -> 'tags', '[]'::jsonb)) as value;

  select coalesce(array_agg(value), '{}')
    into equipment
  from jsonb_array_elements_text(coalesce(payload -> 'equipment', '[]'::jsonb)) as value;

  insert into public.recipes (
    user_id,
    title,
    description,
    prep_minutes,
    cook_minutes,
    wait_minutes,
    servings,
    servings_estimated,
    difficulty,
    meal_type,
    dish_type,
    category,
    cooking_method,
    main_ingredient,
    equipment,
    macros,
    tags,
    source_url,
    source_kind,
    cover_frame,
    cover_path,
    cover_credit,
    styled,
    mise_en_place
  )
  values (
    owner_id,
    payload ->> 'title',
    nullif(payload ->> 'description', ''),
    (payload ->> 'prepMinutes')::integer,
    (payload ->> 'cookMinutes')::integer,
    (payload ->> 'waitMinutes')::integer,
    (payload ->> 'servings')::integer,
    (payload ->> 'servingsEstimated')::boolean,
    (payload ->> 'difficulty')::public.difficulty_level,
    (payload ->> 'mealType')::public.meal_type,
    (payload ->> 'dishType')::public.dish_type,
    (payload ->> 'category')::public.dish_category,
    nullif(payload ->> 'cookingMethod', '')::public.cooking_method,
    nullif(payload ->> 'mainIngredient', ''),
    equipment,
    case
      when payload -> 'macros' is null or payload -> 'macros' = 'null'::jsonb then null
      else payload -> 'macros'
    end,
    tags,
    nullif(payload ->> 'sourceUrl', ''),
    (payload ->> 'sourceKind')::public.source_kind,
    nullif(payload ->> 'coverFrame', ''),
    nullif(payload ->> 'coverPath', ''),
    case
      when payload -> 'coverCredit' is null
        or payload -> 'coverCredit' = 'null'::jsonb then null
      else payload -> 'coverCredit'
    end,
    case
      when payload -> 'styled' is null or payload -> 'styled' = 'null'::jsonb then null
      else payload -> 'styled'
    end,
    case
      when jsonb_typeof(payload -> 'miseEnPlace') = 'array'
      then array(select jsonb_array_elements_text(payload -> 'miseEnPlace'))
      else null
    end
  )
  returning id into new_recipe_id;

  for item in
    select value
    from jsonb_array_elements(payload -> 'ingredients')
  loop
    insert into public.recipe_ingredients (
      recipe_id,
      position,
      name,
      normalized_name,
      quantity,
      unit,
      note,
      first_step
    )
    values (
      new_recipe_id,
      position,
      item ->> 'name',
      item ->> 'normalizedName',
      (item ->> 'quantity')::numeric,
      nullif(item ->> 'unit', ''),
      nullif(item ->> 'note', ''),
      (item ->> 'firstStep')::integer
    );

    position := position + 1;
  end loop;

  position := 0;

  for item in
    select value
    from jsonb_array_elements(payload -> 'steps')
  loop
    insert into public.recipe_steps (
      recipe_id,
      position,
      instruction,
      duration_seconds,
      temperatures
    )
    values (
      new_recipe_id,
      position,
      item ->> 'instruction',
      (item ->> 'durationSeconds')::integer,
      case
        when jsonb_typeof(item -> 'temperatures') = 'array'
        then item -> 'temperatures'
        else '[]'::jsonb
      end
    );

    position := position + 1;
  end loop;

  return new_recipe_id;
end;
$$;

grant execute on function public.create_recipe(jsonb) to authenticated;

-- ===== 20261106090000_recipe_pairings.sql =====

-- Recomendaciones de maridaje por receta e idioma.

begin;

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

create policy recipe_pairings_select_own
  on public.recipe_pairings
  for select
  using (user_id = auth.uid());

create policy recipe_pairings_insert_own
  on public.recipe_pairings
  for insert
  with check (user_id = auth.uid());

create policy recipe_pairings_update_own
  on public.recipe_pairings
  for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy recipe_pairings_delete_own
  on public.recipe_pairings
  for delete
  using (user_id = auth.uid());

grant select, insert, update, delete on public.recipe_pairings to authenticated;

-- ===== 20261107120000_markdown_import.sql =====
-- Importación de recetas en markdown y consejos de elaboración.
-- Aditivo e idempotente: añade la cola de pendientes y los consejos a las recetas.

alter table public.recipes
  add column if not exists tips text[] not null default '{}'::text[];

create table if not exists public.pending_recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source_name text not null check (char_length(btrim(source_name)) > 0),
  title_guess text not null check (char_length(btrim(title_guess)) > 0),
  body text not null check (char_length(btrim(body)) > 0),
  cover_path text,
  content_hash text not null check (char_length(content_hash) > 0),
  status text not null default 'pending'
    check (status in ('pending', 'saved', 'discarded')),
  recipe_id uuid references public.recipes (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists pending_recipes_user_hash_idx
  on public.pending_recipes (user_id, content_hash);

create index if not exists pending_recipes_user_status_created_idx
  on public.pending_recipes (user_id, status, created_at desc);

drop trigger if exists pending_recipes_set_updated_at on public.pending_recipes;
create trigger pending_recipes_set_updated_at
  before update on public.pending_recipes
  for each row execute function public.set_updated_at();

alter table public.pending_recipes enable row level security;

drop policy if exists pending_recipes_select_own on public.pending_recipes;
create policy pending_recipes_select_own
  on public.pending_recipes
  for select
  using (user_id = auth.uid());

drop policy if exists pending_recipes_insert_own on public.pending_recipes;
create policy pending_recipes_insert_own
  on public.pending_recipes
  for insert
  with check (user_id = auth.uid());

drop policy if exists pending_recipes_update_own on public.pending_recipes;
create policy pending_recipes_update_own
  on public.pending_recipes
  for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists pending_recipes_delete_own on public.pending_recipes;
create policy pending_recipes_delete_own
  on public.pending_recipes
  for delete
  using (user_id = auth.uid());

grant select, insert, update, delete on public.pending_recipes to authenticated;
revoke all on public.pending_recipes from anon;

-- create_recipe guarda también los consejos de elaboración.
create or replace function public.create_recipe(payload jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_recipe_id uuid;
  owner_id uuid := auth.uid();
  item jsonb;
  position integer := 0;
  tags text[];
  equipment text[];
  tips text[];
begin
  if owner_id is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if coalesce(jsonb_array_length(payload -> 'ingredients'), 0) = 0 then
    raise exception 'ingredients required' using errcode = '22000';
  end if;

  if coalesce(jsonb_array_length(payload -> 'steps'), 0) = 0 then
    raise exception 'steps required' using errcode = '22000';
  end if;

  select coalesce(array_agg(value), '{}')
    into tags
  from jsonb_array_elements_text(coalesce(payload -> 'tags', '[]'::jsonb)) as value;

  select coalesce(array_agg(value), '{}')
    into equipment
  from jsonb_array_elements_text(coalesce(payload -> 'equipment', '[]'::jsonb)) as value;

  select coalesce(array_agg(value), '{}')
    into tips
  from jsonb_array_elements_text(coalesce(payload -> 'tips', '[]'::jsonb)) as value;

  insert into public.recipes (
    user_id,
    title,
    description,
    prep_minutes,
    cook_minutes,
    wait_minutes,
    servings,
    servings_estimated,
    difficulty,
    meal_type,
    dish_type,
    category,
    cooking_method,
    main_ingredient,
    equipment,
    macros,
    tips,
    tags,
    source_url,
    source_kind,
    cover_frame,
    cover_path,
    cover_credit,
    styled,
    mise_en_place
  )
  values (
    owner_id,
    payload ->> 'title',
    nullif(payload ->> 'description', ''),
    (payload ->> 'prepMinutes')::integer,
    (payload ->> 'cookMinutes')::integer,
    (payload ->> 'waitMinutes')::integer,
    (payload ->> 'servings')::integer,
    (payload ->> 'servingsEstimated')::boolean,
    (payload ->> 'difficulty')::public.difficulty_level,
    (payload ->> 'mealType')::public.meal_type,
    (payload ->> 'dishType')::public.dish_type,
    (payload ->> 'category')::public.dish_category,
    nullif(payload ->> 'cookingMethod', '')::public.cooking_method,
    nullif(payload ->> 'mainIngredient', ''),
    equipment,
    case
      when payload -> 'macros' is null or payload -> 'macros' = 'null'::jsonb then null
      else payload -> 'macros'
    end,
    tips,
    tags,
    nullif(payload ->> 'sourceUrl', ''),
    (payload ->> 'sourceKind')::public.source_kind,
    nullif(payload ->> 'coverFrame', ''),
    nullif(payload ->> 'coverPath', ''),
    case
      when payload -> 'coverCredit' is null
        or payload -> 'coverCredit' = 'null'::jsonb then null
      else payload -> 'coverCredit'
    end,
    case
      when payload -> 'styled' is null or payload -> 'styled' = 'null'::jsonb then null
      else payload -> 'styled'
    end,
    case
      when jsonb_typeof(payload -> 'miseEnPlace') = 'array'
      then array(select jsonb_array_elements_text(payload -> 'miseEnPlace'))
      else null
    end
  )
  returning id into new_recipe_id;

  for item in
    select value
    from jsonb_array_elements(payload -> 'ingredients')
  loop
    insert into public.recipe_ingredients (
      recipe_id,
      position,
      name,
      normalized_name,
      quantity,
      unit,
      note,
      first_step
    )
    values (
      new_recipe_id,
      position,
      item ->> 'name',
      item ->> 'normalizedName',
      (item ->> 'quantity')::numeric,
      nullif(item ->> 'unit', ''),
      nullif(item ->> 'note', ''),
      (item ->> 'firstStep')::integer
    );

    position := position + 1;
  end loop;

  position := 0;

  for item in
    select value
    from jsonb_array_elements(payload -> 'steps')
  loop
    insert into public.recipe_steps (
      recipe_id,
      position,
      instruction,
      duration_seconds,
      temperatures
    )
    values (
      new_recipe_id,
      position,
      item ->> 'instruction',
      (item ->> 'durationSeconds')::integer,
      case
        when jsonb_typeof(item -> 'temperatures') = 'array'
        then item -> 'temperatures'
        else '[]'::jsonb
      end
    );

    position := position + 1;
  end loop;

  return new_recipe_id;
end;
$$;

grant execute on function public.create_recipe(jsonb) to authenticated;

commit;

-- ===== 20261119120000_food_type_and_fit.sql =====
-- Tipo de comida (dulce, salado, repostería…) y receta fit.

do $$
begin
  if not exists (
    select 1 from pg_type where typname = 'food_type'
  ) then
    create type public.food_type as enum (
      'sweet',
      'savory',
      'baking',
      'sauce',
      'bread',
      'drink'
    );
  end if;
end
$$;

alter table public.recipes
  add column if not exists food_type public.food_type;

alter table public.recipes
  add column if not exists is_fit boolean not null default false;

-- create_recipe guarda el tipo de comida y el indicador fit.
create or replace function public.create_recipe(payload jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_recipe_id uuid;
  owner_id uuid := auth.uid();
  item jsonb;
  position integer := 0;
  tags text[];
  equipment text[];
  tips text[];
begin
  if owner_id is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if coalesce(jsonb_array_length(payload -> 'ingredients'), 0) = 0 then
    raise exception 'ingredients required' using errcode = '22000';
  end if;

  if coalesce(jsonb_array_length(payload -> 'steps'), 0) = 0 then
    raise exception 'steps required' using errcode = '22000';
  end if;

  select coalesce(array_agg(value), '{}')
    into tags
  from jsonb_array_elements_text(coalesce(payload -> 'tags', '[]'::jsonb)) as value;

  select coalesce(array_agg(value), '{}')
    into equipment
  from jsonb_array_elements_text(coalesce(payload -> 'equipment', '[]'::jsonb)) as value;

  select coalesce(array_agg(value), '{}')
    into tips
  from jsonb_array_elements_text(coalesce(payload -> 'tips', '[]'::jsonb)) as value;

  insert into public.recipes (
    user_id,
    title,
    description,
    prep_minutes,
    cook_minutes,
    wait_minutes,
    servings,
    servings_estimated,
    difficulty,
    meal_type,
    dish_type,
    category,
    food_type,
    is_fit,
    cooking_method,
    main_ingredient,
    equipment,
    macros,
    tips,
    tags,
    source_url,
    source_kind,
    cover_frame,
    cover_path,
    cover_credit,
    styled,
    mise_en_place
  )
  values (
    owner_id,
    payload ->> 'title',
    nullif(payload ->> 'description', ''),
    (payload ->> 'prepMinutes')::integer,
    (payload ->> 'cookMinutes')::integer,
    (payload ->> 'waitMinutes')::integer,
    (payload ->> 'servings')::integer,
    (payload ->> 'servingsEstimated')::boolean,
    (payload ->> 'difficulty')::public.difficulty_level,
    (payload ->> 'mealType')::public.meal_type,
    (payload ->> 'dishType')::public.dish_type,
    (payload ->> 'category')::public.dish_category,
    nullif(payload ->> 'foodType', '')::public.food_type,
    coalesce((payload ->> 'isFit')::boolean, false),
    nullif(payload ->> 'cookingMethod', '')::public.cooking_method,
    nullif(payload ->> 'mainIngredient', ''),
    equipment,
    case
      when payload -> 'macros' is null or payload -> 'macros' = 'null'::jsonb then null
      else payload -> 'macros'
    end,
    tips,
    tags,
    nullif(payload ->> 'sourceUrl', ''),
    (payload ->> 'sourceKind')::public.source_kind,
    nullif(payload ->> 'coverFrame', ''),
    nullif(payload ->> 'coverPath', ''),
    case
      when payload -> 'coverCredit' is null
        or payload -> 'coverCredit' = 'null'::jsonb then null
      else payload -> 'coverCredit'
    end,
    case
      when payload -> 'styled' is null or payload -> 'styled' = 'null'::jsonb then null
      else payload -> 'styled'
    end,
    case
      when jsonb_typeof(payload -> 'miseEnPlace') = 'array'
      then array(select jsonb_array_elements_text(payload -> 'miseEnPlace'))
      else null
    end
  )
  returning id into new_recipe_id;

  for item in
    select value
    from jsonb_array_elements(payload -> 'ingredients')
  loop
    insert into public.recipe_ingredients (
      recipe_id,
      position,
      name,
      normalized_name,
      quantity,
      unit,
      note,
      first_step
    )
    values (
      new_recipe_id,
      position,
      item ->> 'name',
      item ->> 'normalizedName',
      (item ->> 'quantity')::numeric,
      nullif(item ->> 'unit', ''),
      nullif(item ->> 'note', ''),
      (item ->> 'firstStep')::integer
    );

    position := position + 1;
  end loop;

  position := 0;

  for item in
    select value
    from jsonb_array_elements(payload -> 'steps')
  loop
    insert into public.recipe_steps (
      recipe_id,
      position,
      instruction,
      duration_seconds,
      temperatures
    )
    values (
      new_recipe_id,
      position,
      item ->> 'instruction',
      (item ->> 'durationSeconds')::integer,
      case
        when jsonb_typeof(item -> 'temperatures') = 'array'
        then item -> 'temperatures'
        else '[]'::jsonb
      end
    );

    position := position + 1;
  end loop;

  return new_recipe_id;
end;
$$;

grant execute on function public.create_recipe(jsonb) to authenticated;

-- list_recipes admite el filtro por tipo de comida y recetas fit.
drop function if exists public.list_recipes(
  text,
  public.meal_type,
  public.dish_type,
  integer,
  public.dish_category
);

create or replace function public.list_recipes(
  search_query text default null,
  meal_filter public.meal_type default null,
  dish_filter public.dish_type default null,
  max_minutes integer default null,
  category_filter public.dish_category default null,
  food_filter public.food_type default null,
  fit_filter boolean default null
)
returns setof public.recipes
language sql
stable
security invoker
set search_path = ''
as $$
  select r.*
  from public.recipes r
  where r.user_id = auth.uid()
    and (meal_filter is null or r.meal_type = meal_filter)
    and (dish_filter is null or r.dish_type = dish_filter)
    and (category_filter is null or r.category = category_filter)
    and (food_filter is null or r.food_type = food_filter)
    and (fit_filter is null or r.is_fit = fit_filter)
    and (
      max_minutes is null
      or coalesce(r.prep_minutes, 0) + coalesce(r.cook_minutes, 0) <= max_minutes
    )
    and (
      search_query is null
      or btrim(search_query) = ''
      or public.normalize_text(r.title) like '%' || public.normalize_text(btrim(search_query)) || '%'
      or exists (
        select 1
        from public.recipe_ingredients i
        where i.recipe_id = r.id
          and i.normalized_name like '%' || public.normalize_text(btrim(search_query)) || '%'
      )
    )
  order by r.created_at desc;
$$;

grant execute on function public.list_recipes(
  text,
  public.meal_type,
  public.dish_type,
  integer,
  public.dish_category,
  public.food_type,
  boolean
) to authenticated;
