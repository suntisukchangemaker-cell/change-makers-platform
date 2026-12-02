// Shared composable for Articles (Phase 6, FR-DM-01)
export interface Article {
  id: string
  owner_id: string
  source_project_id: string | null
  title: string
  content: string | null
  article_type: 'news' | 'project_recap'
  status: 'draft' | 'published' | 'archived'
  created_at: string
  updated_at: string
}

export const useArticles = () => {
  const supabase = useSupabaseClient() as any
  const user = useSupabaseUser()

  const loading = ref(false)
  const error = ref<string | null>(null)
  const clearError = () => { error.value = null }

  const fetchArticles = async (): Promise<Article[]> => {
    loading.value = true
    error.value = null
    try {
      const { data, error: err } = await supabase
        .from('articles')
        .select('*')
        .order('created_at', { ascending: false })
      if (err) { error.value = err.message; return [] }
      return (data || []) as Article[]
    } catch (e: any) {
      error.value = e?.message || 'Failed to fetch articles'
      return []
    } finally {
      loading.value = false
    }
  }

  const createArticle = async (params: {
    title: string
    content?: string
    article_type: 'news' | 'project_recap'
  }): Promise<Article | null> => {
    loading.value = true
    error.value = null
    try {
      const u = user.value
      if (!u) { error.value = 'Not authenticated'; return null }
      const { data, error: err } = await supabase
        .from('articles')
        .insert({
          owner_id: u.id,
          title: params.title,
          content: params.content || null,
          article_type: params.article_type,
          status: 'draft',
        })
        .select()
        .single()
      if (err) { error.value = err.message; return null }
      return data as Article
    } catch (e: any) {
      error.value = e?.message || 'Failed to create article'
      return null
    } finally {
      loading.value = false
    }
  }

  return { loading, error, clearError, fetchArticles, createArticle }
}
