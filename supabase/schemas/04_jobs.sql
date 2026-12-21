-- JOBS --

create type public.job_state as enum ('new', 'open', 'closed');

create table public.jobs (
    id uuid primary key default gen_random_uuid(),
    org_id uuid not null references public.organizations(id) on delete cascade,
    customer_id uuid not null references public.customers(id) on delete restrict,
    job_number int,
    client_address text not null,
    description text not null,
    state public.job_state not null default 'new',
    created_at timestamptz not null default now(),
    closed_at timestamptz,
    created_by uuid references public.profiles(id) not null,
    closed_by uuid references public.profiles(id),
    revision int not null default 0,
    unique (org_id, job_number)
);

create index job_customer_id_idx on public.jobs (customer_id);
create index job_org_id_idx on public.jobs (org_id);
create index job_created_by_idx on public.jobs (created_by);

create trigger "increment job number"
    before insert on public.jobs
    for each row execute function private.assign_job_number();

alter table public.jobs enable row level security;

create policy "org profiles read job" on public.jobs
    for select
    to authenticated
    using (private.in_my_org(org_id));

create policy "org profiles insert job" on public.jobs
    for insert
    to authenticated
    with check (private.in_my_org(org_id));

-- TODO: owners can reopen a closed job. The owner branch of `using` matches
-- the closed row, and the member branch of `with check` accepts
-- state in ('new', 'open') and revision = 0. Decide whether to allow or block it.
create policy "org profiles update job" on public.jobs
    for update
    to authenticated
    using (
        (private.in_my_org(org_id)
        and state in ('new', 'open')
        and revision = 0)
        or
        (private.is_owner_of(org_id))
    )
    with check (
        (private.in_my_org(org_id)
        and state in ('new', 'open')
        and revision = 0)
        or
        (
        private.is_owner_of(org_id)
        -- and revision = old.revision + 1
        and state = 'closed'
        and closed_at is not null
        and closed_by is not null
        )
    );

-- TASKS --

create table public.tasks (
    id uuid primary key default gen_random_uuid(),
    job_id uuid not null references public.jobs(id) on delete cascade,
    description text not null,
    created_at timestamptz not null default now(),
    created_by uuid references public.profiles(id) not null
);

create index task_job_id_idx on public.tasks (job_id);
create index task_created_by_idx on public.tasks (created_by);

alter table public.tasks enable row level security;

create policy "org profile of job read task" on public.tasks
    for select
    to authenticated
    using (
        exists (
            select 1 from public.jobs j
            where j.id = job_id
                and private.in_my_org(org_id)
        )
    );

create policy "org profile of job insert task" on public.tasks
    for insert
    to authenticated
    with check (
        exists (
            select 1 from public.jobs j
            where j.id = job_id
                and private.in_my_org(org_id)
                and j.state in ('new', 'open')
        )
    );
