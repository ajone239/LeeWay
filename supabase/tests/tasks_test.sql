begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

-- arrange (as postgres, RLS bypassed); helpers from 000_helpers.sql
-- fixed ids:  customers 2222…0a / 2222…0b,  jobs 3333…0a / 3333…0b / 3333…0c (org A, closed),  tasks 4444…0a / 4444…0b
select tests.make_org('Test A');
select tests.make_org('Test B');

select tests.make_user('no-profile');
select tests.make_member('a', tests.org_id('Test A'));
select tests.make_member('b', tests.org_id('Test B'));

insert into public.customers (id, org_id, name) values
    ('22222222-0000-0000-0000-00000000000a', tests.org_id('Test A'), 'a-cust'),
    ('22222222-0000-0000-0000-00000000000b', tests.org_id('Test B'), 'b-cust');

insert into public.jobs (id, customer_id, org_id, created_by, client_address, description) values
    ('33333333-0000-0000-0000-00000000000a', '22222222-0000-0000-0000-00000000000a', tests.org_id('Test A'), tests.uid('a'), '', ''),
    ('33333333-0000-0000-0000-00000000000b', '22222222-0000-0000-0000-00000000000b', tests.org_id('Test B'), tests.uid('b'), '', '');

insert into public.jobs (id, customer_id, org_id, created_by, client_address, description, state, revision, closed_at, closed_by) values
    ('33333333-0000-0000-0000-00000000000c', '22222222-0000-0000-0000-00000000000a', tests.org_id('Test A'), tests.uid('a'), '', '', 'closed', 1, now(), tests.uid('a'));

insert into public.tasks (id, job_id, description, created_by) values
    ('44444444-0000-0000-0000-00000000000a', '33333333-0000-0000-0000-00000000000a', 'a-task-1', tests.uid('a')),
    ('44444444-0000-0000-0000-00000000000b', '33333333-0000-0000-0000-00000000000b', 'b-task-1', tests.uid('b'));

-- anon
select tests.act_as_anon();
select is_empty(
    'select 1 from public.tasks',
    'anon sees no tasks'
);

-- no profile
select tests.act_as('no-profile');
select is_empty(
    'select 1 from public.tasks',
    'user without profile sees no tasks'
);

-- org B user
select tests.act_as('b');
select results_eq(
    'select description from public.tasks order by description',
    $$values ('b-task-1'::text)$$,
    'org B user sees only tasks on org B jobs'
);

-- org A user
select tests.act_as('a');
select results_eq(
    'select description from public.tasks order by description',
    $$values ('a-task-1'::text)$$,
    'org A user sees only tasks on org A jobs'
);

-- inserts (as org A user)
select lives_ok(
    format(
        $$insert into public.tasks (job_id, description, created_by) values ('33333333-0000-0000-0000-00000000000a', 'a-task-2', %L)$$,
        tests.uid('a')
    ),
    'user can add a task to own org job'
);

select throws_ok(
    format(
        $$insert into public.tasks (job_id, description, created_by) values ('33333333-0000-0000-0000-00000000000b', 'x', %L)$$,
        tests.uid('a')
    ),
    '42501',
    'new row violates row-level security policy for table "tasks"',
    'user cannot add a task to another org job'
);

select throws_ok(
    format(
        $$insert into public.tasks (job_id, description, created_by) values ('33333333-0000-0000-0000-00000000000c', 'x', %L)$$,
        tests.uid('a')
    ),
    '42501',
    'new row violates row-level security policy for table "tasks"',
    'user cannot add a task to a closed job'
);

-- updates (as org A user): no update policy, so every update hits 0 rows
select is_empty(
    $$update public.tasks set description = 'a-task-1 edited' where id = '44444444-0000-0000-0000-00000000000a' returning 1$$,
    'user cannot update own org task'
);

select is_empty(
    $$update public.tasks set description = 'x' where id = '44444444-0000-0000-0000-00000000000b' returning 1$$,
    'user cannot update another org task'
);

select is_empty(
    $$update public.tasks set job_id = '33333333-0000-0000-0000-00000000000b' where id = '44444444-0000-0000-0000-00000000000a' returning 1$$,
    'user cannot move a task to another org job'
);

-- known gap: expected to fail until the schema enforces it
select todo('cross-org created_by not enforced yet (see schema-checklist.md)', 1);

select throws_ok(
    format(
        $$insert into public.tasks (job_id, description, created_by) values ('33333333-0000-0000-0000-00000000000a', 'x', %L)$$,
        tests.uid('b')
    ),
    '42501',
    null,
    'user cannot add a task with created_by in another org'
);

reset role;
select * from finish();
rollback;
