create table public.organizations (
    id uuid primary key default gen_random_uuid(),
    name text unique not null,
    created_at timestamptz not null default now()
);

alter table public.organizations enable row level security;

create policy "org profiles read organizations" on public.organizations
    for select
    to authenticated
    using (private.in_my_org(id));

create table private.org_counters (
    org_id uuid primary key references public.organizations(id) on delete cascade,
    next_job_number int not null default 1
);

create function private.seed_job_number()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    insert into private.org_counters (org_id) values (new.id);
    return null;
end;
$$;

create trigger "seed job number"
    after insert on public.organizations
    for each row execute function private.seed_job_number();

create function private.assign_job_number()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    update private.org_counters
        set next_job_number = next_job_number + 1
        where org_id = new.org_id
        returning next_job_number - 1 into new.job_number;
        return new;
end;
$$;

