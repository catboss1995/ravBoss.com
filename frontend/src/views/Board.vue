<style lang="scss" scoped>
@use "../styles/board.scss" as *;
</style>

<template>
  <div class="page-container">
    <h1 class="page-title">布告總覽 Boards</h1>

    <ContentState
      v-if="status !== 'ok'"
      :status="status"
      :retry="load"
      icon="fa-thumbtack"
      empty-title="告示板目前是空的"
      empty-text="有新消息時會貼在這裡。"
    />

    <div v-else class="board-container">
      <div class="board-controls">
        <div v-if="categories.length > 1" class="filter-group" role="group" aria-label="依分類篩選">
          <button
            v-for="c in ['全部', ...categories]"
            :key="c"
            type="button"
            :class="['tag-filter', { 'is-active': selected === c }]"
            :aria-pressed="selected === c"
            @click="selected = c"
          >
            {{ c }}
          </button>
        </div>
        <div class="search-group">
          <input v-model="keyword" type="search" placeholder="搜尋公告..." aria-label="搜尋公告" />
        </div>
      </div>

      <div class="announcements-list">
        <div
          v-for="a in filtered"
          :id="`announcement-${a.id}`"
          :key="a.id"
          class="announcement-item card"
          :class="{ 'important-announcement': a.is_important, highlighted: highlightId === String(a.id) }"
          tabindex="0"
          @click="current = a"
          @keydown.enter="current = a"
        >
          <div class="announcement-header">
            <h3 class="card-title">{{ a.title }}</h3>
            <div class="date-badge-container">
              <div v-if="a.is_important" class="important-badge">重要</div>
              <time class="announcement-date" :datetime="a.published_at">{{ formatDate(a.published_at) }}</time>
            </div>
          </div>
          <div class="announcement-content">
            <p class="announcement-description">{{ a.summary || a.body }}</p>
            <div v-if="a.tags?.length" class="announcement-tags">
              <span v-for="tag in a.tags" :key="tag" class="tag">{{ tag }}</span>
            </div>
          </div>
        </div>

        <div v-if="filtered.length === 0" class="no-announcements">
          <p>告示板上暫時沒有符合條件的公告</p>
        </div>
      </div>

      <div v-if="current" class="announcement-modal-overlay" role="dialog" aria-modal="true" :aria-label="current.title" @click="current = null">
        <div class="announcement-modal-container" @click.stop>
          <button type="button" class="modal-close" aria-label="關閉" @click="current = null">×</button>
          <img v-if="mediaUrl(current.image_path)" :src="mediaUrl(current.image_path)" alt="" class="announcement-modal-image" />
          <h1>{{ current.title }}</h1>
          <div class="date-badge-container">
            <time class="announcement-date" :datetime="current.published_at">{{ formatDate(current.published_at) }}</time>
          </div>
          <p v-for="(p, i) in paragraphs(current.body || current.summary)" :key="i" class="pre-line">{{ p }}</p>
          <p v-if="safeUrl(current.link_url)">
            <a :href="safeUrl(current.link_url)" target="_blank" rel="noopener noreferrer" class="btn btn-primary">查看詳情</a>
          </p>
          <div v-if="current.tags?.length" class="announcement-tags">
            <span v-for="tag in current.tags" :key="tag" class="tag">{{ tag }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import ContentState from '../components/ContentState.vue'
import { listAnnouncements, mediaUrl, formatDate, paragraphs, safeUrl } from '../services/content'
import { useLoader } from '../composables/useLoader'

const route = useRoute()
const { status, items, load } = useLoader(() => listAnnouncements())
const selected = ref('全部')
const keyword = ref('')
const current = ref(null)
const highlightId = ref(route.query.announcement ? String(route.query.announcement) : null)

const categories = computed(() => [...new Set(items.value.map((a) => a.category).filter(Boolean))])
const filtered = computed(() => {
  const k = keyword.value.trim().toLowerCase()
  return items.value.filter((a) => {
    if (selected.value !== '全部' && a.category !== selected.value) return false
    if (!k) return true
    return [a.title, a.summary, a.body].some((t) => (t || '').toLowerCase().includes(k))
  })
})

onMounted(async () => {
  await load()
  if (highlightId.value) {
    await nextTick()
    document.getElementById(`announcement-${highlightId.value}`)?.scrollIntoView({ block: 'center' })
  }
})
</script>

<style scoped>
.pre-line {
  white-space: pre-line;
}
</style>
