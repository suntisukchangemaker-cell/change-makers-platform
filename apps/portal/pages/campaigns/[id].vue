<template>
  <div class="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <div class="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div>
        <NuxtLink to="/" class="text-sm text-blue-600 dark:text-blue-400 hover:underline">← กลับหน้าหลัก</NuxtLink>
        <h1 class="text-2xl font-bold mt-2">รายละเอียดแคมเปญ</h1>
        <p class="text-sm text-slate-600 dark:text-slate-300">รหัส: {{ campaignId }}</p>
      </div>

      <div v-if="expiresAt" class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <h2 class="font-semibold">ชำระเงินผ่าน QR Code</h2>
        <p class="text-sm text-slate-600 dark:text-slate-300">สแกน QR และชำระเงินภายในเวลาที่กำหนด ระบบจะยืนยันอัตโนมัติเมื่อได้รับยอด</p>
        <PaymentCountdown :expires-at="expiresAt" />
      </div>

      <div v-else class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
        <p class="text-sm text-slate-500">ไม่พบข้อมูลการชำระเงินที่กำลังนับถอยหลัง</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
useDarkMode()

const route = useRoute()
const campaignId = computed(() => String(route.params.id || ''))
const expiresAt = computed(() => {
  const q = route.query.expiresAt
  const v = Array.isArray(q) ? q[0] : q
  return typeof v === 'string' && v ? v : ''
})
</script>
