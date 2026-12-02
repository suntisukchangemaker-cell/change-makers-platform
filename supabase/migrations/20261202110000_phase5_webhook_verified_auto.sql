-- Phase 5: webhook payment verification -> verified_auto (FR-ARCH-02, FR-DM-01)
-- Idempotent.

CREATE OR REPLACE FUNCTION public.verify_payment_intent(p_intent_id uuid, p_email_tx_id text DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  i record;
  c record;
BEGIN
  SELECT * INTO i FROM public.payment_intents WHERE id = p_intent_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'payment intent not found'; END IF;
  IF i.status <> 'awaiting_payment' THEN RETURN false; END IF;
  IF i.expires_at < now() THEN RETURN false; END IF;

  SELECT * INTO c FROM public.campaigns WHERE id = i.campaign_id FOR UPDATE;

  UPDATE public.payment_intents
  SET status = 'matched', matched_email_tx_id = COALESCE(p_email_tx_id, matched_email_tx_id), updated_at = now()
  WHERE id = p_intent_id;

  UPDATE public.registrations
  SET payment_status = 'verified_auto', payment_channel = 'qr_webhook', updated_at = now()
  WHERE campaign_id = i.campaign_id AND user_id = i.user_id;

  UPDATE public.campaigns
  SET active_hold_count = GREATEST(0, active_hold_count - 1),
      confirmed_count = confirmed_count + 1,
      updated_at = now()
  WHERE id = i.campaign_id;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.verify_payment_intent(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_payment_intent(uuid, text) TO service_role;
