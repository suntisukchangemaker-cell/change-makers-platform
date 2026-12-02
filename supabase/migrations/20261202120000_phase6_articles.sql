-- Phase 6: Articles (FR-DM-01, W1-1/2)
-- Idempotent.

CREATE TABLE IF NOT EXISTS public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  title text NOT NULL,
  content text,
  article_type text NOT NULL CHECK (article_type IN ('news','project_recap')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS articles_set_updated_at ON public.articles;
CREATE TRIGGER articles_set_updated_at
  BEFORE UPDATE ON public.articles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "articles_select_published_or_owner" ON public.articles;
CREATE POLICY "articles_select_published_or_owner" ON public.articles
  FOR SELECT TO authenticated
  USING (status = 'published' OR owner_id = auth.uid());

DROP POLICY IF EXISTS "articles_insert_owner" ON public.articles;
CREATE POLICY "articles_insert_owner" ON public.articles
  FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "articles_update_owner" ON public.articles;
CREATE POLICY "articles_update_owner" ON public.articles
  FOR UPDATE TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "articles_delete_owner" ON public.articles;
CREATE POLICY "articles_delete_owner" ON public.articles
  FOR DELETE TO authenticated
  USING (owner_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_articles_owner ON public.articles(owner_id);
CREATE INDEX IF NOT EXISTS idx_articles_status ON public.articles(status);
CREATE INDEX IF NOT EXISTS idx_articles_type ON public.articles(article_type);
