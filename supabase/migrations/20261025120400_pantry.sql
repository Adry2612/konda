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
