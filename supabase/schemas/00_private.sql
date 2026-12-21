create schema if not exists private;
grant usage on schema private to authenticated;

create function private.in_my_org(target_org uuid)
returns boolean
language plpgsql
stable
security definer -- will run as the creator
set search_path = '' -- every name inside must be schema-qualified
as $$
begin
  return exists (
    select 1 from public.profiles p
    where (select auth.uid()) = p.id and p.org_id = target_org
  );
end;
$$;

create function private.is_owner_of(target_org uuid)
returns boolean
language plpgsql
stable
security definer -- will run as the creator
set search_path = '' -- every name inside must be schema-qualified
as $$
begin
  return exists (
    select 1 from public.profiles p
    where (select auth.uid()) = p.id and p.org_id = target_org and p.role = 'owner'
  );
end;
$$;
