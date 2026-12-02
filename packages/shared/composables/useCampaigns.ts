// Shared composable for Web 2 Campaign CMS (Phase 4, FR-DM-01, W2-3, CAP)
export interface Campaign {
  id: string
  source_project_id: string | null
  owner_id: string
  title: string
  description: string | null
  status: 'draft' | 'published' | 'archived'
  pricing_type: 'free' | 'paid'
  fee_amount: number
  capacity_mode: 'unlimited' | 'limited'
  max_participants: number | null
  confirmed_count: number
  active_hold_count: number
  created_at: string
  updated_at: string
}

export const useCampaigns = () => {
  const supabase = useSupabaseClient() as any
  const user = useSupabaseUser()

  const loading = ref(false)
  const error = ref<string | null>(null)
  const clearError = () => { error.value = null }

  const fetchCampaigns = async (): Promise<Campaign[]> => {
    loading.value = true
    error.value = null
    try {
      const { data, error: err } = await supabase
        .from('campaigns')
        .select('*')
        .order('created_at', { ascending: false })
      if (err) { error.value = err.message; return [] }
      return (data || []) as Campaign[]
    } catch (e: any) {
      error.value = e?.message || 'Failed to fetch campaigns'
      return []
    } finally {
      loading.value = false
    }
  }

  const createCampaign = async (params: {
    title: string
    description?: string
    pricing_type: 'free' | 'paid'
    fee_amount?: number
    capacity_mode: 'unlimited' | 'limited'
    max_participants?: number | null
  }): Promise<Campaign | null> => {
    loading.value = true
    error.value = null
    try {
      const u = user.value
      if (!u) { error.value = 'Not authenticated'; return null }
      const payload = {
        owner_id: u.id,
        title: params.title,
        description: params.description || null,
        pricing_type: params.pricing_type,
        fee_amount: params.pricing_type === 'paid' ? (params.fee_amount || 0) : 0,
        capacity_mode: params.capacity_mode,
        max_participants: params.capacity_mode === 'limited' ? (params.max_participants ?? null) : null,
        status: 'draft',
      }
      const { data, error: err } = await supabase.from('campaigns').insert(payload).select().single()
      if (err) { error.value = err.message; return null }
      return data as Campaign
    } catch (e: any) {
      error.value = e?.message || 'Failed to create campaign'
      return null
    } finally {
      loading.value = false
    }
  }

  return { loading, error, clearError, fetchCampaigns, createCampaign }
}
