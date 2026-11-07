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
