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
