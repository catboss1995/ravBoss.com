<style lang="scss" scoped>
@use "../styles/commission.scss" as *;
</style>

<template>
  <div class="scene commission">
    <h1 class="page-title">繪圖委託鐵匠鋪 Commission</h1>
    <p class="scene-lede">看完價目與條款後，透過委託表單送出需求，我會再回覆報價與排程。</p>

    <ContentState v-if="status === 'loading' || status === 'error'" :status="status" :retry="load" />

    <template v-else>
      <!-- 櫃台掛牌：開放時亮著爐火 -->
      <div :class="['shop-sign', isOpen ? 'open' : 'closed']" role="status">
        <span class="sign-chains" aria-hidden="true"><i class="chain"></i><i class="chain"></i></span>
        <div class="ornate">
          <div class="wood sign-board">
            <i class="fas fa-fire sign-fire" aria-hidden="true"></i>
            <div>
              <strong>{{ isOpen ? '委託開放中' : '委託暫停中' }}</strong>
              <p v-if="settings?.status_note">{{ settings.status_note }}</p>
              <p v-else-if="status === 'unconfigured'">委託資訊準備中，開放時會在社群公告。</p>
            </div>
          </div>
        </div>
      </div>

      <!-- 價目：掛在牆上的吊牌 -->
      <section class="rack" aria-labelledby="price-title">
        <h2 id="price-title">委託類型與價目</h2>
        <ul v-if="prices.length" class="tags">
          <li v-for="(p, i) in prices" :key="p.id" v-foil class="ornate tarot price-tag">
            <span class="tarot-no" aria-hidden="true">{{ ROMAN[i] || '✦' }}</span>
            <TarotArt :name="p.name" />
            <p v-if="formatPriceRange(p.price_min, p.price_max)" class="tag-price">{{ formatPriceRange(p.price_min, p.price_max) }}</p>
            <p v-if="p.note" class="tag-note">{{ p.note }}</p>
            <h3 class="tarot-name">{{ p.name }}</h3>
          </li>
        </ul>
        <p v-else class="muted">價目整理中，歡迎先透過表單詢價。</p>
        <p class="muted">以上為參考價格，實際報價依內容複雜度而定，送出表單後會再確認。</p>
      </section>

      <!-- 委託表單（Google 表單） -->
      <section class="counter">
        <h2>委託表單</h2>
        <template v-if="isOpen && formUrl">
          <p>表單會詢問聯絡方式、角色設定、尺寸用途、時程與預算，請盡量填寫完整。</p>
          <a :href="formUrl" target="_blank" rel="noopener noreferrer" class="submit-btn">
            <i class="fas fa-paper-plane" aria-hidden="true"></i>開啟委託表單（新分頁）
          </a>
          <div v-if="settings.embed_form" class="form-embed">
            <iframe :src="embedUrl" title="委託表單" loading="lazy">載入中…</iframe>
          </div>
        </template>
        <p v-else class="muted">目前沒有開放填單，開放時這裡會出現委託表單。</p>
      </section>
    </template>

    <!-- 流程與授權（固定說明） -->
    <section class="forging">
      <h2>委託流程</h2>
      <ol>
        <li v-for="step in steps" :key="step">{{ step }}</li>
      </ol>
      <p class="muted">修改次數：2 次免費修改，範圍僅限換色、細節修改，不接受整體構圖重畫。</p>
    </section>

    <section class="license">
      <h2>使用授權條款</h2>
      <div class="license-grid">
        <div class="paper note is-yes">
          <span class="nail" aria-hidden="true"></span>
          <h3><i class="fas fa-check" aria-hidden="true"></i>可以使用的範圍</h3>
          <ul>
            <li>個人收藏、公開於社群平台</li>
            <li>實況直播、影片、遊戲使用</li>
            <li>不改作原圖的狀態下可裁切排版加工使用</li>
            <li>完稿的角色及服裝/武器設計作品，委託人可委任第三方繪師或給粉絲衍生創作</li>
          </ul>
        </div>
        <div class="paper note is-no">
          <span class="nail" aria-hidden="true"></span>
          <h3><i class="fas fa-times" aria-hidden="true"></i>不可以的使用方式</h3>
          <ul>
            <li>不可任意自行改造作品（例如2P角色或改特徵變成新的角色）</li>
            <li>不可將檔案轉賣他人</li>
            <li>不可做委託時約定以外的用途</li>
            <li>印刷、募資、展場、商品使用等大量廣告用途需另詢價格</li>
          </ul>
        </div>
        <div class="paper note">
          <span class="nail" aria-hidden="true"></span>
          <h3><i class="fas fa-exclamation-triangle" aria-hidden="true"></i>重要提醒</h3>
          <ul>
            <li>繪圖及設計著作人格權為繪者</li>
            <li>公開貼文時需標註繪者名</li>
            <li>張貼未完稿圖必須雙方同意</li>
            <li>繪者會縮小委託圖解析度公開於社群平台和作品集</li>
            <li>繪者不會將委託檔案轉賣或轉讓他人使用</li>
          </ul>
        </div>
      </div>
      <p class="license-more">完整條款請看 <router-link to="/terms">委託契約</router-link>。</p>
    </section>
  </div>
</template>

<script setup>
import TarotArt from '../components/TarotArt.vue'
import vFoil from '../motion/foil'
import { ROMAN } from '../services/roman'
import { computed, onMounted, ref } from 'vue'
import ContentState from '../components/ContentState.vue'
import { getCommission, formatPriceRange, safeUrl } from '../services/content'

const status = ref('loading')
const settings = ref(null)
const prices = ref([])
const steps = ['填寫表單', '報價確認', '安排約定日期', '繳交草稿', '確認收訂金 50%', '確認完稿', '收尾款', '雲端交檔']

async function load() {
  status.value = 'loading'
  const r = await getCommission()
  settings.value = r.settings
  prices.value = r.prices
  status.value = r.status
}

const isOpen = computed(() => Boolean(settings.value?.is_open))
const formUrl = computed(() => {
  const u = safeUrl(settings.value?.form_url)
  return u && u.startsWith('https://') ? u : null
})
// Google 表單嵌入要用 viewform?embedded=true；短網址 forms.gle 無法嵌入，只顯示按鈕
const embedUrl = computed(() => {
  const u = formUrl.value
  if (!u || !/docs\.google\.com\/forms\//.test(u)) return u
  const url = new URL(u)
  url.searchParams.set('embedded', 'true')
  return url.toString()
})

onMounted(load)
</script>
