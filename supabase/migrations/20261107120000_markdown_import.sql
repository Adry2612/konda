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
