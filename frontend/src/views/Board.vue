<style lang="scss" scoped>
@use "../styles/board.scss" as *;
</style>

<template>
  <div class="scene board">
    <h1 class="page-title">布告總覽 Boards</h1>

    <div class="ornate board-frame">
      <div class="wood board-container">
        <!-- 空的、載入中、連不上：板子還在，釘著一張告示 -->
        <div v-if="status !== 'ok'" class="paper lone-notice">
          <span class="nail" aria-hidden="true"></span>
          <ContentState
            :status="status"
            :retry="fetchAnnouncements"
            icon="fa-thumbtack"
            empty-title="告示板目前是空的"
            empty-text="有新消息時會貼在這裡。"
          />
        </div>

        <template v-else>
          <div class="board-controls">
            <div class="filter-group" role="group" aria-label="依分類篩選">
              <button
                v-for="filter in filters"
                :key="filter.tag"
                type="button"
                :class="['tag-filter', { 'is-active': activeFilter === filter.tag }]"
                :aria-pressed="activeFilter === filter.tag"
                @click="setActiveFilter(filter.tag)"
              >{{ filter.label }}</button>
            </div>
            <input v-model="searchKeyword" class="board-search" type="search" placeholder="搜尋公告..." aria-label="搜尋公告" />
          </div>

          <div class="announcements-list">
            <article
              v-for="announcement in filteredAnnouncements"
              :id="`announcement-${announcement.id}`"
              :key="announcement.id"
              :class="['paper', 'announcement-item', { 'important-announcement': announcement.is_important, highlighted: highlightId === String(announcement.id) }]"
              :style="{ '--rand': `${rotationFor(announcement.id)}deg` }"
              tabindex="0"
              @click="openAnnouncementModal(announcement)"
              @keydown.enter="openAnnouncementModal(announcement)"
            >
              <span class="nail" aria-hidden="true"></span>
              <p class="notice-meta">
                <strong v-if="announcement.is_important" class="important-badge">重要</strong>
                <time :datetime="announcement.published_at" :title="formatDate(announcement.published_at)">{{ formatTimeAgo(announcement.published_at) }}</time>
              </p>
              <h2>{{ announcement.title }}</h2>
              <p v-if="announcement.summary" class="notice-summary">{{ announcement.summary }}</p>
              <p v-if="announcement.body" class="pre-line">{{ announcement.body }}</p>
              <p v-if="announcement.tags && announcement.tags.length" class="notice-tags">
                <span v-for="tag in announcement.tags" :key="tag">#{{ tag }}</span>
              </p>
              <p v-if="announcement.reward" class="notice-reward">{{ announcement.reward }}</p>
            </article>
          </div>
          <p v-if="filteredAnnouncements.length === 0" class="no-announcements">告示板上暫時沒有符合條件的公告</p>
        </template>
      </div>
    </div>

    <!-- 燈窗：顯示完整公告內容 -->
    <div v-if="showAnnouncementModal" class="announcement-modal-overlay" @click="closeAnnouncementModal">
      <div class="announcement-modal-container" role="dialog" aria-modal="true" :aria-label="selectedAnnouncement.title" @click.stop>
        <button type="button" class="modal-close" aria-label="關閉" @click="closeAnnouncementModal">×</button>
        <img v-if="mediaUrl(selectedAnnouncement.image_path)" :src="mediaUrl(selectedAnnouncement.image_path, 1400)" alt="公告圖片" class="announcement-modal-image" />
        <h2>{{ selectedAnnouncement.title }}</h2>
        <time class="notice-meta" :datetime="selectedAnnouncement.published_at" :title="formatDate(selectedAnnouncement.published_at)">
          {{ formatTimeAgo(selectedAnnouncement.published_at) }}
        </time>
        <p v-for="(p, i) in paragraphs(selectedAnnouncement.body || selectedAnnouncement.summary)" :key="i" class="pre-line">{{ p }}</p>
        <p v-if="safeUrl(selectedAnnouncement.link_url)">
          <a :href="safeUrl(selectedAnnouncement.link_url)" target="_blank" rel="noopener noreferrer" class="btn btn-primary">查看詳情</a>
        </p>
        <p class="notice-tags"><span v-for="tag in selectedAnnouncement.tags || []" :key="tag">#{{ tag }}</span></p>
      </div>
    </div>
  </div>
</template>

<script>
import ContentState from '../components/ContentState.vue'
import { listAnnouncements, mediaUrl, formatDate, paragraphs, safeUrl } from '../services/content'
import { formatTimeAgo, rotationFor, boardFilters, matchesBoardFilter } from '../services/board'

export default {
  name: 'Board',
  components: { ContentState },
  data() {
    return {
      announcements: [],
      status: 'loading',
      // 當前狀態
      activeFilter: 'all',
      searchKeyword: '',
      showAnnouncementModal: false,
      selectedAnnouncement: null,
      highlightId: null
    }
  },

  computed: {
    // 篩選器選項：原版的「全部、作品、活動、系統、招募」，公告有其他分類時補在後面
    filters() {
      return boardFilters(this.announcements)
    },
    // 篩選後的公告
    filteredAnnouncements() {
      const keyword = this.searchKeyword.toLowerCase().trim()
      return this.announcements.filter((a) => {
        if (!matchesBoardFilter(a, this.activeFilter)) return false
        if (!keyword) return true
        return [a.title, a.summary, a.body].some((t) => (t || '').toLowerCase().includes(keyword))
      })
    }
  },

  async mounted() {
    await this.fetchAnnouncements()

    // 檢查URL參數是否有特定公告ID
    const announcementId = this.$route.query.announcement
    if (announcementId && this.status === 'ok') {
      await this.$nextTick()
      const element = document.getElementById(`announcement-${announcementId}`)
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' })
        // 添加高亮效果
        this.highlightId = String(announcementId)
        setTimeout(() => {
          this.highlightId = null
        }, 3000)
      }
    }
    document.addEventListener('keydown', this.handleKeydown)
  },

  beforeUnmount() {
    document.removeEventListener('keydown', this.handleKeydown)
  },

  methods: {
    mediaUrl,
    formatDate,
    paragraphs,
    safeUrl,
    formatTimeAgo,
    rotationFor,
    async fetchAnnouncements() {
      this.status = 'loading'
      const r = await listAnnouncements()
      this.announcements = r.items
      this.status = r.status
    },

    // 篩選器切換
    setActiveFilter(tag) {
      this.activeFilter = tag
    },

    // 打開燈窗顯示公告詳情
    openAnnouncementModal(announcement) {
      this.selectedAnnouncement = announcement
      this.showAnnouncementModal = true
    },
    // 關閉燈窗
    closeAnnouncementModal() {
      this.showAnnouncementModal = false
      this.selectedAnnouncement = null
    },
    handleKeydown(e) {
      if (e.key === 'Escape' && this.showAnnouncementModal) this.closeAnnouncementModal()
    }
  }
}
</script>
