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
      start_seconds,
      temperatures
    )
    values (
      new_recipe_id,
      position,
      item ->> 'instruction',
      (item ->> 'durationSeconds')::integer,
      (item ->> 'startSeconds')::integer,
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
