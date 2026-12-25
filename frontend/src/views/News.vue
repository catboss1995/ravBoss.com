<style lang="scss" scoped>
@use "../styles/news.scss" as *;

.pre-line {
  white-space: pre-line;
}

.news-state {
  background: rgba(255, 255, 255, 0.92);
  border-radius: 15px;
  box-shadow: 0 5px 20px rgba(0, 0, 0, 0.08);
}

.no-posts-icon i {
  font-size: inherit;
}
</style>

<template>
  <div class="news-container">
    <div class="hero-section">
      <h1 class="hero-title">冒險日誌 Adventure Journal</h1>
      <p class="hero-subtitle">記錄每一次精彩的冒險旅程</p>
    </div>

    <!-- 分類篩選 -->
    <div class="filter-section">
      <div class="filter-tabs" role="group" aria-label="依分類篩選">
        <button
          type="button"
          @click="selectedCategory = ''"
          :aria-pressed="selectedCategory === ''"
          :class="['filter-tab', { active: selectedCategory === '' }]"
        >
          全部
        </button>
        <button
          v-for="c in categories"
          :key="c"
          type="button"
          @click="selectedCategory = c"
          :aria-pressed="selectedCategory === c"
          :class="['filter-tab', { active: selectedCategory === c }]"
        >
          {{ c }}
        </button>
      </div>
    </div>

    <!-- 載入狀態 -->
    <div v-if="loading" class="loading-container">
      <div class="loading-spinner"></div>
      <p>正在召喚冒險日誌...</p>
    </div>

    <!-- 文章列表 -->
    <div v-else class="posts-section">
      <ContentState
        v-if="status !== 'ok'"
        class="news-state"
        :status="status"
        :retry="fetchPosts"
        icon="fa-scroll"
        empty-title="還沒有日誌"
        empty-text="第一篇冒險日誌正在寫，敬請期待。"
      />

      <template v-else>
        <!-- 精選文章 -->
        <div
          v-if="featuredPost && selectedCategory === ''"
          class="featured-post"
          tabindex="0"
          @click="openPost(featuredPost)"
          @keydown.enter="openPost(featuredPost)"
        >
          <img v-if="coverOf(featuredPost)" :src="coverOf(featuredPost)" alt="精選文章封面" class="featured-image">
          <div class="featured-content">
            <span v-if="featuredPost.category" class="post-category" :class="categoryClass(featuredPost.category)">
              {{ featuredPost.category }}
            </span>
            <h2 class="featured-title">{{ featuredPost.title }}</h2>
            <p class="featured-excerpt">{{ getExcerpt(featuredPost) }}</p>
            <div class="post-meta">
              <img :src="authorAvatar" alt="作者頭像" class="author-avatar">
              <span>{{ author }}</span>
              <span style="margin: 0 10px;">•</span>
              <time :datetime="featuredPost.published_at">{{ formatDate(featuredPost.published_at) }}</time>
            </div>
          </div>
        </div>

        <h2 v-if="selectedCategory === ''" class="blog-section-title">最新文章</h2>
        <h2 v-else class="blog-section-title">{{ selectedCategory }}</h2>

        <div v-if="filteredPosts.length === 0" class="no-posts">
          <div class="no-posts-icon">
            <i class="fas fa-scroll" aria-hidden="true"></i>
          </div>
          <h3>暫無冒險記錄</h3>
          <p>這個分類還沒有任何冒險故事，敬請期待！</p>
        </div>

        <div v-else class="posts-grid">
          <article
            v-for="post in paginatedPosts"
            :key="post.id"
            class="post-card"
            tabindex="0"
            @click="openPost(post)"
            @keydown.enter="openPost(post)"
          >
            <img v-if="coverOf(post)" :src="coverOf(post)" alt="文章封面" class="post-image" loading="lazy">

            <div class="post-header">
              <span v-if="post.category" class="post-category" :class="categoryClass(post.category)">
                {{ post.category }}
              </span>
              <time class="post-date" :datetime="post.published_at">{{ formatDate(post.published_at) }}</time>
            </div>

            <h2 class="post-title">{{ post.title }}</h2>

            <p class="post-excerpt">{{ getExcerpt(post) }}</p>

            <div class="tag-list" v-if="post.tags && post.tags.length">
              <span v-for="(tag, index) in post.tags.slice(0, 2)" :key="index" class="tag">
                #{{ tag }}
              </span>
            </div>

            <div class="post-footer">
              <div class="post-meta">
                <img :src="authorAvatar" alt="作者頭像" class="author-avatar">
                <span>{{ author }}</span>
              </div>
              <span class="read-more">閱讀更多 →</span>
            </div>
          </article>
        </div>

        <!-- 分頁控制 -->
        <div v-if="totalPages > 1" class="pagination">
          <button
            type="button"
            @click="currentPage = Math.max(1, currentPage - 1)"
            :disabled="currentPage === 1"
            class="pagination-btn"
          >
            ← 上一頁
          </button>

          <div class="pagination-numbers">
            <button
              v-for="page in visiblePages"
              :key="page"
              type="button"
              @click="currentPage = page"
              :class="['pagination-number', { active: currentPage === page }]"
            >
              {{ page }}
            </button>
          </div>

          <button
            type="button"
            @click="currentPage = Math.min(totalPages, currentPage + 1)"
            :disabled="currentPage === totalPages"
            class="pagination-btn"
          >
            下一頁 →
          </button>
        </div>
      </template>
    </div>

    <!-- 文章詳情彈窗 -->
    <div v-if="selectedPost" class="post-modal" role="dialog" aria-modal="true" :aria-label="selectedPost.title" @click.self="closePost">
      <div class="post-modal-content">
        <button type="button" @click="closePost" class="close-btn" aria-label="關閉">×</button>

        <img v-if="coverOf(selectedPost)" :src="coverOf(selectedPost)" alt="文章封面" class="modal-image">

        <div class="modal-header">
          <span v-if="selectedPost.category" class="post-category" :class="categoryClass(selectedPost.category)">
            {{ selectedPost.category }}
          </span>
          <time class="post-date" :datetime="selectedPost.published_at">{{ formatDate(selectedPost.published_at) }}</time>
        </div>

        <h1 class="modal-title">{{ selectedPost.title }}</h1>

        <div class="post-meta" style="padding: 0 2rem;">
          <img :src="authorAvatar" alt="作者頭像" class="author-avatar">
          <span>{{ author }}</span>
        </div>

        <div class="tag-list" style="padding: 0 2rem;" v-if="selectedPost.tags && selectedPost.tags.length">
          <span v-for="(tag, index) in selectedPost.tags" :key="index" class="tag">
            #{{ tag }}
          </span>
        </div>

        <!-- 內文是純文字，不用 v-html，避免把資料庫內容當 HTML 執行 -->
        <div class="modal-content">
          <p v-for="(p, i) in paragraphs(selectedPost.body)" :key="i" class="pre-line">{{ p }}</p>
        </div>

        <div class="modal-footer">
          <span class="post-author">作者：{{ author }}</span>
        </div>

        <div class="related-posts" v-if="relatedPosts.length">
          <h3 class="related-title">相關文章</h3>
          <div class="related-list">
            <div
              v-for="post in relatedPosts"
              :key="post.id"
              class="related-item"
              tabindex="0"
              @click.stop="openPost(post)"
              @keydown.enter.stop="openPost(post)"
            >
              <h4 class="related-item-title">{{ post.title }}</h4>
              <time class="post-date" :datetime="post.published_at">{{ formatDate(post.published_at) }}</time>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import ContentState from '../components/ContentState.vue'
import { listPosts, mediaUrl, formatDate, paragraphs } from '../services/content'
import { withDefaults } from '../services/categories'
import authorAvatar from '../assets/me-sm.webp'

// 原版的分類頁籤（對應 news.scss 的 category-adventure／news／guide 顏色）
const CATEGORY_CLASSES = { 冒險故事: 'category-adventure', 最新消息: 'category-news', 攻略指南: 'category-guide' }

export default {
  name: 'News',
  components: { ContentState },
  data() {
    return {
      posts: [],
      status: 'loading',
      selectedCategory: '',
      selectedPost: null,
      currentPage: 1,
      postsPerPage: 9,
      author: 'RavBoss',
      authorAvatar
    }
  },
  computed: {
    loading() {
      return this.status === 'loading'
    },
    categories() {
      return withDefaults(Object.keys(CATEGORY_CLASSES), this.posts.map((p) => p.category))
    },
    filteredPosts() {
      if (!this.selectedCategory) {
        return this.posts.filter(post => post.id !== (this.featuredPost?.id ?? -1))
      }
      return this.posts.filter(post => post.category === this.selectedCategory)
    },

    // 後台勾「精選」的第一篇
    featuredPost() {
      return this.posts.find(post => post.is_featured)
    },

    totalPages() {
      return Math.ceil(this.filteredPosts.length / this.postsPerPage)
    },

    paginatedPosts() {
      const start = (this.currentPage - 1) * this.postsPerPage
      return this.filteredPosts.slice(start, start + this.postsPerPage)
    },

    visiblePages() {
      const pages = []
      const start = Math.max(1, this.currentPage - 2)
      const end = Math.min(this.totalPages, this.currentPage + 2)
      for (let i = start; i <= end; i++) pages.push(i)
      return pages
    },

    relatedPosts() {
      if (!this.selectedPost) return []
      const sp = this.selectedPost
      return this.posts
        .filter(post =>
          post.id !== sp.id &&
          ((sp.category && post.category === sp.category) ||
            (post.tags || []).some(tag => (sp.tags || []).includes(tag)))
        )
        .slice(0, 3)
    }
  },
  watch: {
    selectedCategory() {
      this.currentPage = 1
    }
  },
  async mounted() {
    await this.fetchPosts()
    document.addEventListener('keydown', this.handleKeydown)
  },
  beforeUnmount() {
    document.body.style.overflow = ''
    document.removeEventListener('keydown', this.handleKeydown)
  },
  methods: {
    formatDate,
    paragraphs,
    async fetchPosts() {
      this.status = 'loading'
      const r = await listPosts()
      this.posts = r.items
      this.status = r.status
    },
    coverOf(post) {
      return mediaUrl(post.cover_path)
    },
    categoryClass(category) {
      return CATEGORY_CLASSES[category] || ''
    },
    getExcerpt(post) {
      const text = post.excerpt || post.body || ''
      return text.length > 120 ? text.substring(0, 120) + '...' : text
    },
    openPost(post) {
      this.selectedPost = post
      document.body.style.overflow = 'hidden'
    },
    closePost() {
      this.selectedPost = null
      document.body.style.overflow = ''
    },
    handleKeydown(e) {
      if (e.key === 'Escape' && this.selectedPost) this.closePost()
    }
  }
}
</script>
