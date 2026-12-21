create table public.customers (
    id uuid primary key default gen_random_uuid(),
    org_id uuid not null references public.organizations(id) on delete cascade,
    name text not null,
    description text,
    created_at timestamptz not null default now()
);

create index customer_org_id_idx on public.customers (org_id);

alter table public.customers enable row level security;

create policy "org profiles read customers" on public.customers
    for select
    to authenticated
    using (private.in_my_org(org_id));

create policy "org owners add customers" on public.customers
    for insert
    to authenticated
    with check (private.is_owner_of(org_id));
