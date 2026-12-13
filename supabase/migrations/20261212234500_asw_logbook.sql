ALTER TABLE public.practice_events
  ADD COLUMN IF NOT EXISTS asw_activity jsonb,
  ADD COLUMN IF NOT EXISTS asw_submitted_at timestamp(3);

CREATE UNIQUE INDEX IF NOT EXISTS practice_events_asw_reference_key
  ON public.practice_events (allocation_id, (asw_activity->>'reference'))
  WHERE asw_activity IS NOT NULL;
