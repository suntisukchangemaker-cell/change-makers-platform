<template>
  <header class="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-50">
    <div class="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
      <button type="button" class="text-lg font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
        CivicHub
      </button>

      <nav class="flex items-center gap-2">
        <button
          type="button"
          @click="dark.toggle()"
          class="px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          :aria-label="dark.isDark ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'"
        >
          {{ dark.isDark ? '🌙' : '☀️' }} สลับโหมดสี
        </button>

        <template v-if="!isAuthenticated">
          <div class="relative" ref="signInRef">
            <button type="button" @click="toggleSignIn" class="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              เข้าสู่ระบบ
            </button>
            <div v-if="showSignIn" class="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg z-50 py-1">
              <NuxtLink to="/login" class="block px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700" @click="closeAll">Email / Password</NuxtLink>
              <button type="button" @click="handleGoogle('signin')" class="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700">Google</button>
              <button type="button" @click="handleLine('signin')" class="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700">LINE</button>
            </div>
          </div>
        </template>

        <template v-else>
          <span class="text-sm text-slate-600 dark:text-slate-300">{{ user?.email }}</span>
          <button type="button" @click="handleSignOut" class="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            ออกจากระบบ
          </button>
        </template>
      </nav>
    </div>
  </header>
</template>

<script setup lang="ts">
const { signInWithGoogle, signInWithLine, signOut, isAuthenticated, user } = useAuth()
const dark = useDarkMode()

const showSignIn = ref(false)
const signInRef = ref<HTMLElement | null>(null)

const toggleSignIn = () => { showSignIn.value = !showSignIn.value }
const closeAll = () => { showSignIn.value = false }

const handleGoogle = async (_mode: 'signin' | 'signup') => {
  closeAll()
  await signInWithGoogle()
}

const handleLine = async (_mode: 'signin' | 'signup') => {
  closeAll()
  await signInWithLine()
}

const handleSignOut = async () => {
  await signOut()
  await navigateTo('/')
}

onMounted(() => {
  document.addEventListener('click', (e) => {
    if (signInRef.value && !signInRef.value.contains(e.target as Node)) showSignIn.value = false
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') showSignIn.value = false
  })
})
</script>