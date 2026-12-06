create table public.compass_profiles (
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id uuid not null,
  revision uuid not null,
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  primary key (user_id, profile_id)
);

-- Keep the legacy snapshot and token tables compatible with existing links.
create table if not exists public.routes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.share_links (
  user_id uuid primary key references auth.users(id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  include_notes boolean not null default false
);

alter table public.compass_profiles enable row level security;
alter table public.routes enable row level security;
alter table public.share_links enable row level security;

revoke all on public.compass_profiles, public.routes, public.share_links from public, anon, authenticated;
grant select, insert, update, delete on public.compass_profiles, public.routes, public.share_links to authenticated;

create policy compass_profiles_owner on public.compass_profiles
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Restrictive ownership policies also constrain older policies on the snapshot tables.
create policy compass_routes_owner on public.routes
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy compass_routes_owner_only on public.routes
  as restrictive for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy compass_shares_owner on public.share_links
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy compass_shares_owner_only on public.share_links
  as restrictive for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create function public.erase_compass_workspace(p_user_id uuid)
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  if (select auth.uid()) is distinct from p_user_id or p_user_id is null then
    raise exception 'Compass workspace owner does not match' using errcode = '42501';
  end if;
  delete from public.compass_profiles where user_id = p_user_id;
  delete from public.share_links where user_id = p_user_id;
  delete from public.routes where user_id = p_user_id;
end;
$$;
revoke all on function public.erase_compass_workspace(uuid) from public, anon, authenticated;
grant execute on function public.erase_compass_workspace(uuid) to authenticated;

create schema if not exists compass_private;
revoke all on schema compass_private from public;
grant usage on schema compass_private to anon, authenticated;

-- Resolve a bearer token in a non-exposed schema and return only summary fields.
create function compass_private.shared_summary(p_token text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'medication', r.state -> 'medication',
    'startDate', r.state -> 'startDate',
    'updatedAt', r.updated_at,
    'includeNotes', l.include_notes,
    'events', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'date', event -> 'date',
        'dose', event -> 'dose',
        'kind', event -> 'kind',
        'endsOn', event -> 'endsOn',
        'lengthDays', event -> 'lengthDays',
        'isOpenEnded', event -> 'isOpenEnded',
        'note', case when l.include_notes and event ->> 'kind' <> 'hold' then event -> 'note' end
      )) order by position)
      from jsonb_array_elements(r.state -> 'events') with ordinality as e(event, position)
    ), '[]'::jsonb),
    'journal', coalesce((
      select jsonb_object_agg(day, jsonb_strip_nulls(jsonb_build_object(
        'marked', entry -> 'marked',
        'weather', entry -> 'weather',
        'note', case when l.include_notes then entry -> 'note' end
      )))
      from jsonb_each(r.state -> 'journal') as j(day, entry)
    ), '{}'::jsonb)
  )
  from public.share_links as l
  join public.routes as r using (user_id)
  where l.token::text = p_token;
$$;
revoke all on function compass_private.shared_summary(text) from public, anon, authenticated;
grant execute on function compass_private.shared_summary(text) to anon, authenticated;

create function public.get_compass_shared_summary(p_token text)
returns jsonb
language sql stable security invoker set search_path = ''
as $$ select compass_private.shared_summary(p_token); $$;
revoke all on function public.get_compass_shared_summary(text) from public, anon, authenticated;
grant execute on function public.get_compass_shared_summary(text) to anon, authenticated;
