-- Phase 5: Registrations + free event registration (FR-DM-01, FR-ARCH-02, W1-3)
-- Idempotent.

CREATE TABLE IF NOT EXISTS public.registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  payment_channel text CHECK (payment_channel IN ('qr_webhook','cash','proxy_transfer')),
  payment_status text NOT NULL DEFAULT 'not_required'
    CHECK (payment_status IN ('not_required','awaiting_qr','verified_auto','pending_staff_approval','verified_manual','expired','rejected')),
  slip_storage_path text,
  slip_uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  slip_uploaded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, user_id)
);

DROP TRIGGER IF EXISTS registrations_set_updated_at ON public.registrations;
CREATE TRIGGER registrations_set_updated_at
  BEFORE UPDATE ON public.registrations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;

-- RLS: user can read/insert own registrations; owner of campaign can read all for their campaign
DROP POLICY IF EXISTS "registrations_select_own_or_campaign_owner" ON public.registrations;
CREATE POLICY "registrations_select_own_or_campaign_owner" ON public.registrations
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "registrations_insert_own" ON public.registrations;
CREATE POLICY "registrations_insert_own" ON public.registrations
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "registrations_update_own" ON public.registrations;
CREATE POLICY "registrations_update_own" ON public.registrations
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_registrations_campaign ON public.registrations(campaign_id);
CREATE INDEX IF NOT EXISTS idx_registrations_user ON public.registrations(user_id);
CREATE INDEX IF NOT EXISTS idx_registrations_status ON public.registrations(payment_status);

-- Atomic free registration (server transaction)
CREATE OR REPLACE FUNCTION public.register_free_campaign(p_campaign_id uuid, p_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c record;
  reg_id uuid;
BEGIN
  SELECT * INTO c FROM public.campaigns WHERE id = p_campaign_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'campaign not found'; END IF;
  IF c.pricing_type <> 'free' THEN RAISE EXCEPTION 'campaign is not free'; END IF;
  IF c.status <> 'published' THEN RAISE EXCEPTION 'campaign is not published'; END IF;

  IF c.capacity_mode = 'limited' AND c.max_participants IS NOT NULL THEN
    IF (c.confirmed_count + c.active_hold_count) >= c.max_participants THEN
      RAISE EXCEPTION 'campaign capacity exceeded';
    END IF;
  END IF;

  INSERT INTO public.registrations (campaign_id, user_id, payment_channel, payment_status)
  VALUES (p_campaign_id, p_user_id, NULL, 'not_required')
  RETURNING id INTO reg_id;

  UPDATE public.campaigns
  SET confirmed_count = confirmed_count + 1, updated_at = now()
  WHERE id = p_campaign_id;

  RETURN reg_id;
END;
$$;

REVOKE ALL ON FUNCTION public.register_free_campaign(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_free_campaign(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.register_free_campaign(uuid, uuid) TO service_role;
