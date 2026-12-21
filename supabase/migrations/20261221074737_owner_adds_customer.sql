SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.is_owner_of (
  target_org uuid
)
  RETURNS boolean
  LANGUAGE plpgsql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  return exists (
    select 1 from public.profiles p
    where (select auth.uid()) = p.id and p.org_id = target_org and p.role = 'owner'
  );
end;
$function$;

CREATE POLICY "org owners add customers" ON "public"."customers"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (private.is_owner_of(org_id));
