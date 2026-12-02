-- Phase 5: exception slip flow + staff approval (FR-DEC-02, FR-DM-01)
-- Idempotent.

CREATE OR REPLACE FUNCTION public.submit_exception_registration(
  p_campaign_id uuid,
  p_user_id uuid,
  p_payment_channel text,
  p_slip_storage_path text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c record;
  reg_id uuid;
BEGIN
  IF p_payment_channel NOT IN ('cash', 'proxy_transfer') THEN
    RAISE EXCEPTION 'invalid exception payment channel';
  END IF;

  SELECT * INTO c FROM public.campaigns WHERE id = p_campaign_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'campaign not found'; END IF;
  IF c.status <> 'published' THEN RAISE EXCEPTION 'campaign is not published'; END IF;

  INSERT INTO public.registrations (campaign_id, user_id, payment_channel, payment_status, slip_storage_path, slip_uploaded_by, slip_uploaded_at)
  VALUES (p_campaign_id, p_user_id, p_payment_channel, 'pending_staff_approval', p_slip_storage_path, p_user_id, CASE WHEN p_slip_storage_path IS NULL THEN NULL ELSE now() END)
  ON CONFLICT (campaign_id, user_id) DO UPDATE
    SET payment_channel = EXCLUDED.payment_channel,
        payment_status = 'pending_staff_approval',
        slip_storage_path = COALESCE(EXCLUDED.slip_storage_path, public.registrations.slip_storage_path),
        slip_uploaded_by = CASE WHEN EXCLUDED.slip_storage_path IS NULL THEN public.registrations.slip_uploaded_by ELSE EXCLUDED.slip_uploaded_by END,
        slip_uploaded_at = CASE WHEN EXCLUDED.slip_storage_path IS NULL THEN public.registrations.slip_uploaded_at ELSE EXCLUDED.slip_uploaded_at END,
        updated_at = now()
  RETURNING id INTO reg_id;

  RETURN reg_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.approve_exception_registration(p_registration_id uuid, p_staff_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r record;
  c record;
BEGIN
  SELECT * INTO r FROM public.registrations WHERE id = p_registration_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'registration not found'; END IF;
  IF r.payment_status <> 'pending_staff_approval' THEN RETURN false; END IF;

  SELECT * INTO c FROM public.campaigns WHERE id = r.campaign_id FOR UPDATE;
  IF c.owner_id <> p_staff_user_id THEN RAISE EXCEPTION 'not authorized'; END IF;

  IF c.capacity_mode = 'limited' AND c.max_participants IS NOT NULL THEN
    IF (c.confirmed_count + c.active_hold_count) >= c.max_participants THEN
      RAISE EXCEPTION 'campaign capacity exceeded';
    END IF;
  END IF;

  UPDATE public.registrations
  SET payment_status = 'verified_manual', updated_at = now()
  WHERE id = p_registration_id;

  UPDATE public.campaigns
  SET confirmed_count = confirmed_count + 1, updated_at = now()
  WHERE id = r.campaign_id;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.reject_exception_registration(p_registration_id uuid, p_staff_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r record;
  c record;
BEGIN
  SELECT * INTO r FROM public.registrations WHERE id = p_registration_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'registration not found'; END IF;
  IF r.payment_status <> 'pending_staff_approval' THEN RETURN false; END IF;

  SELECT * INTO c FROM public.campaigns WHERE id = r.campaign_id;
  IF c.owner_id <> p_staff_user_id THEN RAISE EXCEPTION 'not authorized'; END IF;

  UPDATE public.registrations
  SET payment_status = 'rejected', updated_at = now()
  WHERE id = p_registration_id;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_exception_registration(uuid, uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_exception_registration(uuid, uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_exception_registration(uuid, uuid, text, text) TO service_role;

REVOKE ALL ON FUNCTION public.approve_exception_registration(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.approve_exception_registration(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_exception_registration(uuid, uuid) TO service_role;

REVOKE ALL ON FUNCTION public.reject_exception_registration(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reject_exception_registration(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_exception_registration(uuid, uuid) TO service_role;
