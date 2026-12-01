<template>
  <div class="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
    <main class="max-w-7xl mx-auto px-4 py-8 space-y-12">
      <!-- Hero -->
      <section class="relative overflow-hidden rounded-3xl bg-slate-900 text-white">
        <img
          src="https://change-make.ai.studio/src/assets/images/hero_civic_forum_1796070059994.jpg"
          alt="เปิดแผนเครือข่ายพลเมือง 2569"
          class="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div class="relative z-10 p-8 md:p-16 max-w-3xl space-y-4">
          <span class="inline-block text-xs font-semibold uppercase tracking-wider text-blue-200 bg-blue-900/40 px-3 py-1 rounded-full">ประกาศองค์กร · ข่าวสารหลัก</span>
          <p class="text-sm text-slate-300">กองบรรณาธิการ CivicHub</p>
          <h1 class="text-3xl md:text-5xl font-bold leading-tight">เปิดแผนเครือข่ายพลเมือง 2569: เชื่อมพลังอาสาสมัคร ข้อมูลเปิด และปฏิบัติการระดับเขต</h1>
          <p class="text-slate-200 text-lg">สรุปทิศทางการขับเคลื่อน 3 ด้านหลักประจำปี พร้อมเปิดช่องทางรับอาสาสมัครเข้าร่วมโครงการตลอดทั้งไตรมาส</p>
          <div class="flex flex-wrap gap-3 pt-2">
            <button type="button" class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors">อ่านเรื่องราวฉบับเต็ม</button>
            <button type="button" class="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-lg border border-white/20 transition-colors">ดูกิจกรรมที่เปิดรับ</button>
          </div>
        </div>
      </section>

      <!-- Campaigns -->
      <section>
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-2xl font-bold">โครงการและกิจกรรมที่เปิดรับสมัคร</h2>
          <span class="text-sm text-slate-500 dark:text-slate-400">2 กิจกรรม</span>
        </div>
        <div class="flex gap-2 mb-6">
          <button type="button" class="px-4 py-1.5 text-sm font-medium bg-blue-600 text-white rounded-full">ทั้งหมด</button>
          <button type="button" class="px-4 py-1.5 text-sm font-medium bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-full hover:bg-slate-300 dark:hover:bg-slate-700">กิจกรรมเปิดรับสมัคร</button>
          <button type="button" class="px-4 py-1.5 text-sm font-medium bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-full hover:bg-slate-300 dark:hover:bg-slate-700">ข่าวและสรุปผลโครงการ</button>
        </div>

        <div class="grid gap-6 md:grid-cols-2">
          <article class="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
            <img src="https://change-make.ai.studio/src/assets/images/campaign_urban_forest_1796070060783.jpg" alt="วันลงแรงปลูกป่าชุมชนกลางเมือง" class="w-full h-48 object-cover" />
            <div class="p-5 space-y-3">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-xs font-semibold px-2.5 py-1 bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300 rounded-full">สิ่งแวดล้อมเมือง</span>
                <span class="text-xs font-semibold px-2.5 py-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 rounded-full">สมัครฟรีไม่มีค่าใช้จ่าย</span>
              </div>
              <p class="text-sm text-slate-500 dark:text-slate-400">ผู้สมัคร 42 คน (ไม่จำกัดจำนวน)</p>
              <h3 class="text-lg font-bold">วันลงแรงปลูกป่าชุมชนกลางเมือง และออกแบบสวนสาธารณะขนาดเล็ก</h3>
              <p class="text-sm text-slate-600 dark:text-slate-300">ชวนอาสาสมัครและคนในชุมชนร่วมปลูกไม้พื้นถิ่นและออกแบบพื้นที่สีเขียวร่วมกัน สมัครฟรีไม่มีค่าใช้จ่าย</p>
              <div class="text-sm text-slate-500 dark:text-slate-400 space-y-1">
                <p>เสาร์ที่ 19 ธ.ค. 2569 · 07:30 - 12:00 น.</p>
                <p>สวนชุมชนคลองสาน กรุงเทพฯ</p>
              </div>
              <span class="inline-block text-xs font-medium text-blue-600 dark:text-blue-400">เปิดรับลงทะเบียน</span>
              <button type="button" class="w-full mt-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors">สมัครเข้าร่วมกิจกรรม</button>
            </div>
          </article>

          <article class="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
            <img src="https://change-make.ai.studio/src/assets/images/campaign_digital_rights_1796070060755.jpg" alt="เวิร์กชอปความปลอดภัยดิจิทัล" class="w-full h-48 object-cover" />
            <div class="p-5 space-y-3">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-xs font-semibold px-2.5 py-1 bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 rounded-full">สิทธิพลเมืองดิจิทัล</span>
                <span class="text-xs font-semibold px-2.5 py-1 bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 rounded-full">ค่าดำเนินการ ฿150</span>
              </div>
              <p class="text-sm text-slate-500 dark:text-slate-400">เหลือ 12 / 30 ที่นั่ง</p>
              <h3 class="text-lg font-bold">เวิร์กชอปความปลอดภัยดิจิทัลและการสื่อสารเชิงรุก (รุ่นที่ 4)</h3>
              <p class="text-sm text-slate-600 dark:text-slate-300">อบรมเชิงปฏิบัติการ 1 วันเต็ม รับจำนวนจำกัด 30 ที่นั่ง ค่าเอกสารและอาหารกลางวัน 150 บาท ชำระผ่าน QR Code</p>
              <div class="text-sm text-slate-500 dark:text-slate-400 space-y-1">
                <p>อาทิตย์ที่ 27 ธ.ค. 2569 · 09:00 - 16:30 น.</p>
                <p>Civic Lab อาคารอนุสาวรีย์ฯ</p>
              </div>
              <span class="inline-block text-xs font-medium text-blue-600 dark:text-blue-400">เปิดรับลงทะเบียน</span>
              <button type="button" class="w-full mt-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors">สมัครเข้าร่วมกิจกรรม</button>
            </div>
          </article>
        </div>
      </section>

      <!-- News -->
      <section>
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-2xl font-bold">ข่าวสารประชาสัมพันธ์และสรุปผลหลังจบโครงการ</h2>
          <span class="text-sm text-slate-500 dark:text-slate-400">2 บทความ</span>
        </div>
        <div class="grid gap-6 md:grid-cols-2">
          <article class="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
            <img src="https://change-make.ai.studio/src/assets/images/recap_climate_summit_1796070077760.jpg" alt="สรุปผลเวทีสาธารณะ" class="w-full h-48 object-cover" />
            <div class="p-5 space-y-3">
              <span class="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 rounded-full">สรุปผลโครงการ (จาก Web 2)</span>
              <span class="text-xs font-semibold px-2.5 py-1 bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 rounded-full">สรุปผลโครงการ</span>
              <h3 class="text-lg font-bold">สรุปผลเวทีสาธารณะเพื่ออากาศสะอาด: 180 ข้อเสนอจากคนในพื้นที่สู่ร่างข้อบัญญัติเมือง</h3>
              <p class="text-sm text-slate-600 dark:text-slate-300">รายงานผลหลังจบโครงการ "เวทีสาธารณะเพื่ออากาศสะอาด" ซึ่งมีผู้เข้าร่วมกว่า 180 คน และได้รวบรวมข้อมูลตรวจวัดคุณภาพอากาศชุมชนครบทุกเขต</p>
              <button type="button" class="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline">อ่านต่อ →</button>
            </div>
          </article>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
useDarkMode()
</script>