// Shared composable for Web 2 Projects (Phase 3, FR-DM-01)
export interface Project {
  id: string
  name: string
  description: string | null
  owner_id: string
  status: 'active' | 'archived'
  created_at: string
  updated_at: string
}

export const useProjects = () => {
  const supabase = useSupabaseClient() as any
  const user = useSupabaseUser()

  const loading = ref(false)
  const error = ref<string | null>(null)
  const clearError = () => { error.value = null }

  const fetchProjects = async (): Promise<Project[]> => {
    loading.value = true
    error.value = null
    try {
      const { data, error: err } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false })
      if (err) { error.value = err.message; return [] }
      return (data || []) as Project[]
    } catch (e: any) {
      error.value = e?.message || 'Failed to fetch projects'
      return []
    } finally {
      loading.value = false
    }
  }

  const createProject = async (params: { name: string; description?: string }): Promise<Project | null> => {
    loading.value = true
    error.value = null
    try {
      const u = user.value
      if (!u) { error.value = 'Not authenticated'; return null }
      const { data, error: err } = await supabase
        .from('projects')
        .insert({ name: params.name, description: params.description || null, owner_id: u.id })
        .select()
        .single()
      if (err) { error.value = err.message; return null }
      // Add owner as project member (master gate)
      await supabase.from('project_members').insert({ project_id: data.id, user_id: u.id, role: 'owner' })
      return data as Project
    } catch (e: any) {
      error.value = e?.message || 'Failed to create project'
      return null
    } finally {
      loading.value = false
    }
  }

  return { loading, error, clearError, fetchProjects, createProject }
}
