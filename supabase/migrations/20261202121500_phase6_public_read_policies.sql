-- Phase 6: public read for published campaigns/articles (W1-1/2)

DROP POLICY IF EXISTS "campaigns_select_published_anon" ON public.campaigns;
CREATE POLICY "campaigns_select_published_anon" ON public.campaigns
  FOR SELECT TO anon
  USING (status = 'published');

DROP POLICY IF EXISTS "articles_select_published_anon" ON public.articles;
CREATE POLICY "articles_select_published_anon" ON public.articles
  FOR SELECT TO anon
  USING (status = 'published');
