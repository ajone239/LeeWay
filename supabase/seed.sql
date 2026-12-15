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
