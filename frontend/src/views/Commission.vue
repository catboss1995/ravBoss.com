<style lang="scss" scoped>
@use "../styles/commission.scss" as *;
</style>

<template>
  <div class="commission-container">
    <div class="form-container">
      <div class="header">
        <h1><i class="fas fa-fire" aria-hidden="true"></i>繪圖委託鐵匠鋪 Commission</h1>
        <p>看完價目與條款後，透過委託表單送出需求，我會再回覆報價與排程。</p>
      </div>

      <ContentState v-if="status === 'loading' || status === 'error'" :status="status" :retry="load" />

      <template v-else>
        <!-- 開放狀態 -->
        <div :class="['status-banner', isOpen ? 'open' : 'closed']" role="status">
          <i :class="['fas', isOpen ? 'fa-door-open' : 'fa-door-closed']" aria-hidden="true"></i>
          <div>
            <strong>{{ isOpen ? '委託開放中' : '委託暫停中' }}</strong>
            <p v-if="settings?.status_note">{{ settings.status_note }}</p>
            <p v-else-if="status === 'unconfigured'">委託資訊準備中，開放時會在社群公告。</p>
          </div>
        </div>

        <!-- 價目 -->
        <div class="section">
          <h2><i class="fas fa-dollar-sign" aria-hidden="true"></i>參考價目</h2>
          <ul v-if="prices.length" class="price-list">
            <li v-for="p in prices" :key="p.id">
              <span class="price-name">{{ p.name }}</span>
              <span class="price-value">{{ formatPriceRange(p.price_min, p.price_max) }}</span>
              <span v-if="p.note" class="price-note">{{ p.note }}</span>
            </li>
          </ul>
          <p v-else class="muted">價目整理中，歡迎先透過表單詢價。</p>
          <p class="muted">實際報價依內容複雜度而定，送出表單後會再確認。</p>
        </div>

        <!-- 委託表單（Google 表單） -->
        <div class="section">
          <h2><i class="fas fa-clipboard-list" aria-hidden="true"></i>委託表單</h2>
          <template v-if="isOpen && formUrl">
            <p>表單會詢問聯絡方式、角色設定、尺寸用途、時程與預算，請盡量填寫完整。</p>
            <a :href="formUrl" target="_blank" rel="noopener noreferrer" class="submit-btn as-link">
              <i class="fas fa-paper-plane" aria-hidden="true"></i>開啟委託表單（新分頁）
            </a>
            <div v-if="settings.embed_form" class="form-embed">
              <iframe :src="embedUrl" title="委託表單" loading="lazy">載入中…</iframe>
            </div>
          </template>
          <p v-else class="muted">目前沒有開放填單，開放時這裡會出現委託表單。</p>
        </div>
      </template>

      <!-- 流程與授權（固定說明） -->
      <div class="workflow-info">
        <h4><i class="fas fa-tasks" aria-hidden="true"></i>委託流程：</h4>
        填寫表單 → 報價確認 → 安排約定日期 → 繳交草稿 → 確認收訂金 50% → 確認完稿 → 收尾款 → 雲端交檔
        <p class="muted">修改次數：2 次免費修改，範圍僅限換色、細節修改，不接受整體構圖重畫。</p>
      </div>

      <div class="copyright-section">
        <h3><i class="fas fa-shield-alt" aria-hidden="true"></i>使用授權條款</h3>
        <h4><i class="fas fa-check" aria-hidden="true"></i>可以使用的範圍：</h4>
        <ul>
          <li>個人收藏、公開於社群平台</li>
          <li>實況直播、影片、遊戲使用</li>
          <li>不改作原圖的狀態下可裁切排版加工使用</li>
          <li>完稿的角色及服裝/武器設計作品，委託人可委任第三方繪師或給粉絲衍生創作</li>
        </ul>
        <h4><i class="fas fa-times" aria-hidden="true"></i>不可以的使用方式：</h4>
        <ul>
          <li>不可任意自行改造作品（例如2P角色或改特徵變成新的角色）</li>
          <li>不可將檔案轉賣他人</li>
          <li>不可做委託時約定以外的用途</li>
          <li>印刷、募資、展場、商品使用等大量廣告用途需另詢價格</li>
        </ul>
        <h4><i class="fas fa-exclamation-triangle" aria-hidden="true"></i>重要提醒：</h4>
        <ul>
          <li>繪圖及設計著作人格權為繪者</li>
          <li>公開貼文時需標註繪者名</li>
          <li>張貼未完稿圖必須雙方同意</li>
          <li>繪者會縮小委託圖解析度公開於社群平台和作品集</li>
          <li>繪者不會將委託檔案轉賣或轉讓他人使用</li>
        </ul>
        <p>完整條款請看 <router-link to="/terms">委託契約</router-link>。</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import ContentState from '../components/ContentState.vue'
import { getCommission, formatPriceRange, safeUrl } from '../services/content'

const status = ref('loading')
const settings = ref(null)
const prices = ref([])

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

<style scoped lang="scss">
.status-banner {
  display: flex;
  gap: 1rem;
  align-items: flex-start;
  padding: 1rem 1.25rem;
  margin-bottom: 1.5rem;
  border-radius: 8px;
  i {
    font-size: 1.6rem;
    margin-top: 0.15rem;
  }
  p {
    margin: 0.25rem 0 0;
  }
  &.open {
    background: #e8f6ec;
    color: #1e6b3a;
  }
  &.closed {
    background: #f6efe6;
    color: #6b4a1e;
  }
}
.price-list {
  padding: 0;
  margin: 0 0 0.75rem;
  list-style: none;
  li {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1rem;
    justify-content: space-between;
    padding: 0.6rem 0;
    border-bottom: 1px dashed #d8c8b0;
  }
}
.price-name {
  font-weight: 600;
}
.price-note {
  flex-basis: 100%;
  color: #7a6a58;
  font-size: 0.9rem;
}
.muted {
  color: #7a6a58;
  font-size: 0.95rem;
}
.as-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  text-decoration: none;
}
.form-embed {
  margin-top: 1rem;
  iframe {
    width: 100%;
    height: 80vh;
    min-height: 600px;
    border: 0;
    border-radius: 8px;
    background: #fff;
  }
}
</style>
