-- Phase 5: capacity hold expiry (FR-ARCH-02, FR-DEC-07)
-- Idempotent.

CREATE OR REPLACE FUNCTION public.expire_stale_payment_intents()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r record;
  expired_count integer := 0;
BEGIN
  FOR r IN
    SELECT pi.id, pi.campaign_id, pi.user_id
    FROM public.payment_intents pi
    WHERE pi.status = 'awaiting_payment' AND pi.expires_at < now()
    FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE public.payment_intents
    SET status = 'expired', updated_at = now()
    WHERE id = r.id AND status = 'awaiting_payment';

    IF FOUND THEN
      UPDATE public.registrations
      SET payment_status = 'expired', updated_at = now()
      WHERE campaign_id = r.campaign_id AND user_id = r.user_id AND payment_status = 'awaiting_qr';

      IF FOUND THEN
        UPDATE public.campaigns
        SET active_hold_count = GREATEST(0, active_hold_count - 1), updated_at = now()
        WHERE id = r.campaign_id;
      END IF;

      expired_count := expired_count + 1;
    END IF;
  END LOOP;
  RETURN expired_count;
END;
$$;

REVOKE ALL ON FUNCTION public.expire_stale_payment_intents() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.expire_stale_payment_intents() TO service_role;

-- Best-effort pg_cron schedule (if extension available)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'expire_stale_payment_intents';
    PERFORM cron.schedule('expire_stale_payment_intents', '* * * * *', $cmd$select public.expire_stale_payment_intents();$cmd$);
  END IF;
EXCEPTION WHEN OTHERS THEN
  -- pg_cron not available or not permitted; function is still usable manually
  NULL;
END;
$$;
