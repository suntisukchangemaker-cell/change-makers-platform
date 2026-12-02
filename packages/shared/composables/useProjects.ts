// Shared composable for Web 2 Projects/Tasks/Threads (Phase 3, FR-DM-01)
export interface Project {
  id: string
  name: string
  description: string | null
  owner_id: string
  status: 'active' | 'archived'
  created_at: string
  updated_at: string
}

export interface Task {
  id: string
  project_id: string
  title: string
  description: string | null
  status: 'todo' | 'in_progress' | 'done'
  assignee_id: string | null
  due_date: string | null
  created_by: string
  created_at: string
  updated_at: string
}

export interface Thread {
  id: string
  project_id: string | null
  title: string
  content: string | null
  author_id: string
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

  const fetchProject = async (id: string): Promise<Project | null> => {
    loading.value = true
    error.value = null
    try {
      const { data, error: err } = await supabase.from('projects').select('*').eq('id', id).maybeSingle()
      if (err) { error.value = err.message; return null }
      return (data as Project) || null
    } catch (e: any) {
      error.value = e?.message || 'Failed to fetch project'
      return null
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
      await supabase.from('project_members').insert({ project_id: data.id, user_id: u.id, role: 'owner' })
      return data as Project
    } catch (e: any) {
      error.value = e?.message || 'Failed to create project'
      return null
    } finally {
      loading.value = false
    }
  }

  const fetchTasks = async (projectId: string): Promise<Task[]> => {
    loading.value = true
    error.value = null
    try {
      const { data, error: err } = await supabase
        .from('tasks')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: true })
      if (err) { error.value = err.message; return [] }
      return (data || []) as Task[]
    } catch (e: any) {
      error.value = e?.message || 'Failed to fetch tasks'
      return []
    } finally {
      loading.value = false
    }
  }

  const createTask = async (params: { project_id: string; title: string; description?: string }): Promise<Task | null> => {
    loading.value = true
    error.value = null
    try {
      const u = user.value
      if (!u) { error.value = 'Not authenticated'; return null }
      const { data, error: err } = await supabase
        .from('tasks')
        .insert({
          project_id: params.project_id,
          title: params.title,
          description: params.description || null,
          created_by: u.id,
        })
        .select()
        .single()
      if (err) { error.value = err.message; return null }
      return data as Task
    } catch (e: any) {
      error.value = e?.message || 'Failed to create task'
      return null
    } finally {
      loading.value = false
    }
  }

  const fetchThreads = async (projectId: string): Promise<Thread[]> => {
    loading.value = true
    error.value = null
    try {
      const { data, error: err } = await supabase
        .from('threads')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })
      if (err) { error.value = err.message; return [] }
      return (data || []) as Thread[]
    } catch (e: any) {
      error.value = e?.message || 'Failed to fetch threads'
      return []
    } finally {
      loading.value = false
    }
  }

  const createThread = async (params: { project_id: string; title: string; content?: string }): Promise<Thread | null> => {
    loading.value = true
    error.value = null
    try {
      const u = user.value
      if (!u) { error.value = 'Not authenticated'; return null }
      const { data, error: err } = await supabase
        .from('threads')
        .insert({
          project_id: params.project_id,
          title: params.title,
          content: params.content || null,
          author_id: u.id,
        })
        .select()
        .single()
      if (err) { error.value = err.message; return null }
      return data as Thread
    } catch (e: any) {
      error.value = e?.message || 'Failed to create thread'
      return null
    } finally {
      loading.value = false
    }
  }

  return { loading, error, clearError, fetchProjects, fetchProject, createProject, fetchTasks, createTask, fetchThreads, createThread }
}
