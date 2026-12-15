SET local check_function_bodies = off;

CREATE SCHEMA "private";

CREATE TABLE "private"."org_counters" (
  "org_id"          uuid    NOT NULL,
  "next_job_number" integer NOT NULL DEFAULT 1,
  CONSTRAINT "org_counters_pkey" PRIMARY KEY (org_id)
);

CREATE TABLE "public"."customers" (
  "id"          uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "org_id"      uuid                     NOT NULL,
  "name"        text                     NOT NULL,
  "description" text,
  "created_at"  timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "customers_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."customers"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."jobs" (
  "id"             uuid    NOT NULL DEFAULT gen_random_uuid(),
  "org_id"         uuid    NOT NULL,
  "customer_id"    uuid    NOT NULL,
  "job_number"     integer,
  "client_address" text    NOT NULL,
  "description"    text    NOT NULL,
  CONSTRAINT "jobs_org_id_job_number_key" UNIQUE (org_id, job_number),
  CONSTRAINT "jobs_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."jobs"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."organizations" (
  "id"         uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "name"       text                     NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "organizations_name_key" UNIQUE (name),
  CONSTRAINT "organizations_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."organizations"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."profiles" (
  "id"     uuid NOT NULL,
  "org_id" uuid NOT NULL,
  "name"   text NOT NULL,
  CONSTRAINT "profiles_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."profiles"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."tasks" (
  "id"          uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "job_id"      uuid                     NOT NULL,
  "description" text                     NOT NULL,
  "created_at"  timestamp with time zone NOT NULL DEFAULT now(),
  "created_by"  uuid                     NOT NULL,
  CONSTRAINT "tasks_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."tasks"
  ENABLE ROW LEVEL SECURITY;

CREATE TYPE "public"."job_state" AS ENUM (
  'new',
  'open',
  'closed'
);

ALTER TABLE "public"."jobs"
  ADD COLUMN "state" public.job_state NOT NULL DEFAULT 'new'::public.job_state;

ALTER TABLE "public"."jobs"
  ADD COLUMN "created_at" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "public"."jobs"
  ADD COLUMN "closed_at" timestamp WITH time zone;

ALTER TABLE "public"."jobs"
  ADD COLUMN "created_by" uuid NOT NULL;

ALTER TABLE "public"."jobs"
  ADD COLUMN "closed_by" uuid;

ALTER TABLE "public"."jobs"
  ADD COLUMN "revision" integer NOT NULL DEFAULT 0;

CREATE TYPE "public"."profile_role" AS ENUM (
  'owner',
  'worker'
);

ALTER TABLE "public"."profiles"
  ADD COLUMN "role" public.profile_role NOT NULL;

ALTER TABLE "public"."profiles"
  ADD COLUMN "created_at" timestamp WITH time zone NOT NULL DEFAULT now();

CREATE OR REPLACE FUNCTION private.assign_job_number()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
    update private.org_counters
        set next_job_number = next_job_number + 1
        where org_id = new.org_id
        returning next_job_number - 1 into new.job_number;
        return new;
end;
$function$;

CREATE OR REPLACE FUNCTION private.in_my_org (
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
    where (select auth.uid()) = p.id and p.org_id = target_org
  );
end;
$function$;

CREATE OR REPLACE FUNCTION private.seed_job_number()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
    insert into private.org_counters (org_id) values (new.id);
    return null;
end;
$function$;

ALTER TABLE "public"."jobs"
  ADD CONSTRAINT "jobs_customer_id_fkey" FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE RESTRICT;

ALTER TABLE "private"."org_counters"
  ADD CONSTRAINT "org_counters_org_id_fkey" FOREIGN KEY (org_id) REFERENCES public.organizations(id) ON DELETE CASCADE;

ALTER TABLE "public"."customers"
  ADD CONSTRAINT "customers_org_id_fkey" FOREIGN KEY (org_id) REFERENCES public.organizations(id) ON DELETE CASCADE;

ALTER TABLE "public"."jobs"
  ADD CONSTRAINT "jobs_org_id_fkey" FOREIGN KEY (org_id) REFERENCES public.organizations(id) ON DELETE CASCADE;

ALTER TABLE "public"."profiles"
  ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."profiles"
  ADD CONSTRAINT "profiles_org_id_fkey" FOREIGN KEY (org_id) REFERENCES public.organizations(id) ON DELETE CASCADE;

ALTER TABLE "public"."jobs"
  ADD CONSTRAINT "jobs_closed_by_fkey" FOREIGN KEY (closed_by) REFERENCES public.profiles(id);

ALTER TABLE "public"."jobs"
  ADD CONSTRAINT "jobs_created_by_fkey" FOREIGN KEY (created_by) REFERENCES public.profiles(id);

ALTER TABLE "public"."tasks"
  ADD CONSTRAINT "tasks_created_by_fkey" FOREIGN KEY (created_by) REFERENCES public.profiles(id);

ALTER TABLE "public"."tasks"
  ADD CONSTRAINT "tasks_job_id_fkey" FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE CASCADE;

CREATE INDEX customer_org_id_idx ON public.customers USING btree (org_id);

CREATE INDEX job_created_by_idx ON public.jobs USING btree (created_by);

CREATE INDEX job_customer_id_idx ON public.jobs USING btree (customer_id);

CREATE INDEX job_org_id_idx ON public.jobs USING btree (org_id);

CREATE INDEX profile_org_id_idx ON public.profiles USING btree (org_id);

CREATE INDEX task_created_by_idx ON public.tasks USING btree (created_by);

CREATE INDEX task_job_id_idx ON public.tasks USING btree (job_id);

CREATE TRIGGER "increment job number"
  BEFORE INSERT ON public.jobs
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_job_number();

CREATE TRIGGER "seed job number"
  AFTER INSERT ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION private.seed_job_number();

CREATE POLICY "org profiles read customers" ON "public"."customers"
  FOR SELECT
  TO "authenticated"
  USING (private.in_my_org(org_id));

CREATE POLICY "org profiles access job" ON "public"."jobs"
  FOR ALL
  TO "authenticated"
  USING (private.in_my_org(org_id));

CREATE POLICY "org profiles read organizations" ON "public"."organizations"
  FOR SELECT
  TO "authenticated"
  USING (private.in_my_org(id));

CREATE POLICY "profiles can see profiles in their org" ON "public"."profiles"
  FOR SELECT
  TO "authenticated"
  USING (private.in_my_org(org_id));

CREATE POLICY "org profile of job access task" ON "public"."tasks"
  FOR ALL
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.jobs j
  WHERE ((j.id = tasks.job_id) AND private.in_my_org(j.org_id)))));

GRANT USAGE ON SCHEMA "private" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."customers" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."customers" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."customers" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."customers" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."jobs" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."jobs" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."jobs" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."jobs" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."organizations" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."organizations" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."organizations" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."organizations" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."profiles" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."tasks" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."tasks" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."tasks" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."tasks" TO "service_role";
