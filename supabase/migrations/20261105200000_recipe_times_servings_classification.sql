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
