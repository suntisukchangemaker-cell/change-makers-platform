// Shared composable for registrations / exception approval (Phase 5, FR-DEC-02)
export interface Registration {
  id: string
  campaign_id: string
  user_id: string
  payment_channel: 'qr_webhook' | 'cash' | 'proxy_transfer' | null
  payment_status: 'not_required' | 'awaiting_qr' | 'verified_auto' | 'pending_staff_approval' | 'verified_manual' | 'expired' | 'rejected'
  slip_storage_path: string | null
  slip_uploaded_by: string | null
  slip_uploaded_at: string | null
  created_at: string
  updated_at: string
}

export const useRegistrations = () => {
  const supabase = useSupabaseClient() as any
  const user = useSupabaseUser()

  const loading = ref(false)
  const error = ref<string | null>(null)
  const clearError = () => { error.value = null }

  const fetchRegistrations = async (status?: string): Promise<Registration[]> => {
    loading.value = true
    error.value = null
    try {
      let q = supabase.from('registrations').select('*').order('created_at', { ascending: false })
      if (status) q = q.eq('payment_status', status)
      const { data, error: err } = await q
      if (err) { error.value = err.message; return [] }
      return (data || []) as Registration[]
    } catch (e: any) {
      error.value = e?.message || 'Failed to fetch registrations'
      return []
    } finally {
      loading.value = false
    }
  }

  const approveException = async (registrationId: string): Promise<boolean> => {
    loading.value = true
    error.value = null
    try {
      const u = user.value
      if (!u) { error.value = 'Not authenticated'; return false }
      const { error: err } = await supabase.rpc('approve_exception_registration', {
        p_registration_id: registrationId,
        p_staff_user_id: u.id,
      })
      if (err) { error.value = err.message; return false }
      return true
    } catch (e: any) {
      error.value = e?.message || 'Failed to approve'
      return false
    } finally {
      loading.value = false
    }
  }

  const rejectException = async (registrationId: string): Promise<boolean> => {
    loading.value = true
    error.value = null
    try {
      const u = user.value
      if (!u) { error.value = 'Not authenticated'; return false }
      const { error: err } = await supabase.rpc('reject_exception_registration', {
        p_registration_id: registrationId,
        p_staff_user_id: u.id,
      })
      if (err) { error.value = err.message; return false }
      return true
    } catch (e: any) {
      error.value = e?.message || 'Failed to reject'
      return false
    } finally {
      loading.value = false
    }
  }

  return { loading, error, clearError, fetchRegistrations, approveException, rejectException }
}
