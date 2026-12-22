CREATE TABLE "public"."job_pdfs" (
  "job_id" uuid    NOT NULL,
  "org_id" uuid    NOT NULL,
  "rev"    integer NOT NULL,
  "path"   text    NOT NULL,
  CONSTRAINT "job_pdfs_path_key" UNIQUE (path),
  CONSTRAINT "job_pdfs_pkey" PRIMARY KEY (job_id, rev)
);

ALTER TABLE "public"."job_pdfs"
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."job_pdfs"
  ADD CONSTRAINT "job_pdfs_job_id_fkey" FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE CASCADE;

ALTER TABLE "public"."job_pdfs"
  ADD CONSTRAINT "job_pdfs_org_id_fkey" FOREIGN KEY (org_id) REFERENCES public.organizations(id) ON DELETE CASCADE;

CREATE INDEX job_pdf_org_id_idx ON public.job_pdfs USING btree (org_id);

CREATE POLICY "org profiles read job pdf" ON "public"."job_pdfs"
  FOR SELECT
  TO "authenticated"
  USING (private.in_my_org(org_id));

CREATE POLICY "org profiles read job pdf object" ON "storage"."objects"
  FOR SELECT
  TO "authenticated"
  USING (((bucket_id = 'jobs-pdfs'::text) AND private.in_my_org(((storage.foldername(name))[1])::uuid)));

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."job_pdfs" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."job_pdfs" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."job_pdfs" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."job_pdfs" TO "service_role";
