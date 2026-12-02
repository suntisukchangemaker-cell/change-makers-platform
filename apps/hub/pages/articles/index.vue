<template>
  <div class="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <div class="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div class="flex items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold">บทความ (Articles)</h1>
          <p class="text-sm text-slate-600 dark:text-slate-300">ข่าวสารและสรุปโครงการ (Phase 6)</p>
        </div>
        <NuxtLink to="/" class="text-sm text-blue-600 dark:text-blue-400 hover:underline">กลับหน้าหลัก</NuxtLink>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <h2 class="font-semibold">สร้างบทความใหม่</h2>
        <form class="grid gap-3 sm:grid-cols-2" @submit.prevent="onCreate">
          <label class="grid gap-1 text-sm">
            <span>หัวข้อ (Title)</span>
            <input id="article-title" v-model="title" type="text" required
              class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </label>
          <label class="grid gap-1 text-sm">
            <span>ประเภท (Type)</span>
            <select id="article-type" v-model="articleType"
              class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
              <option value="news">ข่าวสาร (news)</option>
              <option value="project_recap">สรุปโครงการ (project_recap)</option>
            </select>
          </label>
          <label class="grid gap-1 text-sm sm:col-span-2">
            <span>เนื้อหา</span>
            <textarea id="article-content" v-model="content" rows="3"
              class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"></textarea>
          </label>
          <div class="sm:col-span-2">
            <button type="submit" :disabled="loading || !title.trim()"
              class="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium">
              {{ loading ? 'กำลังสร้าง...' : 'สร้างบทความ' }}
            </button>
          </div>
        </form>
        <p v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
        <p v-if="!user" class="text-sm text-amber-600 dark:text-amber-400">เข้าสู่ระบบเพื่อสร้างบทความ</p>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-semibold">รายการบทความ</div>
        <div v-if="loading && articles.length === 0" class="p-4 text-sm text-slate-500">กำลังโหลด...</div>
        <div v-else-if="articles.length === 0" class="p-4 text-sm text-slate-500">ยังไม่มีบทความ</div>
        <ul v-else class="divide-y divide-slate-200 dark:divide-slate-800">
          <li v-for="a in articles" :key="a.id" class="p-4">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">{{ a.article_type }}</span>
              <span class="text-xs text-slate-500">{{ a.status }}</span>
            </div>
            <div class="font-medium mt-1">{{ a.title }}</div>
            <div v-if="a.content" class="text-sm text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">{{ a.content }}</div>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
useDarkMode()

const user = useSupabaseUser()
const { loading, error, clearError, fetchArticles, createArticle } = useArticles()

const articles = ref<Awaited<ReturnType<typeof fetchArticles>>>([])
const title = ref('')
const content = ref('')
const articleType = ref<'news' | 'project_recap'>('news')

async function load() {
  if (!user.value) { articles.value = []; return }
  articles.value = await fetchArticles()
}

async function onCreate() {
  clearError()
  const created = await createArticle({ title: title.value.trim(), content: content.value.trim() || undefined, article_type: articleType.value })
  if (created) {
    title.value = ''
    content.value = ''
    await load()
  }
}

watch(user, () => { load() }, { immediate: true })
</script>
