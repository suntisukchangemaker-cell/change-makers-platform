-- Phase 4: server transactions for campaign counts (FR-DM-01, CAP)
-- Atomic adjustment of active_hold_count / confirmed_count with capacity guard.

CREATE OR REPLACE FUNCTION public.adjust_campaign_counts(
  p_campaign_id uuid,
  p_hold_delta integer,
  p_confirmed_delta integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c record;
  new_hold integer;
  new_confirmed integer;
BEGIN
  SELECT * INTO c FROM public.campaigns WHERE id = p_campaign_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'campaign not found';
  END IF;

  new_hold := c.active_hold_count + p_hold_delta;
  new_confirmed := c.confirmed_count + p_confirmed_delta;

  IF new_hold < 0 OR new_confirmed < 0 THEN
    RAISE EXCEPTION 'campaign counts cannot be negative';
  END IF;

  IF c.capacity_mode = 'limited' AND c.max_participants IS NOT NULL THEN
    IF (new_hold + new_confirmed) > c.max_participants THEN
      RAISE EXCEPTION 'campaign capacity exceeded';
    END IF;
  END IF;

  UPDATE public.campaigns
  SET active_hold_count = new_hold,
      confirmed_count = new_confirmed,
      updated_at = now()
  WHERE id = p_campaign_id;
END;
$$;

REVOKE ALL ON FUNCTION public.adjust_campaign_counts(uuid, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.adjust_campaign_counts(uuid, integer, integer) TO service_role;
