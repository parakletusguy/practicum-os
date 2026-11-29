BEGIN;

CREATE TYPE public."HostCapacityReviewStatus" AS ENUM ('PENDING', 'REVIEWED', 'DISMISSED');

CREATE TABLE public.host_capacity_responses (
  id text PRIMARY KEY,
  tenant_id text NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  source_id text NOT NULL,
  submitted_at timestamptz(6) NOT NULL,
  period text NOT NULL,
  contact_name text NOT NULL,
  contact_email text NOT NULL,
  departments jsonb NOT NULL,
  status public."HostCapacityReviewStatus" NOT NULL DEFAULT 'PENDING',
  reviewed_at timestamptz(6),
  CONSTRAINT host_capacity_responses_tenant_id_source_id_key UNIQUE (tenant_id, source_id)
);

CREATE INDEX host_capacity_responses_tenant_id_status_submitted_at_id_idx
  ON public.host_capacity_responses (tenant_id, status, submitted_at, id);

ALTER TABLE public.host_capacity_responses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.host_capacity_responses FROM PUBLIC, anon, authenticated;

COMMIT;
