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

      <!-- Payment countdown (Phase 5) -->
      <section v-if="expiresAt" class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
        <h2 class="text-xl font-bold">ชำระเงินผ่าน QR Code</h2>
        <p class="text-sm text-slate-600 dark:text-slate-300">สแกน QR และชำระเงินภายในเวลาที่กำหนด ระบบจะยืนยันอัตโนมัติเมื่อได้รับยอด</p>
        <PaymentCountdown :expires-at="expiresAt" />
      </section>

      <!-- Campaigns -->
      <section>
        <div class="flex items-center justify-between mb-4">
          <div>
            <h2 class="text-2xl font-bold">แคมเปญและกิจกรรมพลเมือง</h2>
            <p class="text-sm text-slate-500 dark:text-slate-400">ร่วมสร้างความเปลี่ยนแปลงในชุมชนของคุณ</p>
          </div>
          <span class="text-sm text-slate-500 dark:text-slate-400">4 กิจกรรม</span>
        </div>
        <div class="flex gap-2 mb-6 flex-wrap">
          <button type="button" class="px-4 py-1.5 text-sm font-medium bg-blue-600 text-white rounded-full">ทั้งหมด</button>
          <button type="button" class="px-4 py-1.5 text-sm font-medium bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-full hover:bg-slate-300 dark:hover:bg-slate-700">สิ่งแวดล้อม</button>
          <button type="button" class="px-4 py-1.5 text-sm font-medium bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-full hover:bg-slate-300 dark:hover:bg-slate-700">สิทธิมนุษยชน</button>
          <button type="button" class="px-4 py-1.5 text-sm font-medium bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-full hover:bg-slate-300 dark:hover:bg-slate-700">การศึกษา</button>
          <button type="button" class="px-4 py-1.5 text-sm font-medium bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-full hover:bg-slate-300 dark:hover:bg-slate-700">สุขภาพ</button>
        </div>

        <div class="grid gap-6 md:grid-cols-2">
          <!-- Campaign 1: free, environment -->
          <article class="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
            <img src="https://change-make.ai.studio/src/assets/images/campaign_urban_forest_1796070060783.jpg" alt="ฟื้นฟูปอดสีเขียว คลองเตยโมเดล" class="w-full h-48 object-cover" />
            <div class="p-5 space-y-3">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-xs font-semibold px-2.5 py-1 bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300 rounded-full">สิ่งแวดล้อม</span>
                <span class="text-xs font-semibold px-2.5 py-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 rounded-full">เข้าร่วมฟรี</span>
              </div>
              <p class="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                ผู้สมัคร 142/200 คน
              </p>
              <h3 class="text-lg font-bold">ฟื้นฟูปอดสีเขียว คลองเตยโมเดล</h3>
              <p class="text-sm text-slate-600 dark:text-slate-300">ร่วมสำรวจและพัฒนาพื้นที่รกร้างให้เป็นสวนสาธารณะชุมชนเพื่อสุขภาพของคนเมือง</p>
              <div class="text-sm text-slate-500 dark:text-slate-400 space-y-1">
                <p>15 เม.ย. 2567 · 09:00 - 16:30 น.</p>
                <p>ศูนย์สร้างสรรค์สุขภาวะ ชุมชนคลองเตย กทม.</p>
              </div>
              <span class="inline-block text-xs font-medium text-emerald-600 dark:text-emerald-400">เปิดรับสมัคร</span>
              <button type="button" class="w-full mt-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors">สมัครเข้าร่วมกิจกรรม</button>
            </div>
          </article>

          <!-- Campaign 2: education, funded -->
          <article class="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
            <img src="https://change-make.ai.studio/src/assets/images/campaign_digital_rights_1796070060755.jpg" alt="พี่สอนน้อง กวดวิชาทักษะดิจิทัล" class="w-full h-48 object-cover" />
            <div class="p-5 space-y-3">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-xs font-semibold px-2.5 py-1 bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 rounded-full">การศึกษา & เยาวชน</span>
                <span class="text-xs font-semibold px-2.5 py-1 bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 rounded-full">มีทุนสนับสนุน</span>
              </div>
              <p class="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                ผู้สมัคร 88/100 คน
              </p>
              <h3 class="text-lg font-bold">พี่สอนน้อง กวดวิชาทักษะดิจิทัลเพื่อชุมชน</h3>
              <p class="text-sm text-slate-600 dark:text-slate-300">ถ่ายทอดทักษะไอทีและการรู้เท่าทันสื่อแก่เยาวชนในพื้นที่ห่างไกล</p>
              <div class="text-sm text-slate-500 dark:text-slate-400 space-y-1">
                <p>22-23 เม.ย. 2567 · 09:00 - 15:00 น.</p>
                <p>หอประชุมเทศบาลเมือง จ.สระบุรี</p>
              </div>
              <span class="inline-block text-xs font-medium text-emerald-600 dark:text-emerald-400">เปิดรับสมัคร</span>
              <button type="button" class="w-full mt-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors">สมัครเข้าร่วมกิจกรรม</button>
            </div>
          </article>

          <!-- Campaign 3: civic rights, closing soon -->
          <article class="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
            <img src="https://change-make.ai.studio/src/assets/images/recap_climate_summit_1796070077760.jpg" alt="เวทีรับฟังความเห็น ผังเมืองรวมกทม." class="w-full h-48 object-cover" />
            <div class="p-5 space-y-3">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-xs font-semibold px-2.5 py-1 bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 rounded-full">สิทธิพลเมือง</span>
                <span class="text-xs font-semibold px-2.5 py-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 rounded-full">เข้าร่วมฟรี</span>
              </div>
              <p class="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                ผู้สมัคร 310/350 คน
              </p>
              <h3 class="text-lg font-bold">เวทีรับฟังความเห็น ผังเมืองรวมกทม. ใหม่</h3>
              <p class="text-sm text-slate-600 dark:text-slate-300">วิเคราะห์ผลกระทบด้านการจราจรและพื้นที่สาธารณะเพื่อเสนอต่อสภากรุงเทพมหานคร</p>
              <div class="text-sm text-slate-500 dark:text-slate-400 space-y-1">
                <p>30 เม.ย. 2567 · 13:00 - 17:00 น.</p>
                <p>หอศิลปวัฒนธรรมแห่งกรุงเทพมหานคร (BACC)</p>
              </div>
              <span class="inline-block text-xs font-medium text-amber-600 dark:text-amber-400">ใกล้ปิดรับสมัคร</span>
              <button type="button" class="w-full mt-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors">สมัครเข้าร่วมกิจกรรม</button>
            </div>
          </article>

          <!-- Campaign 4: community health, full -->
          <article class="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
            <img src="https://change-make.ai.studio/src/assets/images/campaign_urban_forest_1796070060783.jpg" alt="เครือข่ายดูแลผู้สูงวัย" class="w-full h-48 object-cover" />
            <div class="p-5 space-y-3">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-xs font-semibold px-2.5 py-1 bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300 rounded-full">สุขภาพชุมชน</span>
                <span class="text-xs font-semibold px-2.5 py-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 rounded-full">เข้าร่วมฟรี</span>
              </div>
              <p class="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                ผู้สมัคร 50/50 คน
              </p>
              <h3 class="text-lg font-bold">เครือข่ายดูแลผู้สูงวัย ติดบ้านติดเตียง</h3>
              <p class="text-sm text-slate-600 dark:text-slate-300">อบรมอาสาสมัครปฐมพยาบาลและการดูแลสุขอนามัยชุมชนร่วมกับ รพ.สต.</p>
              <div class="text-sm text-slate-500 dark:text-slate-400 space-y-1">
                <p>5 พ.ค. 2567 · 08:30 - 12:00 น.</p>
                <p>ศูนย์การเรียนรู้ชุมชน บางพลัด</p>
              </div>
              <span class="inline-block text-xs font-medium text-slate-500 dark:text-slate-400">เต็มแล้ว (สำรอง)</span>
              <button type="button" class="w-full mt-2 px-4 py-2.5 bg-slate-400 hover:bg-slate-500 text-white font-semibold rounded-lg transition-colors">ลงทะเบียนสำรองที่นั่ง</button>
            </div>
          </article>
        </div>
      </section>

      <!-- News -->
      <section>
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-2xl font-bold">ข่าวสารและความคืบหน้า</h2>
          <NuxtLink to="#" class="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline">ดูข่าวสารทั้งหมด →</NuxtLink>
        </div>
        <div class="space-y-4">
          <article class="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row gap-4 p-4">
            <img src="https://change-make.ai.studio/src/assets/images/recap_climate_summit_1796070077760.jpg" alt="สรุปผลเวทีสาธารณะ" class="w-full md:w-48 h-32 object-cover rounded-xl" />
            <div class="flex-1 space-y-2">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 rounded-full">นโยบายสาธารณะ</span>
                <span class="text-xs text-slate-500 dark:text-slate-400">· 2 ชม. ที่แล้ว</span>
              </div>
              <h3 class="text-lg font-bold">สรุปผลการยื่น 50,000 รายชื่อ เสนอร่าง พ.ร.บ. อากาศสะอาดเข้าสู่สภา</h3>
              <p class="text-sm text-slate-600 dark:text-slate-300">ผู้แทนเครือข่ายพลเมืองเข้ายื่นรายชื่อต่อประธานรัฐสภา ผลักดันกฎหมายควบคุมมลพิษข้ามแดนและฝุ่นพิษ PM2.5 อย่างเร่งด่วน</p>
              <button type="button" class="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline">อ่านต่อ →</button>
            </div>
          </article>

          <article class="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row gap-4 p-4">
            <img src="https://change-make.ai.studio/src/assets/images/campaign_urban_forest_1796070060783.jpg" alt="โมเดลจัดการขยะชุมชน" class="w-full md:w-48 h-32 object-cover rounded-xl" />
            <div class="flex-1 space-y-2">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 rounded-full">ความสำเร็จของชุมชน</span>
                <span class="text-xs text-slate-500 dark:text-slate-400">· เมื่อวานนี้</span>
              </div>
              <h3 class="text-lg font-bold">โมเดลจัดการขยะชุมชนต้นแบบ ลดปริมาณขยะฝังกลบได้ถึง 65%</h3>
              <p class="text-sm text-slate-600 dark:text-slate-300">ชาวชุมชนริมทางรถไฟร่วมมือพัฒนาธนาคารขยะรีไซเคิล สร้างรายได้หมุนเวียนสู่กองทุนสวัสดิการชุมชน</p>
              <button type="button" class="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline">อ่านต่อ →</button>
            </div>
          </article>

          <article class="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row gap-4 p-4">
            <img src="https://change-make.ai.studio/src/assets/images/campaign_digital_rights_1796070060755.jpg" alt="ฟีเจอร์ Citizen Voice" class="w-full md:w-48 h-32 object-cover rounded-xl" />
            <div class="flex-1 space-y-2">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 rounded-full">เทคโนโลยีภาคประชาชน</span>
                <span class="text-xs text-slate-500 dark:text-slate-400">· 3 วันที่แล้ว</span>
              </div>
              <h3 class="text-lg font-bold">เปิดตัวฟีเจอร์ใหม่ Citizen Voice: แจ้งปัญหาทางเท้าและไฟส่องสว่างแบบเรียลไทม์</h3>
              <p class="text-sm text-slate-600 dark:text-slate-300">ระบบเชื่อมต่อข้อมูลตรงสู่สำนักงานเขต พร้อมการติดตามสถานะการแก้ไขปัญหาแบบเปิดเผย (Open Data)</p>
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

const route = useRoute()
const expiresAt = computed(() => {
  const q = route.query.expiresAt
  const v = Array.isArray(q) ? q[0] : q
  return typeof v === 'string' && v ? v : ''
})
</script>