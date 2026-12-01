// Shared auth composable for Change-Makers Platform
// Wraps Supabase Auth with account-type awareness.

export type AccountType = 'public' | 'member' | 'lead' | 'admin'

export interface SignUpParams {
  email: string
  password: string
  accountType?: AccountType
  displayName?: string
}

// Map domain account type -> DB accounts.account_type (check constraint: customer/provider/agency)
function toDbAccountType(t: AccountType): 'customer' | 'provider' {
  if (t === 'member' || t === 'admin') return 'provider'
  return 'customer'
}

export const useAuth = () => {
  const supabase = useSupabaseClient() as any
  const user = useSupabaseUser()

  const loading = ref(false)
  const error = ref<string | null>(null)

  const clearError = () => { error.value = null }

  // Email/Password signup. Account row is created by DB trigger on auth.users insert.
  const signUp = async (params: SignUpParams): Promise<{ success: boolean; error?: string }> => {
    loading.value = true
    error.value = null
    try {
      const dbType = toDbAccountType(params.accountType || 'public')
      const { error: err } = await supabase.auth.signUp({
        email: params.email,
        password: params.password,
        options: {
          data: {
            accountType: dbType, // read by on_auth_user_created_account trigger
            displayName: params.displayName,
          },
          emailRedirectTo: `${window.location.origin}/auth/confirm?next=/signup/username`,
        },
      })
      if (err) {
        error.value = err.message
        return { success: false, error: err.message }
      }
      return { success: true }
    } catch (e: any) {
      error.value = e?.message || 'Signup failed'
      return { success: false, error: error.value! }
    } finally {
      loading.value = false
    }
  }

  // Complete profile after signup (username + display name). Profile row created here.
  const completeProfile = async (params: { username: string; displayName?: string }): Promise<{ success: boolean; error?: string }> => {
    loading.value = true
    error.value = null
    try {
      const u = user.value
      if (!u) {
        error.value = 'Not authenticated'
        return { success: false, error: error.value }
      }
      const username = params.username.trim().toLowerCase()
      const { error: err } = await supabase.from('profiles').upsert({
        id: u.id,
        account_id: u.id,
        username,
        display_name: params.displayName || username,
        profile_kind: 'personal',
        is_public: true,
      })
      if (err) {
        error.value = err.message
        return { success: false, error: err.message }
      }
      return { success: true }
    } catch (e: any) {
      error.value = e?.message || 'Profile completion failed'
      return { success: false, error: error.value! }
    } finally {
      loading.value = false
    }
  }

  // Email/Password login
  const signIn = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    loading.value = true
    error.value = null
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password })
      if (err) {
        error.value = err.message
        return { success: false, error: err.message }
      }
      return { success: true }
    } catch (e: any) {
      error.value = e?.message || 'Login failed'
      return { success: false, error: error.value! }
    } finally {
      loading.value = false
    }
  }

  // Google OAuth
  const signInWithGoogle = async (): Promise<{ success: boolean; error?: string }> => {
    loading.value = true
    error.value = null
    try {
      const { error: err } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/auth/confirm` },
      })
      if (err) {
        error.value = err.message
        return { success: false, error: err.message }
      }
      return { success: true }
    } catch (e: any) {
      error.value = e?.message || 'Google login failed'
      return { success: false, error: error.value! }
    } finally {
      loading.value = false
    }
  }

  // LINE (Custom OIDC)
  const signInWithLine = async (): Promise<{ success: boolean; error?: string }> => {
    loading.value = true
    error.value = null
    try {
      const { error: err } = await supabase.auth.signInWithOAuth({
        provider: 'custom:line' as any,
        options: { redirectTo: `${window.location.origin}/auth/confirm` },
      })
      if (err) {
        error.value = err.message
        return { success: false, error: err.message }
      }
      return { success: true }
    } catch (e: any) {
      error.value = e?.message || 'LINE login failed'
      return { success: false, error: error.value! }
    } finally {
      loading.value = false
    }
  }

  // Logout
  const signOut = async (): Promise<void> => {
    loading.value = true
    try {
      await supabase.auth.signOut()
    } finally {
      loading.value = false
    }
  }

  // Account type from user metadata
  const accountType = computed<AccountType>(() => {
    return (user.value?.user_metadata?.accountType as AccountType) || 'public'
  })

  // Check if user is authenticated
  const isAuthenticated = computed(() => !!user.value)

  return {
    user,
    loading,
    error,
    clearError,
    signUp,
    signIn,
    signInWithGoogle,
    signInWithLine,
    signOut,
    completeProfile,
    accountType,
    isAuthenticated,
  }
}