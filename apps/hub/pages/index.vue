<template>
  <div class="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
    <div class="max-w-lg text-center space-y-4">
      <h1 class="text-2xl font-bold">พื้นที่ทำงานทีมนักกิจกรรมและ Back Office (Web 2)</h1>
      <p class="text-slate-600 dark:text-slate-300">กรุณาเข้าสู่ระบบด้วยบัญชีกลางของคุณเพื่อจัดการโครงการ กระทู้พูดคุย และตรวจรับผู้สมัครจาก Web 1</p>
      <NuxtLink to="/login" class="inline-block px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors">เข้าสู่ระบบ</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
useDarkMode()
</script>