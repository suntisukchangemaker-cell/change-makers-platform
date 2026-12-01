<template>
  <main class="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
    <div class="w-full max-w-md bg-white dark:bg-slate-900 rounded-lg shadow p-8">
      <h1 class="text-2xl font-bold text-slate-900 dark:text-white mb-6">Login</h1>

      <form @submit.prevent="handleLogin" class="space-y-4">
        <div>
          <label for="email" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Email</label>
          <input
            id="email"
            name="email"
            v-model="email"
            type="email"
            autocomplete="username"
            autocorrect="off"
            autocapitalize="none"
            spellcheck="false"
            required
            enterkeyhint="next"
            class="mt-1 w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800"
          />
        </div>
        <div>
          <label for="password" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Password</label>
          <div class="relative mt-1">
            <input
              id="password"
              name="password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              required
              enterkeyhint="done"
              class="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800 pr-12"
            />
            <button
              type="button"
              class="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
              :aria-pressed="showPassword"
              :aria-label="showPassword ? 'Hide password' : 'Show password'"
              @click="showPassword = !showPassword"
            >
              {{ showPassword ? 'Hide' : 'Show' }}
            </button>
          </div>
        </div>
        <button type="submit" :disabled="loading" class="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded disabled:opacity-50 transition-colors">
          {{ loading ? 'Logging in...' : 'Login' }}
        </button>
      </form>

      <div class="mt-4 space-y-2">
        <button type="button" @click="handleGoogle" class="w-full py-2 border border-slate-300 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">Login with Google</button>
        <button type="button" @click="handleLine" class="w-full py-2 border border-slate-300 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">Login with LINE</button>
      </div>

      <p v-if="error" class="mt-4 text-sm text-red-600 dark:text-red-400" role="alert">{{ error }}</p>
      <p class="mt-4 text-sm text-slate-600 dark:text-slate-300">
        No account? <NuxtLink to="/signup" class="text-blue-600 dark:text-blue-400">Sign up</NuxtLink>
      </p>
    </div>
  </main>
</template>

<script setup lang="ts">
const { signIn, signInWithGoogle, signInWithLine, loading, error, clearError } = useAuth()

const email = ref('')
const password = ref('')
const showPassword = ref(false)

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