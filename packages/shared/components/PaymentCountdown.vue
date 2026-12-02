<template>
  <div
    data-testid="payment-countdown"
    class="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200"
    role="timer"
    aria-live="polite"
  >
    <span class="text-sm font-medium">ชำระเงินภายใน</span>
    <span class="font-mono text-lg font-semibold tabular-nums">{{ display }}</span>
  </div>
</template>

<script setup lang="ts">
import { formatCountdown, remainingMs } from '../utils/countdown'

const props = defineProps<{ expiresAt: string }>()
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | null = null

const display = computed(() => formatCountdown(remainingMs(props.expiresAt, now.value)))

onMounted(() => {
  timer = setInterval(() => { now.value = Date.now() }, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>
