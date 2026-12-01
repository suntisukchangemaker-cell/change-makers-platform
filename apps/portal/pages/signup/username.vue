<template>
  <main class="min-h-screen flex items-center justify-center bg-[var(--color-canvas-light)] p-6">
    <div class="w-full max-w-md bg-white rounded-lg shadow p-8">
      <h1 class="text-2xl font-bold text-[var(--color-accent)] mb-2">Choose Username</h1>
      <p class="text-sm text-slate-600 mb-6">Pick a unique username for your profile.</p>

      <form @submit.prevent="handleComplete" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-slate-700">Username</label>
          <input v-model="username" type="text" required pattern="[a-z0-9_]{3,30}" class="mt-1 w-full px-3 py-2 border rounded" />
          <p class="text-xs text-slate-500 mt-1">3-30 chars: lowercase letters, numbers, underscore.</p>
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700">Display Name</label>
          <input v-model="displayName" type="text" class="mt-1 w-full px-3 py-2 border rounded" />
        </div>
        <button type="submit" :disabled="loading" class="w-full py-2 bg-[var(--color-accent)] text-white rounded disabled:opacity-50">
          {{ loading ? 'Saving...' : 'Complete Profile' }}
        </button>
      </form>

      <p v-if="error" class="mt-4 text-sm text-[var(--color-danger)]">{{ error }}</p>
    </div>
  </main>
</template>

<script setup lang="ts">

const { completeProfile, loading, error, clearError } = useAuth()

const username = ref('')
const displayName = ref('')

const handleComplete = async () => {
  clearError()
  const result = await completeProfile({ username: username.value, displayName: displayName.value })
  if (result.success) {
    await navigateTo('/')
  }
}
</script>