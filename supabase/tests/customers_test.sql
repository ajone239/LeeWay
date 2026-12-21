begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

-- arrange (as postgres, RLS bypassed); helpers from 000_helpers.sql
select tests.make_org('Test A');
select tests.make_org('Test B');

select tests.make_user('no-profile');
select tests.make_member('a', tests.org_id('Test A'), 'owner');
select tests.make_member('b', tests.org_id('Test B'), 'owner');
select tests.make_member('b-worker', tests.org_id('Test B'), 'worker');

insert into public.customers (org_id, name) values
    (tests.org_id('Test A'), 'a-cust-1'),
    (tests.org_id('Test A'), 'a-cust-2'),
    (tests.org_id('Test B'), 'b-cust-1'),
    (tests.org_id('Test B'), 'b-cust-2'),
    (tests.org_id('Test B'), 'b-cust-3');

-- anon
select tests.act_as_anon();
select is_empty(
    'select 1 from public.customers',
    'anon sees no customers'
);

-- no profile
select tests.act_as('no-profile');
select is_empty(
    'select 1 from public.customers',
    'no profile no cust'
);

-- org A user
select tests.act_as('a');
select results_eq(
    'select name from public.customers order by name',
    $$values ('a-cust-1'::text), ('a-cust-2')$$,
    'org A user sees only org A customers'
);

-- org B user
select tests.act_as('b');
select results_eq(
    'select name from public.customers order by name',
    $$values ('b-cust-1'::text), ('b-cust-2'), ('b-cust-3')$$,
    'org B user sees only org B customers'
);

select throws_ok(
    format($$insert into public.customers (org_id, name) values (%L, 'a-cust-1')$$, tests.org_id('Test A')),
    42501,
    'new row violates row-level security policy for table "customers"'
);

select lives_ok(
    format($$insert into public.customers (org_id, name) values (%L, 'b-cust-4')$$, tests.org_id('Test B')),
    'org B owner can add an org B customer'
);

select results_eq(
    $$select count(*)::int from public.customers where name = 'b-cust-4'$$,
    $$values (1)$$,
    'the added customer is visible to its org'
);

-- org B worker
select tests.act_as('b-worker');
select throws_ok(
    format($$insert into public.customers (org_id, name) values (%L, 'b-cust-5')$$, tests.org_id('Test B')),
    42501,
    'new row violates row-level security policy for table "customers"'
);

-- back to the org B owner for update/delete
select tests.act_as('b');

select is_empty(
    $$update public.customers set name = 'x' returning 1$$,
    'user cannot update customers'
);

select is_empty(
    $$delete from public.customers returning 1$$,
    'user cannot delete customers'
);

reset role;
select * from finish();
rollback;
