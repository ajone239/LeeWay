create type public.profile_role as enum ('owner', 'worker');

create table public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    org_id uuid not null references public.organizations(id) on delete cascade,
    name text not null,
    role public.profile_role not null,
    created_at timestamptz not null default now()
);

create index profile_org_id_idx on public.profiles (org_id);

alter table public.profiles enable row level security;

create policy "profiles can see profiles in their org" on public.profiles
    for select
    to authenticated
    using (private.in_my_org(org_id));
