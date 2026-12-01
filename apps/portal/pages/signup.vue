<template>
  <main class="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
    <div class="w-full max-w-md bg-white dark:bg-slate-900 rounded-lg shadow p-8">
      <h1 class="text-2xl font-bold text-slate-900 dark:text-white mb-6">Sign Up</h1>

      <form @submit.prevent="handleSignup" class="space-y-4">
        <div>
          <label for="displayName" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Display Name</label>
          <input id="displayName" name="displayName" v-model="displayName" type="text" autocomplete="name" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="next" class="mt-1 w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800" />
        </div>
        <div>
          <label for="email" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Email</label>
          <input id="email" name="email" v-model="email" type="email" autocomplete="username" autocorrect="off" autocapitalize="none" spellcheck="false" required enterkeyhint="next" class="mt-1 w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800" />
        </div>
        <div>
          <label for="password" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Password</label>
          <div class="relative mt-1">
            <input id="password" name="password" v-model="password" :type="showPassword ? 'text' : 'password'" autocomplete="new-password" required minlength="8" enterkeyhint="done" class="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800 pr-12" aria-describedby="password-constraints" />
            <button type="button" class="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300" :aria-pressed="showPassword" :aria-label="showPassword ? 'Hide password' : 'Show password'" @click="showPassword = !showPassword">
              {{ showPassword ? 'Hide' : 'Show' }}
            </button>
          </div>
          <p id="password-constraints" class="text-xs text-slate-500 mt-1">Eight or more characters.</p>
        </div>
        <div>
          <label for="accountType" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Account Type</label>
          <select id="accountType" name="accountType" v-model="accountType" enterkeyhint="next" class="mt-1 w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800">
            <option value="public">Public Member</option>
            <option value="member">Staff & Activist</option>
          </select>
        </div>
        <button type="submit" :disabled="loading" class="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded disabled:opacity-50 transition-colors">
          {{ loading ? 'Signing up...' : 'Sign Up' }}
        </button>
      </form>

      <p v-if="error" class="mt-4 text-sm text-red-600 dark:text-red-400" role="alert">{{ error }}</p>
      <p v-if="success" class="mt-4 text-sm text-teal-600 dark:text-teal-400">Check your email for verification link.</p>
      <p class="mt-4 text-sm text-slate-600 dark:text-slate-300">
        Already have account? <NuxtLink to="/login" class="text-blue-600 dark:text-blue-400">Login</NuxtLink>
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
const showPassword = ref(false)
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