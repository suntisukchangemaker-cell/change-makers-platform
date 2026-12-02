<template>
  <div class="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <div class="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div class="flex items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold">แคมเปญ (Campaigns)</h1>
          <p class="text-sm text-slate-600 dark:text-slate-300">จัดการแคมเปญ ความจุ และราคา (Phase 4)</p>
        </div>
        <NuxtLink to="/" class="text-sm text-blue-600 dark:text-blue-400 hover:underline">กลับหน้าหลัก</NuxtLink>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <h2 class="font-semibold">สร้างแคมเปญใหม่</h2>
        <form class="grid gap-3 sm:grid-cols-2" @submit.prevent="onCreate">
          <label class="grid gap-1 text-sm">
            <span>ชื่อแคมเปญ (Campaign name)</span>
            <input id="campaign-title" v-model="title" type="text" required
              class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              placeholder="เช่น อาสาทำความสะอาดชายหาด" />
          </label>
          <label class="grid gap-1 text-sm">
            <span>รูปแบบที่นั่ง (Capacity mode)</span>
            <select id="capacity-mode" v-model="capacityMode"
              class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
              <option value="unlimited">ไม่จำกัด (unlimited)</option>
              <option value="limited">จำกัดจำนวน (limited)</option>
            </select>
          </label>
          <label v-if="capacityMode === 'limited'" class="grid gap-1 text-sm">
            <span>จำนวนที่นั่งสูงสุด</span>
            <input id="max-participants" v-model.number="maxParticipants" type="number" min="1"
              class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </label>
          <label class="grid gap-1 text-sm">
            <span>รูปแบบราคา</span>
            <select id="pricing-type" v-model="pricingType"
              class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
              <option value="free">ฟรี</option>
              <option value="paid">ชำระเงิน</option>
            </select>
          </label>
          <label v-if="pricingType === 'paid'" class="grid gap-1 text-sm">
            <span>ค่าธรรมเนียม (บาท)</span>
            <input id="fee-amount" v-model.number="feeAmount" type="number" min="0"
              class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </label>
          <div class="sm:col-span-2 flex items-end gap-3">
            <button type="submit" :disabled="loading || !title.trim()"
              class="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium">
              {{ loading ? 'กำลังสร้าง...' : 'สร้างแคมเปญ' }}
            </button>
            <span v-if="!user" class="text-sm text-amber-600 dark:text-amber-400">เข้าสู่ระบบเพื่อสร้างแคมเปญ</span>
          </div>
        </form>
        <p v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
      </div>

      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-semibold">รายการแคมเปญ</div>
        <div v-if="loading && campaigns.length === 0" class="p-4 text-sm text-slate-500">กำลังโหลด...</div>
        <div v-else-if="campaigns.length === 0" class="p-4 text-sm text-slate-500">ยังไม่มีแคมเปญ</div>
        <ul v-else class="divide-y divide-slate-200 dark:divide-slate-800">
          <li v-for="c in campaigns" :key="c.id" class="p-4 flex items-start justify-between gap-4">
            <div>
              <div class="font-medium">{{ c.title }}</div>
              <div class="text-xs text-slate-500 mt-1">
                {{ c.status }} · {{ c.pricing_type === 'paid' ? `${c.fee_amount} บาท` : 'ฟรี' }}
                · {{ c.capacity_mode === 'limited' ? `จำกัด ${c.max_participants ?? '-'} ที่นั่ง` : 'ไม่จำกัดที่นั่ง' }}
              </div>
            </div>
            <span class="text-xs px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">{{ c.capacity_mode }}</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
useDarkMode()

const user = useSupabaseUser()
const { loading, error, clearError, fetchCampaigns, createCampaign } = useCampaigns()

const campaigns = ref<Awaited<ReturnType<typeof fetchCampaigns>>>([])
const title = ref('')
const capacityMode = ref<'unlimited' | 'limited'>('unlimited')
const maxParticipants = ref<number | null>(50)
const pricingType = ref<'free' | 'paid'>('free')
const feeAmount = ref(0)

async function load() {
  if (!user.value) { campaigns.value = []; return }
  campaigns.value = await fetchCampaigns()
}

async function onCreate() {
  clearError()
  const created = await createCampaign({
    title: title.value.trim(),
    capacity_mode: capacityMode.value,
    max_participants: capacityMode.value === 'limited' ? (maxParticipants.value ?? 1) : null,
    pricing_type: pricingType.value,
    fee_amount: feeAmount.value,
  })
  if (created) {
    title.value = ''
    await load()
  }
}

watch(user, () => { load() }, { immediate: true })
</script>
