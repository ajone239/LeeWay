LeeWay: Track your work _the Lee Way_
====================

```txt
    __            _       __
   / /   ___  ___| |     / /___ ___  __
  / /   / _ \/ _ \ | /| / / __ `/ / / /
 / /___/  __/  __/ |/ |/ / /_/ / /_/ /
/_____/\___/\___/|__/|__/\__,_/\__, /
                              /____/
```

## DB devving

```bash
supabase db reset   # apply schemas + seed.sql
supabase status     # API :54321, DB :54322, anon key
```

Seed users (password `password123`): `alpha.owner`, `alpha.worker`, `beta.owner`, `beta.worker` `@test.local`. IDs in `supabase/seed.sql`.

### RLS check via psql (impersonate a user)

```bash
psql postgresql://postgres:postgres@127.0.0.1:54322/postgres
```

```sql
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"<user-uuid>","role":"authenticated"}';
select * from public.profiles;   -- only the user's org
rollback;
```

Use `set local role anon;` (no claims) to check anon sees nothing.

### RLS check via curl (real login through the API)

```bash
ANON=<anon key>
curl -s 'http://127.0.0.1:54321/auth/v1/token?grant_type=password' \
     -H "apikey: $ANON" -H 'Content-Type: application/json' \
     -d '{"email":"alpha.worker@test.local","password":"password123"}' | \
     jq -r .access_token | \
     read TOKEN

curl -s 'http://127.0.0.1:54321/rest/v1/profiles?select=*' \
  -H "apikey: $ANON" -H "Authorization: Bearer $TOKEN"
```

Drop the `Authorization` header to query as anon. RLS-denied reads return `[]`, not an error.
