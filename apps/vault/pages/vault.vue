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

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <h2 class="font-semibold">สิทธิ์การเข้าถึง (Permissions)</h2>
        <p v-if="!selectedFolderId" class="text-sm text-slate-500">เลือกโฟลเดอร์เพื่อจัดการสิทธิ์</p>
        <form class="flex flex-wrap gap-2" @submit.prevent="onAddPermission">
          <label class="sr-only" for="perm-user">User ID</label>
          <input id="perm-user" v-model="permUserId" type="text" required placeholder="User ID"
            class="flex-1 min-w-[180px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <label class="sr-only" for="perm-role">Role</label>
          <select id="perm-role" v-model="permRole" class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
            <option value="read">Read</option>
            <option value="update">Update</option>
            <option value="owner">Owner</option>
          </select>
          <button type="submit" :disabled="loading || !permUserId.trim() || !selectedFolderId" class="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium">เพิ่มสิทธิ์ (Share)</button>
        </form>
        <template v-if="selectedFolderId">
          <div v-if="folderPermissions.length === 0" class="text-sm text-slate-500">ยังไม่มีสิทธิ์เพิ่มเติม</div>
          <ul v-else class="divide-y divide-slate-200 dark:divide-slate-800">
            <li v-for="p in folderPermissions" :key="p.id" class="py-2 text-sm flex justify-between gap-2">
              <span class="font-mono text-xs break-all">{{ p.user_id || p.group_id }}</span>
              <span class="shrink-0 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">{{ p.role }}</span>
            </li>
          </ul>
        </template>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <div class="flex items-center justify-between gap-3">
          <h2 class="font-semibold">นำเข้า / ส่งออก KeePass</h2>
          <button type="button" class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium" @click="onExportXml">ส่งออก KeePass XML (Export XML)</button>
        </div>
        <p class="text-sm text-slate-600 dark:text-slate-300">รองรับไฟล์ KeePass .xml (preview mapping) และ .kdbx (เร็วๆ นี้)</p>
        <input type="file" accept=".xml,.kdbx" class="block text-sm" @change="onKeePassFile" />
        <div v-if="importPreview" class="space-y-2">
          <div class="text-sm font-medium">Preview mapping ({{ importPreview.groups.length }} กลุ่ม)</div>
          <ul class="text-sm divide-y divide-slate-200 dark:divide-slate-800">
            <li v-for="g in importPreview.groups" :key="g.name" class="py-2 flex justify-between">
              <span>{{ g.name }}</span>
              <span class="text-slate-500">{{ g.entries.length }} รายการ</span>
            </li>
          </ul>
          <button type="button" :disabled="loading" class="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium" @click="onCommitImport">นำเข้าเข้าคลัง (Commit import)</button>
          <p v-if="importSuccess" class="text-sm text-emerald-600 dark:text-emerald-400">{{ importSuccess }}</p>
        </div>
        <p v-if="importError" class="text-sm text-red-600 dark:text-red-400">{{ importError }}</p>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <h2 class="font-semibold">ตัวสร้างรหัสผ่าน (Password Generator)</h2>
        <div class="flex flex-wrap gap-3 text-sm">
          <label class="inline-flex items-center gap-2"><input v-model="pwOpts.upper" type="checkbox" /> A-Z</label>
          <label class="inline-flex items-center gap-2"><input v-model="pwOpts.lower" type="checkbox" /> a-z</label>
          <label class="inline-flex items-center gap-2"><input v-model="pwOpts.digits" type="checkbox" /> 0-9</label>
          <label class="inline-flex items-center gap-2"><input v-model="pwOpts.symbols" type="checkbox" /> !@#</label>
          <label class="inline-flex items-center gap-2">ความยาว <input v-model.number="pwOpts.length" type="number" min="8" max="64" class="w-20 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" /></label>
        </div>
        <div class="flex gap-2">
          <input :value="generatedPassword" readonly class="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-sm" placeholder="กดสร้างรหัสผ่าน" />
          <button type="button" class="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium" @click="onGeneratePassword">สร้างรหัสผ่าน</button>
          <button type="button" class="px-4 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 font-medium" @click="onCopyPassword">คัดลอก</button>
        </div>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <h2 class="font-semibold">TOTP (รหัสผ่านครั้งเดียว)</h2>
        <label class="grid gap-1 text-sm">
          <span>Secret (รหัสลับ Base32)</span>
          <input id="totp-secret" v-model="totpSecret" type="text" placeholder="JBSWY3DPEHPK3PXP"
            class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
        </label>
        <div class="flex items-center gap-4">
          <div class="text-2xl font-mono font-bold tracking-widest">{{ totpCode || '------' }}</div>
          <div class="text-sm text-slate-500" v-if="totpCode">{{ totpSecondsLeft }}s</div>
        </div>
      </div>

      <p v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
      <p v-if="!user" class="text-sm text-amber-600 dark:text-amber-400">เข้าสู่ระบบเพื่อจัดการ vault</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { generatePassword } from '../../../packages/shared/utils/password-generator'
import { generateTotp, totpRemainingSeconds } from '../../../packages/shared/utils/totp'
import { parseKeePassXml, exportKeePassXml, type KeePassPreview } from '../../../packages/shared/utils/keepass-xml'

useDarkMode()

const user = useSupabaseUser()
const { loading, error, clearError, fetchFolders, createFolder, fetchItems, createItem, fetchFolderPermissions, addFolderPermission } = useVault()

const folders = ref<Awaited<ReturnType<typeof fetchFolders>>>([])
const items = ref<Awaited<ReturnType<typeof fetchItems>>>([])
const folderName = ref('')
const itemTitle = ref('')
const selectedFolderId = ref<string | null>(null)
const folderPermissions = ref<Awaited<ReturnType<typeof fetchFolderPermissions>>>([])
const permUserId = ref('')
const permRole = ref<'read' | 'update' | 'owner'>('read')

async function loadFolders() {
  if (!user.value) { folders.value = []; return }
  folders.value = await fetchFolders()
}

async function selectFolder(id: string) {
  selectedFolderId.value = id
  items.value = await fetchItems(id)
  folderPermissions.value = await fetchFolderPermissions(id)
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

async function onAddPermission() {
  if (!selectedFolderId.value) return
  clearError()
  const ok = await addFolderPermission(selectedFolderId.value, permUserId.value.trim(), permRole.value)
  if (ok) {
    permUserId.value = ''
    folderPermissions.value = await fetchFolderPermissions(selectedFolderId.value)
  }
}

const importPreview = ref<KeePassPreview | null>(null)
const importError = ref<string | null>(null)
const importSuccess = ref<string | null>(null)

async function onKeePassFile(e: Event) {
  importPreview.value = null
  importError.value = null
  importSuccess.value = null
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (file.name.toLowerCase().endsWith('.kdbx')) {
    importError.value = 'ไฟล์ .kdbx ยังไม่รองรับใน preview นี้ (ใช้ .xml ก่อน)'
    return
  }
  try {
    const text = await file.text()
    importPreview.value = parseKeePassXml(text)
  } catch (err: any) {
    importError.value = err?.message || 'ไม่สามารถอ่านไฟล์ได้'
  }
}

async function onCommitImport() {
  if (!importPreview.value) return
  importError.value = null
  importSuccess.value = null
  if (!user.value) { importError.value = 'กรุณาเข้าสู่ระบบก่อนนำเข้า'; return }
  let foldersCreated = 0
  let itemsCreated = 0
  for (const g of importPreview.value.groups) {
    const folder = await createFolder(g.name)
    if (!folder) continue
    foldersCreated++
    for (const entry of g.entries) {
      const payload = JSON.stringify({ username: entry.username, password: entry.password, url: entry.url })
      const item = await createItem(folder.id, entry.title || 'Untitled', payload)
      if (item) itemsCreated++
    }
  }
  importSuccess.value = `นำเข้าสำเร็จ: ${foldersCreated} โฟลเดอร์, ${itemsCreated} รายการ`
  await loadFolders()
}

async function onExportXml() {
  const groups = [] as { name: string; entries: { title: string; username: string; password: string; url: string }[]; groups: any[] }[]
  for (const folder of folders.value) {
    const folderItems = await fetchItems(folder.id)
    const entries = folderItems.map((it) => {
      let payload: any = {}
      try { payload = it.encrypted_payload ? JSON.parse(it.encrypted_payload) : {} } catch { payload = {} }
      return {
        title: it.title || '',
        username: String(payload.username || ''),
        password: String(payload.password || ''),
        url: String(payload.url || ''),
      }
    })
    groups.push({ name: folder.name, entries, groups: [] })
  }
  const xml = exportKeePassXml(groups)
  const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'change-makers-vault.xml'
  a.click()
  URL.revokeObjectURL(a.href)
}

const generatedPassword = ref('')
const pwOpts = reactive({ length: 20, upper: true, lower: true, digits: true, symbols: true })

function onGeneratePassword() {
  generatedPassword.value = generatePassword({ ...pwOpts })
}

async function onCopyPassword() {
  if (!generatedPassword.value) return
  try { await navigator.clipboard.writeText(generatedPassword.value) } catch { /* ignore */ }
}

const totpSecret = ref('')
const totpCode = ref('')
const totpSecondsLeft = ref(30)
let totpTimer: ReturnType<typeof setInterval> | null = null

async function refreshTotp() {
  const sec = totpSecret.value.trim()
  if (!sec) { totpCode.value = ''; totpSecondsLeft.value = 30; return }
  try {
    totpCode.value = await generateTotp(sec)
    totpSecondsLeft.value = totpRemainingSeconds()
  } catch {
    totpCode.value = 'INVALID'
    totpSecondsLeft.value = totpRemainingSeconds()
  }
}

watch(totpSecret, () => { refreshTotp() })
onMounted(() => {
  refreshTotp()
  totpTimer = setInterval(refreshTotp, 1000)
})
onUnmounted(() => { if (totpTimer) clearInterval(totpTimer) })

watch(user, () => { loadFolders() }, { immediate: true })
</script>
