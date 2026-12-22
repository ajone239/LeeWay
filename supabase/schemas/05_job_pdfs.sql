-- JOB PDFS --

create table public.job_pdfs (
    job_id uuid not null references public.jobs(id) on delete cascade,
    org_id uuid not null references public.organizations(id) on delete cascade,
    rev int not null,
    path text not null unique,
    primary key (job_id, rev)
);

create index job_pdf_org_id_idx on public.job_pdfs (org_id);

alter table public.job_pdfs enable row level security;

-- inserts come from the edge function via service role (bypasses RLS)
create policy "org profiles read job pdf" on public.job_pdfs
    for select
    to authenticated
    using (private.in_my_org(org_id));

-- STORAGE: jobs-pdfs bucket --
-- object path convention: <org_id>/<job_id>/<rev>.pdf

create policy "org profiles read job pdf object" on storage.objects
    for select
    to authenticated
    using (
        bucket_id = 'jobs-pdfs'
        and private.in_my_org(((storage.foldername(name))[1])::uuid)
    );
