<style lang="scss" scoped>
@use "../styles/news.scss" as *;
</style>

<template>
  <div class="news-container">
    <div class="hero-section">
      <h1 class="hero-title">冒險日誌 Adventure Journal</h1>
      <p class="hero-subtitle">創作紀錄與近況</p>
    </div>

    <div v-if="categories.length > 1" class="filter-section">
      <div class="filter-tabs" role="group" aria-label="依分類篩選">
        <button
          v-for="c in ['全部', ...categories]"
          :key="c"
          type="button"
          :class="['filter-tab', { active: selected === c }]"
          :aria-pressed="selected === c"
          @click="selected = c"
        >
          {{ c }}
        </button>
      </div>
    </div>

    <div class="posts-section">
      <ContentState
        v-if="status !== 'ok'"
        :status="status"
        :retry="load"
        icon="fa-scroll"
        empty-title="還沒有日誌"
        empty-text="第一篇冒險日誌正在寫，敬請期待。"
      />

      <div v-else class="posts-grid">
        <article
          v-for="post in filtered"
          :key="post.id"
          class="post-card"
          tabindex="0"
          @click="open(post)"
          @keydown.enter="open(post)"
        >
          <img v-if="mediaUrl(post.cover_path)" :src="mediaUrl(post.cover_path)" alt="" class="post-image" loading="lazy" />
          <div class="post-header">
            <span v-if="post.category" class="post-category">{{ post.category }}</span>
            <time class="post-date" :datetime="post.published_at">{{ formatDate(post.published_at) }}</time>
          </div>
          <h2 class="post-title">{{ post.title }}</h2>
          <p class="post-excerpt">{{ excerpt(post) }}</p>
          <div class="tag-list" v-if="post.tags?.length">
            <span v-for="tag in post.tags.slice(0, 3)" :key="tag" class="tag">#{{ tag }}</span>
          </div>
          <div class="post-footer">
            <span class="read-more">閱讀全文 →</span>
          </div>
        </article>
      </div>
    </div>

    <div v-if="current" class="post-modal" role="dialog" aria-modal="true" :aria-label="current.title" @click.self="current = null">
      <div class="post-modal-content">
        <button type="button" class="close-btn" aria-label="關閉" @click="current = null">×</button>
        <img v-if="mediaUrl(current.cover_path)" :src="mediaUrl(current.cover_path)" alt="" class="modal-image" />
        <div class="modal-header">
          <span v-if="current.category" class="post-category">{{ current.category }}</span>
          <time class="post-date" :datetime="current.published_at">{{ formatDate(current.published_at) }}</time>
        </div>
        <h1 class="modal-title">{{ current.title }}</h1>
        <div class="tag-list" style="padding: 0 2rem" v-if="current.tags?.length">
          <span v-for="tag in current.tags" :key="tag" class="tag">#{{ tag }}</span>
        </div>
        <div class="modal-content">
          <p v-for="(p, i) in paragraphs(current.body)" :key="i" class="pre-line">{{ p }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import ContentState from '../components/ContentState.vue'
import { listPosts, mediaUrl, formatDate, paragraphs } from '../services/content'
import { useLoader } from '../composables/useLoader'

const { status, items, load } = useLoader(() => listPosts())
const selected = ref('全部')
const current = ref(null)

const categories = computed(() => [...new Set(items.value.map((p) => p.category).filter(Boolean))])
const filtered = computed(() =>
  selected.value === '全部' ? items.value : items.value.filter((p) => p.category === selected.value)
)

function excerpt(post) {
  const text = post.excerpt || post.body || ''
  return text.length > 120 ? `${text.slice(0, 120)}…` : text
}
function open(post) {
  current.value = post
}
function onKey(e) {
  if (e.key === 'Escape') current.value = null
}
onMounted(() => {
  load()
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<style scoped>
.pre-line {
  white-space: pre-line;
}
</style>
