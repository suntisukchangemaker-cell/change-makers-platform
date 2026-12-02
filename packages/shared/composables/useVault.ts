// Shared composable for Vault (Phase 7, FR-DM-01, W3-1)
export interface VaultFolder {
  id: string
  owner_id: string
  parent_id: string | null
  name: string
  created_at: string
  updated_at: string
}

export interface VaultItem {
  id: string
  folder_id: string
  owner_id: string
  title: string
  encrypted_payload: string | null
  totp_encrypted: string | null
  password_updated_at: string | null
  created_at: string
  updated_at: string
}

export interface VaultFolderPermission {
  id: string
  folder_id: string
  user_id: string | null
  group_id: string | null
  role: 'read' | 'update' | 'owner'
  created_at: string
}

export const useVault = () => {
  const supabase = useSupabaseClient() as any
  const user = useSupabaseUser()

  const loading = ref(false)
  const error = ref<string | null>(null)
  const clearError = () => { error.value = null }

  const fetchFolders = async (): Promise<VaultFolder[]> => {
    loading.value = true
    error.value = null
    try {
      const { data, error: err } = await supabase
        .from('vault_folders')
        .select('*')
        .order('created_at', { ascending: false })
      if (err) { error.value = err.message; return [] }
      return (data || []) as VaultFolder[]
    } catch (e: any) {
      error.value = e?.message || 'Failed to fetch folders'
      return []
    } finally { loading.value = false }
  }

  const createFolder = async (name: string, parentId?: string | null): Promise<VaultFolder | null> => {
    loading.value = true
    error.value = null
    try {
      const u = user.value
      if (!u) { error.value = 'Not authenticated'; return null }
      const { data, error: err } = await supabase
        .from('vault_folders')
        .insert({ owner_id: u.id, name, parent_id: parentId || null })
        .select()
        .single()
      if (err) { error.value = err.message; return null }
      return data as VaultFolder
    } catch (e: any) {
      error.value = e?.message || 'Failed to create folder'
      return null
    } finally { loading.value = false }
  }

  const fetchItems = async (folderId: string): Promise<VaultItem[]> => {
    loading.value = true
    error.value = null
    try {
      const { data, error: err } = await supabase
        .from('vault_items')
        .select('*')
        .eq('folder_id', folderId)
        .order('created_at', { ascending: false })
      if (err) { error.value = err.message; return [] }
      return (data || []) as VaultItem[]
    } catch (e: any) {
      error.value = e?.message || 'Failed to fetch items'
      return []
    } finally { loading.value = false }
  }

  const createItem = async (folderId: string, title: string, encryptedPayload?: string): Promise<VaultItem | null> => {
    loading.value = true
    error.value = null
    try {
      const u = user.value
      if (!u) { error.value = 'Not authenticated'; return null }
      const { data, error: err } = await supabase
        .from('vault_items')
        .insert({ folder_id: folderId, owner_id: u.id, title, encrypted_payload: encryptedPayload || null })
        .select()
        .single()
      if (err) { error.value = err.message; return null }
      // best-effort audit log
      await supabase.from('vault_audit_logs').insert({ actor_id: u.id, item_id: data.id, folder_id: folderId, action: 'create' })
      return data as VaultItem
    } catch (e: any) {
      error.value = e?.message || 'Failed to create item'
      return null
    } finally { loading.value = false }
  }

  const fetchFolderPermissions = async (folderId: string): Promise<VaultFolderPermission[]> => {
    const { data, error: err } = await supabase
      .from('vault_folder_permissions')
      .select('*')
      .eq('folder_id', folderId)
    if (err) { error.value = err.message; return [] }
    return (data || []) as VaultFolderPermission[]
  }

  const addFolderPermission = async (folderId: string, targetUserId: string, role: 'read' | 'update' | 'owner'): Promise<boolean> => {
    loading.value = true
    error.value = null
    try {
      const { error: err } = await supabase
        .from('vault_folder_permissions')
        .upsert({ folder_id: folderId, user_id: targetUserId, role }, { onConflict: 'folder_id,user_id' })
      if (err) { error.value = err.message; return false }
      return true
    } catch (e: any) {
      error.value = e?.message || 'Failed to add permission'
      return false
    } finally { loading.value = false }
  }

  return { loading, error, clearError, fetchFolders, createFolder, fetchItems, createItem, fetchFolderPermissions, addFolderPermission }
}
