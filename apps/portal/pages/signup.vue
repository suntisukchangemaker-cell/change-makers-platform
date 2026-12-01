<template>
  <main class="min-h-screen flex items-center justify-center bg-[var(--color-canvas-light)] p-6">
    <div class="w-full max-w-md bg-white rounded-lg shadow p-8">
      <h1 class="text-2xl font-bold text-[var(--color-accent)] mb-6">Sign Up</h1>

      <form @submit.prevent="handleSignup" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-slate-700">Display Name</label>
          <input v-model="displayName" type="text" class="mt-1 w-full px-3 py-2 border rounded" />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700">Email</label>
          <input v-model="email" type="email" required class="mt-1 w-full px-3 py-2 border rounded" />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700">Password</label>
          <input v-model="password" type="password" required minlength="8" class="mt-1 w-full px-3 py-2 border rounded" />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700">Account Type</label>
          <select v-model="accountType" class="mt-1 w-full px-3 py-2 border rounded">
            <option value="public">Public Member</option>
            <option value="member">Staff & Activist</option>
          </select>
        </div>
        <button type="submit" :disabled="loading" class="w-full py-2 bg-[var(--color-accent)] text-white rounded disabled:opacity-50">
          {{ loading ? 'Signing up...' : 'Sign Up' }}
        </button>
      </form>

      <p v-if="error" class="mt-4 text-sm text-[var(--color-danger)]">{{ error }}</p>
      <p v-if="success" class="mt-4 text-sm text-[var(--color-verified)]">Check your email for verification link.</p>
      <p class="mt-4 text-sm text-slate-600">
        Already have account? <NuxtLink to="/login" class="text-[var(--color-accent)]">Login</NuxtLink>
      </p>
    </div>
  </main>
</template>

<script setup lang="ts">
const { signUp, loading, error, clearError } = useAuth()

const displayName = ref('')
const email = ref('')
const password = ref('')
const accountType = ref<'public' | 'member'>('public')
const success = ref(false)

const handleSignup = async () => {
  clearError()
  success.value = false
  const result = await signUp({
    email: email.value,
    password: password.value,
    accountType: accountType.value,
    displayName: displayName.value,
  })
  if (result.success) {
    success.value = true
  }
}
</script>