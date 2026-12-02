-- Phase 4: Campaign CMS + Capacity (FR-DM-01, W2-3, CAP)
-- Idempotent.

CREATE TABLE IF NOT EXISTS public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  pricing_type text NOT NULL DEFAULT 'free' CHECK (pricing_type IN ('free','paid')),
  fee_amount integer NOT NULL DEFAULT 0 CHECK (fee_amount >= 0),
  capacity_mode text NOT NULL DEFAULT 'unlimited' CHECK (capacity_mode IN ('unlimited','limited')),
  max_participants integer CHECK (max_participants IS NULL OR max_participants > 0),
  confirmed_count integer NOT NULL DEFAULT 0 CHECK (confirmed_count >= 0),
  active_hold_count integer NOT NULL DEFAULT 0 CHECK (active_hold_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS campaigns_set_updated_at ON public.campaigns;
CREATE TRIGGER campaigns_set_updated_at
  BEFORE UPDATE ON public.campaigns
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;

-- RLS: owner can CRUD; authenticated can read published campaigns
DROP POLICY IF EXISTS "campaigns_select_published_or_owner" ON public.campaigns;
CREATE POLICY "campaigns_select_published_or_owner" ON public.campaigns
  FOR SELECT TO authenticated
  USING (status = 'published' OR owner_id = auth.uid());

DROP POLICY IF EXISTS "campaigns_insert_owner" ON public.campaigns;
CREATE POLICY "campaigns_insert_owner" ON public.campaigns
  FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "campaigns_update_owner" ON public.campaigns;
CREATE POLICY "campaigns_update_owner" ON public.campaigns
  FOR UPDATE TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "campaigns_delete_owner" ON public.campaigns;
CREATE POLICY "campaigns_delete_owner" ON public.campaigns
  FOR DELETE TO authenticated
  USING (owner_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_campaigns_owner ON public.campaigns(owner_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON public.campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_source_project ON public.campaigns(source_project_id);
