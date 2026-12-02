<template>
  <div class="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <div class="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div class="flex items-center justify-between gap-4">
        <div>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            <NuxtLink to="/projects" class="hover:underline">← กลับไปโครงการ</NuxtLink>
          </p>
          <h1 class="text-2xl font-bold mt-1">รายละเอียดโครงการ</h1>
          <p v-if="project" class="text-slate-600 dark:text-slate-300">{{ project.name }}</p>
          <p v-else class="text-slate-500 dark:text-slate-400">กำลังโหลดหรือไม่พบโครงการ</p>
        </div>
        <span v-if="project" class="text-xs px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">{{ project.status }}</span>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="font-semibold">งาน (Tasks)</h2>
        </div>
        <form class="grid gap-3 sm:grid-cols-[1fr_auto]" @submit.prevent="onCreateTask">
          <label class="grid gap-1 text-sm">
            <span>ชื่องาน</span>
            <input
              id="task-title"
              v-model="taskTitle"
              type="text"
              required
              class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              placeholder="เช่น เตรียมสื่อประชาสัมพันธ์"
            />
          </label>
          <div class="flex items-end">
            <button
              type="submit"
              :disabled="loading || !taskTitle.trim()"
              class="w-full sm:w-auto px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium"
            >
              {{ loading ? 'กำลังเพิ่ม...' : 'เพิ่มงาน' }}
            </button>
          </div>
        </form>
        <p v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
        <p v-if="!user" class="text-sm text-amber-600 dark:text-amber-400">เข้าสู่ระบบเพื่อดูและจัดการงาน</p>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-semibold">รายการงาน</div>
        <div v-if="loading && tasks.length === 0" class="p-4 text-sm text-slate-500">กำลังโหลด...</div>
        <div v-else-if="tasks.length === 0" class="p-4 text-sm text-slate-500">ยังไม่มีงาน</div>
        <ul v-else class="divide-y divide-slate-200 dark:divide-slate-800">
          <li v-for="t in tasks" :key="t.id" class="p-4 flex items-start justify-between gap-4">
            <div>
              <div class="font-medium">{{ t.title }}</div>
              <div v-if="t.description" class="text-sm text-slate-600 dark:text-slate-300">{{ t.description }}</div>
              <div class="text-xs text-slate-500 mt-1">สถานะ: {{ t.status }}</div>
            </div>
            <span class="text-xs px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">{{ t.status }}</span>
          </li>
        </ul>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="font-semibold">กระทู้ (Threads)</h2>
        </div>
        <form class="grid gap-3 sm:grid-cols-[1fr_auto]" @submit.prevent="onCreateThread">
          <label class="grid gap-1 text-sm">
            <span>หัวข้อกระทู้</span>
            <input
              id="thread-title"
              v-model="threadTitle"
              type="text"
              required
              class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              placeholder="เช่น อัปเดตความคืบหน้า"
            />
          </label>
          <div class="flex items-end">
            <button
              type="submit"
              :disabled="loading || !threadTitle.trim()"
              class="w-full sm:w-auto px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium"
            >
              {{ loading ? 'กำลังสร้าง...' : 'สร้างกระทู้' }}
            </button>
          </div>
        </form>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-semibold">รายการกระทู้</div>
        <div v-if="threads.length === 0" class="p-4 text-sm text-slate-500">ยังไม่มีกระทู้</div>
        <ul v-else class="divide-y divide-slate-200 dark:divide-slate-800">
          <li v-for="th in threads" :key="th.id" class="p-4">
            <div class="font-medium">{{ th.title }}</div>
            <div v-if="th.content" class="text-sm text-slate-600 dark:text-slate-300">{{ th.content }}</div>
            <div class="text-xs text-slate-500 mt-1">{{ new Date(th.created_at).toLocaleString('th-TH') }}</div>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
useDarkMode()

const route = useRoute()
const projectId = computed(() => String(route.params.id || ''))
const user = useSupabaseUser()
const { loading, error, clearError, fetchProject, fetchTasks, createTask, fetchThreads, createThread } = useProjects()

const project = ref<Awaited<ReturnType<typeof fetchProject>>>(null)
const tasks = ref<Awaited<ReturnType<typeof fetchTasks>>>([])
const threads = ref<Awaited<ReturnType<typeof fetchThreads>>>([])
const taskTitle = ref('')
const threadTitle = ref('')

async function load() {
  if (!projectId.value) return
  if (!user.value) { project.value = null; tasks.value = []; threads.value = []; return }
  project.value = await fetchProject(projectId.value)
  tasks.value = await fetchTasks(projectId.value)
  threads.value = await fetchThreads(projectId.value)
}

async function onCreateTask() {
  clearError()
  if (!projectId.value) return
  const created = await createTask({ project_id: projectId.value, title: taskTitle.value.trim() })
  if (created) {
    taskTitle.value = ''
    tasks.value = await fetchTasks(projectId.value)
  }
}

async function onCreateThread() {
  clearError()
  if (!projectId.value) return
  const created = await createThread({ project_id: projectId.value, title: threadTitle.value.trim() })
  if (created) {
    threadTitle.value = ''
    threads.value = await fetchThreads(projectId.value)
  }
}

watch([user, projectId], () => { load() }, { immediate: true })
</script>
