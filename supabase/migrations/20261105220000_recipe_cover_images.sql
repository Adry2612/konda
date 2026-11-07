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
