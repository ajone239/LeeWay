begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

-- arrange (as postgres, RLS bypassed); helpers from 000_helpers.sql
select tests.make_org('Test A');
select tests.make_org('Test B');

select tests.make_user('no-profile');
select tests.make_member('a',  tests.org_id('Test A'));
select tests.make_member('a2', tests.org_id('Test A'));
select tests.make_member('b',  tests.org_id('Test B'));
select tests.make_member('b2', tests.org_id('Test B'));

-- anon
select tests.act_as_anon();
select is_empty(
    'select 1 from public.profiles',
    'anon sees no profiles'
);

-- no profile
select tests.act_as('no-profile');
select is_empty(
    'select 1 from public.profiles',
    'user without profile sees no profiles'
);

-- org A user
select tests.act_as('a');
select results_eq(
    'select name from public.profiles order by name',
    $$values ('a'::text), ('a2')$$,
    'org A user sees self and org A teammates only'
);

-- writes (as org A user)
select throws_ok(
    format(
        $$insert into public.profiles (id, org_id, name, role) values (%L, %L, 'x', 'worker')$$,
        tests.uid('no-profile'), tests.org_id('Test A')
    ),
    '42501',
    'new row violates row-level security policy for table "profiles"',
    'user cannot create profiles'
);

select is_empty(
    format($$update public.profiles set role = 'owner' where id = %L returning 1$$, tests.uid('a')),
    'user cannot change own role'
);

-- org B user
select tests.act_as('b');
select results_eq(
    'select name from public.profiles order by name',
    $$values ('b'::text), ('b2')$$,
    'org B user sees self and org B teammates only'
);

reset role;
select * from finish();
rollback;
