<style lang="scss" scoped>
@use "../styles/links.scss" as *;
</style>

<template>
  <div class="page-container">
    <h1 class="page-title">商會夥伴 Fellow Allies</h1>

    <ContentState
      v-if="status !== 'ok'"
      :status="status"
      :retry="load"
      icon="fa-handshake"
      empty-title="夥伴名冊整理中"
      empty-text="正在和夥伴們確認介紹內容，之後會陸續上架。"
    />

    <div v-else class="business-cards-section">
      <div class="business-cards-grid">
        <div
          v-for="(card, i) in items"
          :key="card.id"
          :class="['card-container', { active: activeCardId === card.id, 'image-ad': hasAd(card) && mediaUrl(card.ad_image_path) }]"
        >
          <div class="business-card"
              @mouseenter="activeCardId = card.id"
              @mouseleave="activeCardId = null">
            <div class="card-content">
              <div class="card-image" :style="cardBackground(card, i)">
                <div class="card-avatar">
                  <img v-if="mediaUrl(card.avatar_path)" :src="mediaUrl(card.avatar_path)" :alt="card.name" loading="lazy" />
                  <span v-else class="avatar-initial" aria-hidden="true">{{ card.name.slice(0, 1) }}</span>
                </div>
              </div>
              <div class="card-info">
                <h2 class="card-name">{{ card.name }}</h2>
                <p v-if="card.subtitle" class="card-location">{{ card.subtitle }}</p>
                <p v-if="card.tagline" class="card-title">{{ card.tagline }}</p>
                <div class="card-social">
                  <a
                    v-for="link in validLinks(card)"
                    :key="link.url"
                    :href="link.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="social-button text-button"
                  >
                    {{ shortName(link.label) }}
                  </a>
                </div>
              </div>
            </div>

            <div v-if="hasAd(card)" class="ad-section">
              <!-- 有連結才是 <a>；只有宣傳圖或標題時照樣顯示，只是不能點 -->
              <component
                :is="safeUrl(card.ad_url) ? 'a' : 'div'"
                v-bind="safeUrl(card.ad_url) ? { href: safeUrl(card.ad_url), target: '_blank', rel: 'noopener noreferrer' } : {}"
                :class="['ad-block', { 'ad-image-block': mediaUrl(card.ad_image_path), 'ad-no-link': !safeUrl(card.ad_url) }]"
              >
                <template v-if="mediaUrl(card.ad_image_path)">
                  <img :src="mediaUrl(card.ad_image_path)" :alt="card.ad_title || `${card.name} 宣傳圖`" class="ad-image" loading="lazy" />
                  <div v-if="card.ad_title" class="ad-text-overlay">
                    <div class="ad-title">{{ card.ad_title }}</div>
                  </div>
                </template>
                <template v-else>{{ card.ad_title || '前往看看' }}</template>
              </component>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import ContentState from '../components/ContentState.vue'
import { listPartners, mediaUrl, safeUrl } from '../services/content'
import { useLoader } from '../composables/useLoader'

const { status, items, load } = useLoader(() => listPartners())
const activeCardId = ref(null) // 追蹤目前滑鼠停在哪張名片

const gradients = [
  'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
  'linear-gradient(135deg, #fddb92 0%, #d1fdff 100%)',
  'linear-gradient(135deg, #209cff 0%, #68e0cf 100%)',
  'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  'linear-gradient(135deg, #cfd9df 0%, #e2ebf0 100%)'
]

const validLinks = (card) =>
  (Array.isArray(card.links) ? card.links : [])
    .map((l) => ({ label: String(l.label || '連結'), url: safeUrl(l.url) }))
    .filter((l) => l.url)
// 原版：有宣傳內容就顯示宣傳區塊。宣傳圖、標題、連結任一個有填就算
const hasAd = (card) => Boolean(mediaUrl(card.ad_image_path) || safeUrl(card.ad_url) || card.ad_title)

// 名片上半部：後台有設背景圖就用圖，沒有就用漸層色
function cardBackground(card, i) {
  const bg = mediaUrl(card.card_bg_path)
  if (bg) {
    return {
      backgroundImage: `url("${bg.replace(/"/g, '%22')}")`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat'
    }
  }
  return { background: gradients[i % gradients.length] }
}

// 社群名稱的簡短版本（最多 10 個字）
const SHORT_NAMES = { GitHub: 'Git', Twitter: '推特', 技術部落格: '網誌', Facebook: 'FB', facebook: 'FB', 臉書: 'FB' }
function shortName(name) {
  if (SHORT_NAMES[name]) return SHORT_NAMES[name]
  return name.length > 10 ? name.slice(0, 10) : name
}

onMounted(load)
</script>

<style scoped>
.avatar-initial {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  font-size: 2rem;
  font-weight: 700;
  color: #5b4632;
  background: #fffaf2;
}
/* 只拿掉連結底線；文字顏色沿用 links.scss（社群按鈕白字、宣傳區塊 #333） */
a.social-button,
a.ad-block {
  text-decoration: none;
}
.ad-no-link {
  cursor: default;
}
</style>
