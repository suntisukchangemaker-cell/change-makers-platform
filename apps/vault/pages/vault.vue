<template>
  <div class="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <div class="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div class="flex items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold">คลังรหัสผ่าน (Vault)</h1>
          <p class="text-sm text-slate-600 dark:text-slate-300">จัดการโฟลเดอร์ รายการ และสิทธิ์การเข้าถึง</p>
        </div>
        <NuxtLink to="/" class="text-sm text-blue-600 dark:text-blue-400 hover:underline">กลับหน้าหลัก</NuxtLink>
      </div>

      <div class="grid gap-6 lg:grid-cols-2">
        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
          <h2 class="font-semibold">โฟลเดอร์</h2>
          <form class="flex gap-2" @submit.prevent="onCreateFolder">
            <label class="sr-only" for="folder-name">ชื่อโฟลเดอร์ (Folder name)</label>
            <input id="folder-name" v-model="folderName" type="text" required placeholder="ชื่อโฟลเดอร์ (Folder name)"
              class="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <button type="submit" :disabled="loading || !folderName.trim()"
              class="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium">
              สร้างโฟลเดอร์
            </button>
          </form>

          <div v-if="loading && folders.length === 0" class="text-sm text-slate-500">กำลังโหลด...</div>
          <div v-else-if="folders.length === 0" class="text-sm text-slate-500">ยังไม่มีโฟลเดอร์</div>
          <ul v-else class="divide-y divide-slate-200 dark:divide-slate-800">
            <li v-for="f in folders" :key="f.id">
              <button type="button" class="w-full text-left px-2 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg"
                :class="selectedFolderId === f.id ? 'bg-blue-50 dark:bg-blue-950/30' : ''"
                @click="selectFolder(f.id)">
                <div class="font-medium">{{ f.name }}</div>
                <div class="text-xs text-slate-500">{{ f.id.slice(0, 8) }}</div>
              </button>
            </li>
          </ul>
        </div>

        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
          <h2 class="font-semibold">รายการในโฟลเดอร์</h2>
          <div v-if="!selectedFolderId" class="text-sm text-slate-500">เลือกโฟลเดอร์เพื่อดูรายการ</div>
          <template v-else>
            <form class="flex gap-2" @submit.prevent="onCreateItem">
              <label class="sr-only" for="item-title">ชื่อรายการ</label>
              <input id="item-title" v-model="itemTitle" type="text" required placeholder="ชื่อรายการ (Item title)"
                class="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <button type="submit" :disabled="loading || !itemTitle.trim()"
                class="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium">
                เพิ่มรายการ
              </button>
            </form>

            <div v-if="items.length === 0" class="text-sm text-slate-500">ยังไม่มีรายการ</div>
            <ul v-else class="divide-y divide-slate-200 dark:divide-slate-800">
              <li v-for="it in items" :key="it.id" class="py-3">
                <div class="font-medium">{{ it.title }}</div>
                <div class="text-xs text-slate-500">payload: {{ it.encrypted_payload ? 'encrypted' : '-' }} · totp: {{ it.totp_encrypted ? 'set' : '-' }}</div>
              </li>
            </ul>
          </template>
        </div>
      </div>

      <p v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
      <p v-if="!user" class="text-sm text-amber-600 dark:text-amber-400">เข้าสู่ระบบเพื่อจัดการ vault</p>
    </div>
  </div>
</template>

<script setup lang="ts">
useDarkMode()

const user = useSupabaseUser()
const { loading, error, clearError, fetchFolders, createFolder, fetchItems, createItem } = useVault()

const folders = ref<Awaited<ReturnType<typeof fetchFolders>>>([])
const items = ref<Awaited<ReturnType<typeof fetchItems>>>([])
const folderName = ref('')
const itemTitle = ref('')
const selectedFolderId = ref<string | null>(null)

async function loadFolders() {
  if (!user.value) { folders.value = []; return }
  folders.value = await fetchFolders()
}

async function selectFolder(id: string) {
  selectedFolderId.value = id
  items.value = await fetchItems(id)
}

async function onCreateFolder() {
  clearError()
  const created = await createFolder(folderName.value.trim())
  if (created) {
    folderName.value = ''
    await loadFolders()
    await selectFolder(created.id)
  }
}

async function onCreateItem() {
  if (!selectedFolderId.value) return
  clearError()
  const created = await createItem(selectedFolderId.value, itemTitle.value.trim())
  if (created) {
    itemTitle.value = ''
    items.value = await fetchItems(selectedFolderId.value)
  }
}

watch(user, () => { loadFolders() }, { immediate: true })
</script>
