<template>
  <div class="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <div class="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div class="flex items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold">ลงทะเบียน (Registrations)</h1>
          <p class="text-sm text-slate-600 dark:text-slate-300">ตรวจสอบสลิปและอนุมัติกรณีชำระเงินพิเศษ</p>
        </div>
        <NuxtLink to="/" class="text-sm text-blue-600 dark:text-blue-400 hover:underline">กลับหน้าหลัก</NuxtLink>
      </div>

      <div class="flex gap-2 flex-wrap">
        <button type="button" class="px-3 py-1.5 text-sm rounded-full" :class="filter === 'pending_staff_approval' ? 'bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-800'" @click="setFilter('pending_staff_approval')">รออนุมัติ</button>
        <button type="button" class="px-3 py-1.5 text-sm rounded-full" :class="filter === 'verified_manual' ? 'bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-800'" @click="setFilter('verified_manual')">อนุมัติแล้ว</button>
        <button type="button" class="px-3 py-1.5 text-sm rounded-full" :class="filter === 'rejected' ? 'bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-800'" @click="setFilter('rejected')">ปฏิเสธ</button>
        <button type="button" class="px-3 py-1.5 text-sm rounded-full" :class="filter === '' ? 'bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-800'" @click="setFilter('')">ทั้งหมด</button>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-semibold">รายการลงทะเบียน</div>
        <div v-if="loading && items.length === 0" class="p-4 text-sm text-slate-500">กำลังโหลด...</div>
        <div v-else-if="items.length === 0" class="p-4 text-sm text-slate-500">ไม่มีรายการ</div>
        <ul v-else class="divide-y divide-slate-200 dark:divide-slate-800">
          <li v-for="r in items" :key="r.id" class="p-4 flex items-start justify-between gap-4">
            <div class="min-w-0">
              <div class="font-medium text-sm break-all">Registration: {{ r.id.slice(0, 8) }}</div>
              <div class="text-xs text-slate-500 mt-1">campaign: {{ r.campaign_id.slice(0, 8) }} · user: {{ r.user_id.slice(0, 8) }}</div>
              <div class="text-xs text-slate-500 mt-1">ช่องทาง: {{ r.payment_channel || '-' }} · สถานะ: {{ r.payment_status }}</div>
              <div v-if="r.slip_storage_path" class="text-xs text-slate-500 mt-1">สลิป: {{ r.slip_storage_path }}</div>
            </div>
            <div class="flex gap-2 shrink-0" v-if="r.payment_status === 'pending_staff_approval'">
              <button type="button" class="px-3 py-1.5 text-sm rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white" @click="onApprove(r.id)">อนุมัติ</button>
              <button type="button" class="px-3 py-1.5 text-sm rounded-lg bg-rose-600 hover:bg-rose-700 text-white" @click="onReject(r.id)">ปฏิเสธ</button>
            </div>
          </li>
        </ul>
      </div>

      <p v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
      <p v-if="!user" class="text-sm text-amber-600 dark:text-amber-400">เข้าสู่ระบบเพื่อดูและอนุมัติรายการ</p>
    </div>
  </div>
</template>

<script setup lang="ts">
useDarkMode()

const user = useSupabaseUser()
const { loading, error, clearError, fetchRegistrations, approveException, rejectException } = useRegistrations()

const items = ref<Awaited<ReturnType<typeof fetchRegistrations>>>([])
const filter = ref<'pending_staff_approval' | 'verified_manual' | 'rejected' | ''>('pending_staff_approval')

async function load() {
  if (!user.value) { items.value = []; return }
  items.value = await fetchRegistrations(filter.value || undefined)
}

function setFilter(f: typeof filter.value) {
  filter.value = f
  load()
}

async function onApprove(id: string) {
  clearError()
  if (await approveException(id)) await load()
}

async function onReject(id: string) {
  clearError()
  if (await rejectException(id)) await load()
}

watch(user, () => { load() }, { immediate: true })
</script>
