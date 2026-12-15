-- Test helpers. Runs first (alphabetical) and COMMITS so helpers persist for later test files.
-- Lives in the local db only; `supabase db reset` wipes it, next `supabase test db` recreates it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(1);

create schema if not exists tests;
grant usage on schema tests to anon, authenticated;

-- ---------- seeding (call as postgres, before switching roles) ----------

-- Create an org; returns the org id.
create or replace function tests.make_org(org_name text)
returns uuid
language sql
as $$
  with o as (
    insert into public.organizations (name) values (org_name) returning id
  )
  select id from o;
$$;

-- Look up an org id by name (names are assumed unique within a test).
create or replace function tests.org_id(org_name text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.organizations where name = org_name;
$$;

-- Create an auth user without a profile; email = <identifier>@test.invalid. Returns uid.
create or replace function tests.make_user(identifier text)
returns uuid
language sql
as $$
  insert into auth.users (id, email)
  values (gen_random_uuid(), identifier || '@test.invalid')
  returning id;
$$;

-- Create an auth user + profile in an org. Returns uid.
create or replace function tests.make_member(
  identifier text,
  org uuid,
  member_role public.profile_role default 'worker'
)
returns uuid
language plpgsql
as $$
declare
  uid uuid;
begin
  uid := tests.make_user(identifier);
  insert into public.profiles (id, org_id, name, role)
  values (uid, org, identifier, member_role);
  return uid;
end;
$$;

-- Look up a test user's uid by identifier.
-- security definer: callable after switching to authenticated/anon (they can't read auth.users).
create or replace function tests.uid(identifier text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from auth.users where email = identifier || '@test.invalid';
$$;

-- ---------- identity switching (NOT security definer: role can't be set inside one) ----------

-- Act as a test user: role authenticated + JWT sub. Lasts until transaction end.
create or replace function tests.act_as(identifier text)
returns void
language plpgsql
as $$
declare
  uid uuid := tests.uid(identifier);
begin
  if uid is null then
    raise exception 'tests.act_as: no test user "%"', identifier;
  end if;
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end;
$$;

-- Act as anon (no JWT sub).
create or replace function tests.act_as_anon()
returns void
language plpgsql
as $$
begin
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
end;
$$;

grant execute on all functions in schema tests to anon, authenticated;

select pass('test helpers installed');
select * from finish();
commit;
