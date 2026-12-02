<template>
  <div class="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <div class="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div class="flex items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold">โครงการ (Projects)</h1>
          <p class="text-sm text-slate-600 dark:text-slate-300">จัดการโครงการ ทีมงาน และงานภายใน (Phase 3)</p>
        </div>
        <NuxtLink to="/" class="text-sm text-blue-600 dark:text-blue-400 hover:underline">กลับหน้าหลัก</NuxtLink>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <h2 class="font-semibold">สร้างโครงการใหม่</h2>
        <form class="grid gap-3 sm:grid-cols-[1fr_1fr_auto]" @submit.prevent="onCreate">
          <label class="grid gap-1 text-sm">
            <span>ชื่อโครงการ</span>
            <input
              id="project-name"
              v-model="name"
              type="text"
              required
              class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              placeholder="เช่น แคมเปญรณรงค์สิ่งแวดล้อม"
            />
          </label>
          <label class="grid gap-1 text-sm">
            <span>คำอธิบาย (ไม่บังคับ)</span>
            <input
              id="project-description"
              v-model="description"
              type="text"
              class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              placeholder="รายละเอียดสั้น ๆ"
            />
          </label>
          <div class="flex items-end">
            <button
              type="submit"
              :disabled="loading || !name.trim()"
              class="w-full sm:w-auto px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium"
            >
              {{ loading ? 'กำลังสร้าง...' : 'สร้างโครงการ' }}
            </button>
          </div>
        </form>
        <p v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
        <p v-if="!user" class="text-sm text-amber-600 dark:text-amber-400">เข้าสู่ระบบเพื่อสร้างและจัดการโครงการ</p>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-semibold">รายการโครงการ</div>
        <div v-if="loading && projects.length === 0" class="p-4 text-sm text-slate-500">กำลังโหลด...</div>
        <div v-else-if="projects.length === 0" class="p-4 text-sm text-slate-500">ยังไม่มีโครงการ</div>
        <ul v-else class="divide-y divide-slate-200 dark:divide-slate-800">
          <li v-for="p in projects" :key="p.id" class="p-4 flex items-start justify-between gap-4">
            <div>
              <NuxtLink :to="`/projects/${p.id}`" class="font-medium hover:underline text-blue-700 dark:text-blue-400">{{ p.name }}</NuxtLink>
              <div v-if="p.description" class="text-sm text-slate-600 dark:text-slate-300">{{ p.description }}</div>
              <div class="text-xs text-slate-500 mt-1">สถานะ: {{ p.status }} · {{ new Date(p.created_at).toLocaleString('th-TH') }}</div>
            </div>
            <span class="text-xs px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">{{ p.status }}</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
useDarkMode()

const user = useSupabaseUser()
const { loading, error, fetchProjects, createProject, clearError } = useProjects()

const projects = ref<Awaited<ReturnType<typeof fetchProjects>>>([])
const name = ref('')
const description = ref('')

async function load() {
  if (!user.value) { projects.value = []; return }
  projects.value = await fetchProjects()
}

async function onCreate() {
  clearError()
  const created = await createProject({ name: name.value.trim(), description: description.value.trim() || undefined })
  if (created) {
    name.value = ''
    description.value = ''
    await load()
  }
}

watch(user, () => { load() }, { immediate: true })
</script>
