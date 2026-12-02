<template>
  <main class="min-h-screen flex items-center justify-center bg-[var(--color-canvas-light)] p-6">
    <div class="text-center">
      <p class="text-slate-600">Confirming authentication...</p>
    </div>
  </main>
</template>

<script setup lang="ts">
const route = useRoute()
const supabase = useSupabaseClient()

onMounted(async () => {
  const code = route.query.code as string
  const tokenHash = route.query.token_hash as string
  const type = route.query.type as string
  const next = (route.query.next as string) || '/'

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) {
      console.error('Auth confirm error:', error.message)
      await navigateTo('/login')
      return
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as 'email' | 'signup' | 'invite' | 'magiclink' | 'recovery' | 'email_change' })
    if (error) {
      console.error('OTP verify error:', error.message)
      await navigateTo('/login')
      return
    }
  }

  await navigateTo(next)
})
</script>