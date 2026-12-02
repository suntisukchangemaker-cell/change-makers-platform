-- Phase 5: 10-min QR payment intent (FR-DM-01, FR-ARCH-02)
-- Idempotent.

CREATE TABLE IF NOT EXISTS public.payment_intents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  match_amount integer NOT NULL CHECK (match_amount >= 0),
  expires_at timestamptz NOT NULL,
  matched_email_tx_id text,
  status text NOT NULL DEFAULT 'awaiting_payment' CHECK (status IN ('awaiting_payment','matched','expired','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS payment_intents_set_updated_at ON public.payment_intents;
CREATE TRIGGER payment_intents_set_updated_at
  BEFORE UPDATE ON public.payment_intents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.payment_intents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "payment_intents_select_own_or_owner" ON public.payment_intents;
CREATE POLICY "payment_intents_select_own_or_owner" ON public.payment_intents
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_id AND c.owner_id = auth.uid())
  );

CREATE INDEX IF NOT EXISTS idx_payment_intents_campaign ON public.payment_intents(campaign_id);
CREATE INDEX IF NOT EXISTS idx_payment_intents_user ON public.payment_intents(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_intents_status ON public.payment_intents(status);

-- Atomic: create payment intent + awaiting_qr registration + hold
CREATE OR REPLACE FUNCTION public.create_payment_intent(p_campaign_id uuid, p_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c record;
  intent_id uuid;
  reg_id uuid;
BEGIN
  SELECT * INTO c FROM public.campaigns WHERE id = p_campaign_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'campaign not found'; END IF;
  IF c.pricing_type <> 'paid' THEN RAISE EXCEPTION 'campaign is not paid'; END IF;
  IF c.status <> 'published' THEN RAISE EXCEPTION 'campaign is not published'; END IF;

  IF c.capacity_mode = 'limited' AND c.max_participants IS NOT NULL THEN
    IF (c.confirmed_count + c.active_hold_count) >= c.max_participants THEN
      RAISE EXCEPTION 'campaign capacity exceeded';
    END IF;
  END IF;

  INSERT INTO public.registrations (campaign_id, user_id, payment_channel, payment_status)
  VALUES (p_campaign_id, p_user_id, 'qr_webhook', 'awaiting_qr')
  ON CONFLICT (campaign_id, user_id) DO UPDATE
    SET payment_channel = 'qr_webhook', payment_status = 'awaiting_qr', updated_at = now()
  RETURNING id INTO reg_id;

  UPDATE public.campaigns
  SET active_hold_count = active_hold_count + 1, updated_at = now()
  WHERE id = p_campaign_id;

  INSERT INTO public.payment_intents (campaign_id, user_id, match_amount, expires_at, status)
  VALUES (p_campaign_id, p_user_id, c.fee_amount, now() + interval '10 minutes', 'awaiting_payment')
  RETURNING id INTO intent_id;

  RETURN intent_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_payment_intent(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_payment_intent(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_payment_intent(uuid, uuid) TO service_role;
