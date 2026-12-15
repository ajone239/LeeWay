begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

-- arrange (as postgres, RLS bypassed); helpers from 000_helpers.sql
select tests.make_org('Test A');
select tests.make_org('Test B');

select tests.make_user('no-profile');
select tests.make_member('a', tests.org_id('Test A'));
select tests.make_member('b', tests.org_id('Test B'));

-- anon
select tests.act_as_anon();
select is_empty(
    'select 1 from public.organizations',
    'anon sees no organizations'
);

-- no profile
select tests.act_as('no-profile');
select is_empty(
    'select 1 from public.organizations',
    'user without profile sees no organizations'
);

-- org A user
select tests.act_as('a');
select results_eq(
    'select name from public.organizations order by name',
    $$values ('Test A'::text)$$,
    'org A user sees only org A'
);

-- writes (as org A user)
select throws_ok(
    $$insert into public.organizations (name) values ('Test C')$$,
    '42501',
    'new row violates row-level security policy for table "organizations"',
    'user cannot create organizations'
);

select is_empty(
    $$update public.organizations set name = 'x' returning 1$$,
    'user cannot update organizations'
);

-- org B user
select tests.act_as('b');
select results_eq(
    'select name from public.organizations order by name',
    $$values ('Test B'::text)$$,
    'org B user sees only org B'
);

reset role;
select * from finish();
rollback;
