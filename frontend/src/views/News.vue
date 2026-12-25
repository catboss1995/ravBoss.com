<style lang="scss" scoped>
@use "../styles/news.scss" as *;
</style>

<template>
  <div class="scene journal">
    <div class="book leather">
      <div class="pages">
        <!-- 左頁：書名與目錄 -->
        <div class="page page-left">
          <h1>冒險日誌</h1>
          <p class="page-en">Adventure Journal</p>
          <svg class="compass" viewBox="0 0 200 200" aria-hidden="true">
            <g fill="none" stroke="currentColor" stroke-width="1.2">
              <circle cx="100" cy="100" r="78" /><circle cx="100" cy="100" r="72" stroke-dasharray="2 5.54" stroke-width="5" /><circle cx="100" cy="100" r="40" />
              <path d="M100 100 145 55M100 100l45 45M100 100l-45 45M100 100 55 55" />
            </g>
            <path d="M100 8l13 79 79 13-79 13-13 79-13-79-79-13 79-13z" fill="none" stroke="currentColor" stroke-width="1.6" />
            <path d="M100 8v92l13-13zM192 100h-92l13 13zM100 192v-92l-13 13zM8 100h92l-13-13z" fill="currentColor" />
          </svg>
          <p class="page-lede">記錄每一次精彩的冒險旅程</p>
          <div class="contents" role="group" aria-label="依分類篩選">
            <button type="button" :aria-pressed="selectedCategory === ''" :class="['chapter', { active: selectedCategory === '' }]" @click="selectedCategory = ''">
              <span>全部</span><i aria-hidden="true"></i><span>{{ posts.length }}</span>
            </button>
            <button
              v-for="c in categories"
              :key="c"
              type="button"
              :aria-pressed="selectedCategory === c"
              :class="['chapter', { active: selectedCategory === c }]"
              @click="selectedCategory = c"
            >
              <span>{{ c }}</span><i aria-hidden="true"></i><span>{{ countOf(c) }}</span>
            </button>
          </div>
        </div>

        <!-- 右頁：日誌內容 -->
        <div class="page page-right">
          <ContentState
            v-if="status !== 'ok'"
            class="blank-page"
            :status="status"
            :retry="fetchPosts"
            icon="fa-feather"
            empty-title="還沒有日誌"
            empty-text="第一篇冒險日誌正在寫，敬請期待。"
          />

          <template v-else>
            <h2 class="page-heading">{{ selectedCategory || '最新文章' }}</h2>

            <!-- 精選文章 -->
            <div
              v-if="featuredPost && selectedCategory === '' && currentPage === 1"
              class="featured-post"
              tabindex="0"
              @click="openPost(featuredPost)"
              @keydown.enter="openPost(featuredPost)"
            >
              <img v-if="coverOf(featuredPost)" :src="coverOf(featuredPost, 1400)" alt="精選文章封面" class="featured-image">
              <p class="entry-meta">
                <span class="featured-mark">精選</span>
                <time :datetime="featuredPost.published_at">{{ formatDate(featuredPost.published_at) }}</time>
                <span v-if="featuredPost.category">{{ featuredPost.category }}</span>
              </p>
              <h3>{{ featuredPost.title }}</h3>
              <p>{{ getExcerpt(featuredPost) }}</p>
            </div>

            <p v-if="filteredPosts.length === 0 && !(featuredPost && selectedCategory === '')" class="no-posts">這個分類還沒有任何冒險故事，敬請期待！</p>

            <article
              v-for="post in paginatedPosts"
              :key="post.id"
              class="post-card"
              tabindex="0"
              @click="openPost(post)"
              @keydown.enter="openPost(post)"
            >
              <img v-if="coverOf(post)" :src="coverOf(post)" alt="文章封面" class="post-image" loading="lazy">
              <div>
                <p class="entry-meta">
                  <time :datetime="post.published_at">{{ formatDate(post.published_at) }}</time>
                  <span v-if="post.category">{{ post.category }}</span>
                </p>
                <h3>{{ post.title }}</h3>
                <p>{{ getExcerpt(post) }}</p>
                <p v-if="post.tags && post.tags.length" class="tag-list">
                  <span v-for="tag in post.tags.slice(0, 2)" :key="tag">#{{ tag }}</span>
                </p>
              </div>
            </article>

            <nav v-if="totalPages > 1" class="pagination" aria-label="日誌分頁">
              <button type="button" :disabled="currentPage === 1" @click="currentPage--">← 上一頁</button>
              <button
                v-for="page in visiblePages"
                :key="page"
                type="button"
                :class="{ active: currentPage === page }"
                :aria-current="currentPage === page ? 'page' : undefined"
                @click="currentPage = page"
              >{{ page }}</button>
              <button type="button" :disabled="currentPage === totalPages" @click="currentPage++">下一頁 →</button>
            </nav>
          </template>
        </div>
      </div>
      <span class="ribbon" aria-hidden="true"></span>
    </div>

    <!-- 文章詳情彈窗 -->
    <div v-if="selectedPost" class="post-modal" role="dialog" aria-modal="true" :aria-label="selectedPost.title" @click.self="closePost">
      <div class="post-modal-content paper">
        <button type="button" @click="closePost" class="close-btn" aria-label="關閉">×</button>

        <img v-if="coverOf(selectedPost)" :src="coverOf(selectedPost, 1400)" alt="文章封面" class="modal-image">

        <div class="modal-header">
          <span v-if="selectedPost.category" class="post-category" :class="categoryClass(selectedPost.category)">
            {{ selectedPost.category }}
          </span>
          <time class="post-date" :datetime="selectedPost.published_at">{{ formatDate(selectedPost.published_at) }}</time>
        </div>

        <h2 class="modal-title">{{ selectedPost.title }}</h2>

        <div class="post-meta">
          <img :src="authorAvatar" alt="作者頭像" class="author-avatar">
          <span>{{ author }}</span>
        </div>

        <div class="tag-list" v-if="selectedPost.tags && selectedPost.tags.length">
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
      postsPerPage: 5,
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
    coverOf(post, width = 640) {
      return mediaUrl(post.cover_path, width)
    },
    countOf(category) {
      return this.posts.filter((p) => p.category === category).length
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
