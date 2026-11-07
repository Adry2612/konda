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
