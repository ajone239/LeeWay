DROP POLICY "org profiles access job" ON "public"."jobs";

DROP POLICY "org profile of job access task" ON "public"."tasks";

CREATE POLICY "org profiles insert job" ON "public"."jobs"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (private.in_my_org(org_id));

CREATE POLICY "org profiles read job" ON "public"."jobs"
  FOR SELECT
  TO "authenticated"
  USING (private.in_my_org(org_id));

CREATE POLICY "org profiles update job" ON "public"."jobs"
  FOR UPDATE
  TO "authenticated"
  USING (((private.in_my_org(org_id) AND (state = ANY (ARRAY['new'::public.job_state, 'open'::public.job_state])) AND (revision = 0)) OR private.is_owner_of(org_id)))
  WITH
    CHECK
    (((private.in_my_org(org_id) AND (state = ANY (ARRAY['new'::public.job_state, 'open'::public.job_state])) AND (revision = 0)) OR (private.is_owner_of(org_id) AND (state =
    'closed'::public.job_state) AND (closed_at IS NOT NULL) AND (closed_by IS NOT NULL))));

CREATE POLICY "org profile of job insert task" ON "public"."tasks"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((EXISTS ( SELECT 1
   FROM public.jobs j
  WHERE ((j.id = tasks.job_id) AND private.in_my_org(j.org_id) AND (j.state = ANY (ARRAY['new'::public.job_state, 'open'::public.job_state]))))));

CREATE POLICY "org profile of job read task" ON "public"."tasks"
  FOR SELECT
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.jobs j
  WHERE ((j.id = tasks.job_id) AND private.in_my_org(j.org_id)))));
