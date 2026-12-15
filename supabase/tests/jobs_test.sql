begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

-- arrange (as postgres, RLS bypassed); helpers from 000_helpers.sql
-- fixed ids:  customers 2222…0a / 2222…0b,  jobs 3333…0a / 3333…0b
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

-- job_number trigger (as postgres)
select results_eq(
    $$select o.name, j.job_number
        from public.jobs j join public.organizations o on o.id = j.org_id
       where o.name like 'Test %'
       order by o.name$$,
    $$values ('Test A'::text, 1), ('Test B', 1)$$,
    'job numbers start at 1 and are independent per org'
);

-- anon
select tests.act_as_anon();
select is_empty(
    'select 1 from public.jobs',
    'anon sees no jobs'
);

-- no profile
select tests.act_as('no-profile');
select is_empty(
    'select 1 from public.jobs',
    'user without profile sees no jobs'
);

-- org B user
select tests.act_as('b');
select results_eq(
    'select id from public.jobs',
    $$values ('33333333-0000-0000-0000-00000000000b'::uuid)$$,
    'org B user sees only org B jobs'
);

-- org A user
select tests.act_as('a');
select results_eq(
    'select id from public.jobs',
    $$values ('33333333-0000-0000-0000-00000000000a'::uuid)$$,
    'org A user sees only org A jobs'
);

-- inserts (as org A user)
select lives_ok(
    format(
        $$insert into public.jobs (customer_id, org_id, created_by, client_address, description) values ('22222222-0000-0000-0000-00000000000a', %L, %L, '', '')$$,
        tests.org_id('Test A'), tests.uid('a')
    ),
    'user can create a job in own org'
);

select results_eq(
    'select job_number from public.jobs order by job_number',
    $$values (1), (2)$$,
    'second job in an org gets job_number 2'
);

select lives_ok(
    format(
        $$insert into public.jobs (id, job_number, customer_id, org_id, created_by, client_address, description)
          values ('33333333-0000-0000-0000-0000000000a3', 999, '22222222-0000-0000-0000-00000000000a', %L, %L, '', '')$$,
        tests.org_id('Test A'), tests.uid('a')
    ),
    'user can create a job with a client-supplied job_number'
);

select is(
    (select job_number from public.jobs where id = '33333333-0000-0000-0000-0000000000a3'),
    3,
    'client-supplied job_number is overwritten by the trigger'
);

select throws_ok(
    format(
        $$insert into public.jobs (customer_id, org_id, created_by, client_address, description) values ('22222222-0000-0000-0000-00000000000b', %L, %L, '', '')$$,
        tests.org_id('Test B'), tests.uid('a')
    ),
    '42501',
    'new row violates row-level security policy for table "jobs"',
    'user cannot create a job in another org'
);

-- updates (as org A user)
select isnt_empty(
    $$update public.jobs set state = 'open' where id = '33333333-0000-0000-0000-00000000000a' returning 1$$,
    'user can update own org job'
);

select is_empty(
    $$update public.jobs set state = 'open' where id = '33333333-0000-0000-0000-00000000000b' returning 1$$,
    'user cannot update another org job'
);

select throws_ok(
    format(
        $$update public.jobs set org_id = %L where id = '33333333-0000-0000-0000-00000000000a'$$,
        tests.org_id('Test B')
    ),
    '42501',
    'new row violates row-level security policy for table "jobs"',
    'user cannot move a job to another org'
);

-- known gaps: expected to fail until the schema enforces them
select todo('cross-org consistency not enforced yet (see schema-checklist.md)', 2);

select throws_ok(
    format(
        $$insert into public.jobs (customer_id, org_id, created_by, client_address, description) values ('22222222-0000-0000-0000-00000000000b', %L, %L, '', '')$$,
        tests.org_id('Test A'), tests.uid('a')
    ),
    '42501',
    null,
    'user cannot create a job for another org''s customer'
);

select throws_ok(
    format(
        $$insert into public.jobs (customer_id, org_id, created_by, client_address, description) values ('22222222-0000-0000-0000-00000000000a', %L, %L, '', '')$$,
        tests.org_id('Test A'), tests.uid('b')
    ),
    '42501',
    null,
    'user cannot create a job with created_by in another org'
);

reset role;
select * from finish();
rollback;
