-- Local dev seed. Runs as postgres on `supabase db reset` (RLS bypassed).
-- All users' password: password123

-- Orgs
insert into public.organizations (id, name) values
  ('00000000-0000-0000-0000-00000000a000', 'Alpha'),
  ('00000000-0000-0000-0000-00000000b000', 'Beta');

-- Auth users
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt('password123', extensions.gen_salt('bf')),
  now(), '{"provider":"email","providers":["email"]}', '{}',
  now(), now(),
  '', '', '', ''
from (values
  ('00000000-0000-0000-0000-00000000a001'::uuid, 'alpha.owner@test.local'),
  ('00000000-0000-0000-0000-00000000a002'::uuid, 'alpha.worker@test.local'),
  ('00000000-0000-0000-0000-00000000b001'::uuid, 'beta.owner@test.local'),
  ('00000000-0000-0000-0000-00000000b002'::uuid, 'beta.worker@test.local')
) as u(id, email);

-- Email identities (needed for email/password sign-in)
insert into auth.identities (
  id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
)
select
  gen_random_uuid(), u.id, u.id::text, 'email',
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  now(), now(), now()
from auth.users u
where u.email like '%@test.local';

-- Profiles
insert into public.profiles (id, org_id, name, role) values
  ('00000000-0000-0000-0000-00000000a001', '00000000-0000-0000-0000-00000000a000', 'Alpha Owner',  'owner'),
  ('00000000-0000-0000-0000-00000000a002', '00000000-0000-0000-0000-00000000a000', 'Alpha Worker', 'worker'),
  ('00000000-0000-0000-0000-00000000b001', '00000000-0000-0000-0000-00000000b000', 'Beta Owner',   'owner'),
  ('00000000-0000-0000-0000-00000000b002', '00000000-0000-0000-0000-00000000b000', 'Beta Worker',  'worker');

-- Customers
insert into public.customers (id, org_id, name, description) values
  ('00000000-0000-0000-0000-00000000a100', '00000000-0000-0000-0000-00000000a000', 'Acme Property Mgmt', 'Multi-unit residential'),
  ('00000000-0000-0000-0000-00000000a200', '00000000-0000-0000-0000-00000000a000', 'Hilltop Diner',      'Restaurant, single site'),
  ('00000000-0000-0000-0000-00000000b100', '00000000-0000-0000-0000-00000000b000', 'Riverside Clinic',   'Medical office');

-- Jobs (job_number assigned by trigger, in insert order per org)
-- Owners create and close jobs. Closed jobs are backdated.
insert into public.jobs (
  id, org_id, customer_id, client_address, description, state,
  created_at, closed_at, created_by, closed_by
) values
  -- Alpha / Acme: 2 open, 2 closed
  ('00000000-0000-0000-0000-00000000a101', '00000000-0000-0000-0000-00000000a000', '00000000-0000-0000-0000-00000000a100',
   '12 Elm St, Unit 3',  'Replace kitchen faucet',     'closed', now() - interval '30 days', now() - interval '28 days', '00000000-0000-0000-0000-00000000a001', '00000000-0000-0000-0000-00000000a001'),
  ('00000000-0000-0000-0000-00000000a102', '00000000-0000-0000-0000-00000000a000', '00000000-0000-0000-0000-00000000a100',
   '12 Elm St, Unit 7',  'Repair bathroom drywall',    'closed', now() - interval '21 days', now() - interval '18 days', '00000000-0000-0000-0000-00000000a001', '00000000-0000-0000-0000-00000000a001'),
  ('00000000-0000-0000-0000-00000000a103', '00000000-0000-0000-0000-00000000a000', '00000000-0000-0000-0000-00000000a100',
   '14 Elm St, Lobby',   'Repaint lobby and hallway',  'open',   now() - interval '5 days',  null, '00000000-0000-0000-0000-00000000a001', null),
  ('00000000-0000-0000-0000-00000000a104', '00000000-0000-0000-0000-00000000a000', '00000000-0000-0000-0000-00000000a100',
   '12 Elm St, Unit 1',  'Water heater not heating',   'open',   now() - interval '1 day',   null, '00000000-0000-0000-0000-00000000a001', null),
  -- Alpha / Hilltop: 1 open, 3 closed
  ('00000000-0000-0000-0000-00000000a201', '00000000-0000-0000-0000-00000000a000', '00000000-0000-0000-0000-00000000a200',
   '88 Summit Rd',       'Fix walk-in cooler door seal', 'closed', now() - interval '45 days', now() - interval '44 days', '00000000-0000-0000-0000-00000000a001', '00000000-0000-0000-0000-00000000a001'),
  ('00000000-0000-0000-0000-00000000a202', '00000000-0000-0000-0000-00000000a000', '00000000-0000-0000-0000-00000000a200',
   '88 Summit Rd',       'Install new hood vent filters', 'closed', now() - interval '25 days', now() - interval '24 days', '00000000-0000-0000-0000-00000000a001', '00000000-0000-0000-0000-00000000a001'),
  ('00000000-0000-0000-0000-00000000a203', '00000000-0000-0000-0000-00000000a000', '00000000-0000-0000-0000-00000000a200',
   '88 Summit Rd',       'Patch parking lot potholes', 'closed', now() - interval '12 days', now() - interval '10 days', '00000000-0000-0000-0000-00000000a001', '00000000-0000-0000-0000-00000000a001'),
  ('00000000-0000-0000-0000-00000000a204', '00000000-0000-0000-0000-00000000a000', '00000000-0000-0000-0000-00000000a200',
   '88 Summit Rd',       'Replace dining room lighting', 'open',  now() - interval '3 days',  null, '00000000-0000-0000-0000-00000000a001', null),
  -- Beta / Riverside: 2 open, 2 closed
  ('00000000-0000-0000-0000-00000000b101', '00000000-0000-0000-0000-00000000b000', '00000000-0000-0000-0000-00000000b100',
   '300 River Ave, Ste 2', 'Rewire exam room outlets',  'closed', now() - interval '40 days', now() - interval '37 days', '00000000-0000-0000-0000-00000000b001', '00000000-0000-0000-0000-00000000b001'),
  ('00000000-0000-0000-0000-00000000b102', '00000000-0000-0000-0000-00000000b000', '00000000-0000-0000-0000-00000000b100',
   '300 River Ave, Ste 2', 'Replace waiting room carpet', 'closed', now() - interval '20 days', now() - interval '15 days', '00000000-0000-0000-0000-00000000b001', '00000000-0000-0000-0000-00000000b001'),
  ('00000000-0000-0000-0000-00000000b103', '00000000-0000-0000-0000-00000000b000', '00000000-0000-0000-0000-00000000b100',
   '300 River Ave, Ste 2', 'HVAC service, rooftop unit', 'open',  now() - interval '4 days',  null, '00000000-0000-0000-0000-00000000b001', null),
  ('00000000-0000-0000-0000-00000000b104', '00000000-0000-0000-0000-00000000b000', '00000000-0000-0000-0000-00000000b100',
   '300 River Ave, Ste 2', 'Install ADA grab bars',     'open',   now() - interval '2 days',  null, '00000000-0000-0000-0000-00000000b001', null);

-- revision: 0 = open, 1 = closed, n = n - 1 edits after close
update public.jobs set revision = 1 where state = 'closed';

-- Tasks (3-5 per job; mix of owner- and worker-created, matching the job's org)
insert into public.tasks (job_id, description, created_by, created_at)
select
  t.job_id::uuid,
  t.description,
  case when t.by_worker
    then (case when j.org_id = '00000000-0000-0000-0000-00000000a000'::uuid
            then '00000000-0000-0000-0000-00000000a002' else '00000000-0000-0000-0000-00000000b002' end)::uuid
    else j.created_by
  end,
  j.created_at + (t.ord * interval '1 hour')
from (values
  ('00000000-0000-0000-0000-00000000a101', 1, 'Shut off water supply',          false),
  ('00000000-0000-0000-0000-00000000a101', 2, 'Remove old faucet',              true),
  ('00000000-0000-0000-0000-00000000a101', 3, 'Install and test new faucet',    true),

  ('00000000-0000-0000-0000-00000000a102', 1, 'Cut out damaged section',        true),
  ('00000000-0000-0000-0000-00000000a102', 2, 'Hang and tape new drywall',      true),
  ('00000000-0000-0000-0000-00000000a102', 3, 'Mud and sand',                   true),
  ('00000000-0000-0000-0000-00000000a102', 4, 'Prime and paint',                false),

  ('00000000-0000-0000-0000-00000000a103', 1, 'Confirm paint colors with manager', false),
  ('00000000-0000-0000-0000-00000000a103', 2, 'Cover floors and fixtures',      true),
  ('00000000-0000-0000-0000-00000000a103', 3, 'Patch wall dings',               true),
  ('00000000-0000-0000-0000-00000000a103', 4, 'Paint first coat',               true),
  ('00000000-0000-0000-0000-00000000a103', 5, 'Paint second coat',              true),

  ('00000000-0000-0000-0000-00000000a104', 1, 'Check pilot light and thermostat', true),
  ('00000000-0000-0000-0000-00000000a104', 2, 'Test heating element',           true),
  ('00000000-0000-0000-0000-00000000a104', 3, 'Order replacement part',         false),

  ('00000000-0000-0000-0000-00000000a201', 1, 'Measure door gasket',            true),
  ('00000000-0000-0000-0000-00000000a201', 2, 'Remove old gasket',              true),
  ('00000000-0000-0000-0000-00000000a201', 3, 'Install new gasket and check seal', true),

  ('00000000-0000-0000-0000-00000000a202', 1, 'Remove old filters',             true),
  ('00000000-0000-0000-0000-00000000a202', 2, 'Clean hood plenum',              true),
  ('00000000-0000-0000-0000-00000000a202', 3, 'Install new filters',            true),
  ('00000000-0000-0000-0000-00000000a202', 4, 'Log service date on hood tag',   false),

  ('00000000-0000-0000-0000-00000000a203', 1, 'Mark potholes',                  false),
  ('00000000-0000-0000-0000-00000000a203', 2, 'Clean and prep holes',           true),
  ('00000000-0000-0000-0000-00000000a203', 3, 'Fill with cold patch and compact', true),

  ('00000000-0000-0000-0000-00000000a204', 1, 'Pick fixtures with owner',       false),
  ('00000000-0000-0000-0000-00000000a204', 2, 'Turn off breaker',               true),
  ('00000000-0000-0000-0000-00000000a204', 3, 'Remove old fixtures',            true),
  ('00000000-0000-0000-0000-00000000a204', 4, 'Install new fixtures',           true),

  ('00000000-0000-0000-0000-00000000b101', 1, 'Map circuits on panel',          true),
  ('00000000-0000-0000-0000-00000000b101', 2, 'Replace outlets with hospital-grade', true),
  ('00000000-0000-0000-0000-00000000b101', 3, 'Test GFCI and polarity',         true),
  ('00000000-0000-0000-0000-00000000b101', 4, 'Label panel',                    false),

  ('00000000-0000-0000-0000-00000000b102', 1, 'Move furniture out',             true),
  ('00000000-0000-0000-0000-00000000b102', 2, 'Pull old carpet and pad',        true),
  ('00000000-0000-0000-0000-00000000b102', 3, 'Install new carpet tiles',       true),

  ('00000000-0000-0000-0000-00000000b103', 1, 'Replace air filters',            true),
  ('00000000-0000-0000-0000-00000000b103', 2, 'Check refrigerant levels',       true),
  ('00000000-0000-0000-0000-00000000b103', 3, 'Clean condenser coils',          true),
  ('00000000-0000-0000-0000-00000000b103', 4, 'Inspect belts',                  true),
  ('00000000-0000-0000-0000-00000000b103', 5, 'Write up service report',        false),

  ('00000000-0000-0000-0000-00000000b104', 1, 'Locate studs at each location',  true),
  ('00000000-0000-0000-0000-00000000b104', 2, 'Mount grab bars',                true),
  ('00000000-0000-0000-0000-00000000b104', 3, 'Load test each bar',             false)
) as t(job_id, ord, description, by_worker)
join public.jobs j on j.id = t.job_id::uuid;
