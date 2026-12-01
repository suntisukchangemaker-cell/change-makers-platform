<template>
  <main class="min-h-screen flex items-center justify-center bg-[var(--color-canvas-light)] p-6">
    <div class="w-full max-w-md bg-white rounded-lg shadow p-8">
      <h1 class="text-2xl font-bold text-[var(--color-accent)] mb-6">Login</h1>

      <form @submit.prevent="handleLogin" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-slate-700">Email</label>
          <input v-model="email" type="email" required class="mt-1 w-full px-3 py-2 border rounded" />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700">Password</label>
          <input v-model="password" type="password" required class="mt-1 w-full px-3 py-2 border rounded" />
        </div>
        <button type="submit" :disabled="loading" class="w-full py-2 bg-[var(--color-accent)] text-white rounded disabled:opacity-50">
          {{ loading ? 'Logging in...' : 'Login' }}
        </button>
      </form>

      <div class="mt-4 space-y-2">
        <button @click="handleGoogle" class="w-full py-2 border rounded hover:bg-slate-50">Login with Google</button>
        <button @click="handleLine" class="w-full py-2 border rounded hover:bg-slate-50">Login with LINE</button>
      </div>

      <p v-if="error" class="mt-4 text-sm text-[var(--color-danger)]">{{ error }}</p>
      <p class="mt-4 text-sm text-slate-600">
        No account? <NuxtLink to="/signup" class="text-[var(--color-accent)]">Sign up</NuxtLink>
      </p>
    </div>
  </main>
</template>

<script setup lang="ts">
const { signIn, signInWithGoogle, signInWithLine, loading, error, clearError } = useAuth()

const email = ref('')
const password = ref('')

const handleLogin = async () => {
  clearError()
  const result = await signIn(email.value, password.value)
  if (result.success) {
    await navigateTo('/')
  }
}

const handleGoogle = async () => {
  clearError()
  await signInWithGoogle()
}

const handleLine = async () => {
  clearError()
  await signInWithLine()
}
</script>