<style lang="scss" scoped>
@use "../styles/board.scss" as *;

.pre-line {
  white-space: pre-line;
}
</style>

<template>
  <div class="page-container">
    <h1 class="page-title">布告總覽 Boards</h1>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>
      <p>載入中...</p>
    </div>

    <ContentState
      v-else-if="status !== 'ok'"
      :status="status"
      :retry="fetchAnnouncements"
      icon="fa-thumbtack"
      empty-title="告示板目前是空的"
      empty-text="有新消息時會貼在這裡。"
    />

    <div v-else class="board-container">
      <!-- 篩選控制區 -->
      <div class="board-controls">
        <div class="filter-group" role="group" aria-label="依分類篩選">
          <button
            type="button"
            v-for="filter in filters"
            :key="filter.tag"
            :class="['tag-filter', { 'is-active': activeFilter === filter.tag }]"
            :aria-pressed="activeFilter === filter.tag"
            @click="setActiveFilter(filter.tag)"
          >
            {{ filter.label }}
          </button>
        </div>
        <div class="search-group">
          <input
            type="search"
            v-model="searchKeyword"
            placeholder="搜尋公告..."
            aria-label="搜尋公告"
          />
        </div>
      </div>

      <!-- 公告列表 -->
      <div class="announcements-list">
        <div
          v-for="announcement in filteredAnnouncements"
          :key="announcement.id"
          :id="`announcement-${announcement.id}`"
          class="announcement-item card"
          tabindex="0"
          @click="openAnnouncementModal(announcement)"
          @keydown.enter="openAnnouncementModal(announcement)"
          :class="{ 'important-announcement': announcement.is_important, highlighted: highlightId === String(announcement.id) }"
          :style="{ '--rand': rotationFor(announcement.id) }"
        >
          <div class="announcement-header">
            <h3 class="card-title">{{ announcement.title }}</h3>

            <div class="date-badge-container">
              <div v-if="announcement.is_important" class="important-badge">重要</div>
              <time class="announcement-date" :datetime="announcement.published_at" :title="formatDate(announcement.published_at)">
                {{ formatTimeAgo(announcement.published_at) }}
              </time>
            </div>
          </div>

          <div class="announcement-content">
            <p class="announcement-description" v-if="announcement.summary">{{ announcement.summary }}</p>
            <div class="announcement-full-content" v-if="announcement.body">
              <p class="pre-line">{{ announcement.body }}</p>
            </div>

            <div class="announcement-tags" v-if="announcement.tags && announcement.tags.length">
              <span
                v-for="tag in announcement.tags"
                :key="tag"
                class="tag"
                :class="{ 'tag-new': tag === 'New' }"
              >
                {{ tag }}
              </span>
            </div>

            <div class="announcement-reward" v-if="announcement.reward">
              <span class="reward-label">{{ announcement.reward }}</span>
            </div>
          </div>
        </div>

        <div v-if="filteredAnnouncements.length === 0" class="no-announcements">
          <p>告示板上暫時沒有符合條件的公告</p>
        </div>
      </div>

      <!-- 燈窗：顯示完整公告內容 -->
      <div v-if="showAnnouncementModal" class="announcement-modal-overlay" @click="closeAnnouncementModal">
        <div class="announcement-modal-container" role="dialog" aria-modal="true" :aria-label="selectedAnnouncement.title" @click.stop>
          <button type="button" @click="closeAnnouncementModal" class="modal-close" aria-label="關閉">×</button>
          <img v-if="mediaUrl(selectedAnnouncement.image_path)" :src="mediaUrl(selectedAnnouncement.image_path)" alt="公告圖片" class="announcement-modal-image" />
          <div v-else class="announcement-modal-placeholder">
            <i class="fas fa-image" aria-hidden="true"></i>
            <span>{{ selectedAnnouncement.title }}</span>
          </div>
          <h1>{{ selectedAnnouncement.title }}</h1>
          <div class="date-badge-container">
            <time class="announcement-date" :datetime="selectedAnnouncement.published_at" :title="formatDate(selectedAnnouncement.published_at)">
              {{ formatTimeAgo(selectedAnnouncement.published_at) }}
            </time>
          </div>
          <p v-for="(p, i) in paragraphs(selectedAnnouncement.body || selectedAnnouncement.summary)" :key="i" class="pre-line">{{ p }}</p>
          <p v-if="safeUrl(selectedAnnouncement.link_url)">
            <a :href="safeUrl(selectedAnnouncement.link_url)" target="_blank" rel="noopener noreferrer" class="btn btn-primary">查看詳情</a>
          </p>
          <div class="announcement-tags">
            <span v-for="tag in selectedAnnouncement.tags || []" :key="tag" class="tag">{{ tag }}</span>
          </div>
        </div>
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
    loading() {
      return this.status === 'loading'
    },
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
