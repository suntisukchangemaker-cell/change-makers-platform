<template>
  <div
    class="cf-turnstile"
    :data-sitekey="siteKey"
    :data-action="action"
    data-callback="onTurnstileSuccess"
  ></div>
</template>

<script setup lang="ts">
const props = defineProps<{
  siteKey: string
  action?: string
}>()

const action = props.action || 'default'

onMounted(() => {
  if (typeof window !== 'undefined' && !(window as unknown as { turnstile?: unknown }).turnstile) {
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js'
    script.async = true
    script.defer = true
    document.head.appendChild(script)
  }
})
</script>