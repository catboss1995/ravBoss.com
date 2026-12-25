<style lang="scss" scoped>
@use "../styles/links.scss" as *;
</style>

<template>
  <div class="scene allies">
    <h1 class="page-title">商會夥伴 Fellow Allies</h1>

    <ContentState
      v-if="status !== 'ok'"
      :status="status"
      :retry="load"
      icon="fa-handshake"
      empty-title="夥伴名冊整理中"
      empty-text="正在和夥伴們確認介紹內容，之後會陸續上架。"
    />

    <!-- 公會大廳：每位夥伴一張牌 -->
    <div v-else class="hall">
      <div
        v-for="(card, i) in items"
        :key="card.id"
        v-foil
        :class="['card-container', 'ornate', 'tarot', { 'image-ad': hasAd(card) && mediaUrl(card.ad_image_path) }]"
      >
        <span class="tarot-no" aria-hidden="true">{{ ROMAN[i] || '✦' }}</span>
        <article :class="['ally', { plain: !hasAd(card) }]">
          <div class="crest" :style="crestBackground(card)">
            <div class="card-avatar">
              <img v-if="mediaUrl(card.avatar_path)" v-halftone :src="mediaUrl(card.avatar_path, 640)" :alt="card.name" loading="lazy" />
              <SiteAvatar v-else :name="card.name" :urls="validLinks(card).map((l) => l.url)" />
            </div>
          </div>
          <p v-if="card.subtitle" class="subtitle">{{ card.subtitle }}</p>
          <p v-if="card.tagline" class="tagline">{{ card.tagline }}</p>
          <div class="card-social">
            <a
              v-for="link in validLinks(card)"
              :key="link.url"
              :href="link.url"
              target="_blank"
              rel="noopener noreferrer"
              class="social-button"
            >{{ shortName(link.label) }}</a>
          </div>

          <div v-if="hasAd(card)" class="ad-section">
            <!-- 有連結才是 <a>；只有宣傳圖或標題時照樣顯示，只是不能點 -->
            <component
              :is="safeUrl(card.ad_url) ? 'a' : 'div'"
              v-bind="safeUrl(card.ad_url) ? { href: safeUrl(card.ad_url), target: '_blank', rel: 'noopener noreferrer' } : {}"
              class="ad-block"
            >
              <template v-if="mediaUrl(card.ad_image_path)">
                <img :src="mediaUrl(card.ad_image_path, 640)" :alt="card.ad_title || `${card.name} 宣傳圖`" v-halftone class="ad-image" loading="lazy" />
                <div v-if="card.ad_title" class="ad-text-overlay">{{ card.ad_title }}</div>
              </template>
              <template v-else>{{ card.ad_title || '前往看看' }}</template>
            </component>
          </div>
        </article>
        <h2 class="tarot-name">{{ card.name }}</h2>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import ContentState from '../components/ContentState.vue'
import SiteAvatar from '../components/SiteAvatar.vue'
import { listPartners, mediaUrl, safeUrl } from '../services/content'
import { ROMAN } from '../services/roman'
import vFoil from '../motion/foil'
import vHalftone from '../motion/halftone'
import { useLoader } from '../composables/useLoader'

const { status, items, load } = useLoader(() => listPartners())

const validLinks = (card) =>
  (Array.isArray(card.links) ? card.links : [])
    .map((l) => ({ label: String(l.label || '連結'), url: safeUrl(l.url) }))
    .filter((l) => l.url)
// 原版：有宣傳內容就顯示宣傳區塊。宣傳圖、標題、連結任一個有填就算
const hasAd = (card) => Boolean(mediaUrl(card.ad_image_path) || safeUrl(card.ad_url) || card.ad_title)

// 牌面上半部：後台有設背景圖就鋪在紋章後面
function crestBackground(card) {
  const bg = mediaUrl(card.card_bg_path, 640)
  return bg ? { backgroundImage: `url("${bg.replace(/"/g, '%22')}")` } : undefined
}

// 社群名稱的簡短版本（最多 10 個字）
const SHORT_NAMES = { GitHub: 'Git', Twitter: '推特', 技術部落格: '網誌', Facebook: 'FB', facebook: 'FB', 臉書: 'FB' }
function shortName(name) {
  if (SHORT_NAMES[name]) return SHORT_NAMES[name]
  return name.length > 10 ? name.slice(0, 10) : name
}

onMounted(load)
</script>
