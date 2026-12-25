<style lang="scss" scoped>
@use "../styles/work-detail.scss" as *;
</style>

<template>
  <div class="page-container">
    <div v-if="loading" class="loading">
      <div class="spinner"></div>
      <p>載入中...</p>
    </div>

    <div v-else-if="work" class="work-detail">
      <div class="navigation-header">
        <button @click="goBack" class="btn back-btn">← 返回作品集</button>
        <div class="work-header-center">
          <h1 class="page-title">{{ work.title }}</h1>
          <div class="work-meta">
            <span class="work-category" v-if="work.category">{{ work.category }}</span>
            <span class="work-date" v-if="work.date">{{ work.date }}</span>
          </div>
        </div>
        <div class="work-navigation">
          <button @click="goPrevious" :disabled="!hasPrevious" class="btn nav-btn">← 上一張</button>
          <span class="work-counter" v-if="totalWorks">{{ currentIndex + 1 }} / {{ totalWorks }}</span>
          <button @click="goNext" :disabled="!hasNext" class="btn nav-btn">下一張 →</button>
        </div>
      </div>

      <div class="work-content">
        <div class="work-image">
          <img
            v-if="work.image && !mainBroken"
            :src="work.preview"
            :alt="work.title"
            :width="work.size[0]"
            :height="work.size[1]"
            fetchpriority="high"
            @click="openLightbox(work.image, work.title)"
            @error="mainBroken = true"
            class="main-image"
          />
          <div v-else class="placeholder-image">
            <p>{{ work.title }}</p>
          </div>
        </div>

        <div class="work-info">
          <template v-if="work.description">
            <h3>作品描述</h3>
            <p class="work-description">{{ work.description }}</p>
          </template>

          <h3>技術規格</h3>
          <ul class="work-specs">
            <li v-if="work.dimensions"><strong>尺寸:</strong> {{ work.dimensions }}</li>
            <li v-if="work.software"><strong>軟體:</strong> {{ work.software }}</li>
            <li v-if="work.duration"><strong>完成時間:</strong> {{ work.duration }}</li>
            <li v-if="work.license"><strong>授權:</strong> {{ work.license }}</li>
          </ul>

          <template v-if="work.process">
            <h3>創作過程</h3>
            <p class="work-process">{{ work.process }}</p>
          </template>
        </div>
      </div>

      <div class="work-gallery" v-if="work.gallery && work.gallery.length > 0">
        <h3>相關圖片與影片</h3>
        <div class="gallery-container">
          <button
            v-if="work.gallery.length > visibleItems"
            @click="scrollGallery(-1)"
            :disabled="currentSlide === 0"
            class="gallery-nav-btn gallery-prev"
            aria-label="上一張"
          >
            ←
          </button>

          <div class="gallery-wrapper" ref="galleryWrapper">
            <div
              class="gallery-slider"
              :style="{ transform: `translateX(-${currentSlide * slideWidth}px)` }"
            >
              <div v-for="(item, index) in work.gallery" :key="index" class="gallery-item">
                <!-- YouTube 影片 -->
                <div v-if="item.type === 'youtube'" class="youtube-container">
                  <iframe
                    :src="item.embed"
                    :title="item.title || `${work.title} 影片`"
                    frameborder="0"
                    loading="lazy"
                    allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowfullscreen
                    class="youtube-iframe"
                  ></iframe>
                </div>

                <!-- 一般圖片 -->
                <img
                  v-else
                  :src="item.thumb"
                  :alt="item.title || `圖片 ${index + 1}`"
                  @click="openLightbox(item.url, item.title || `圖片 ${index + 1}`)"
                  class="gallery-image"
                />
              </div>
            </div>
          </div>

          <button
            v-if="work.gallery.length > visibleItems"
            @click="scrollGallery(1)"
            :disabled="currentSlide >= maxSlide"
            class="gallery-nav-btn gallery-next"
            aria-label="下一張"
          >
            →
          </button>
        </div>

        <!-- 指示器 -->
        <div v-if="work.gallery.length > visibleItems" class="gallery-indicators">
          <span
            v-for="n in Math.ceil(work.gallery.length / visibleItems)"
            :key="n"
            @click="goToSlide(n - 1)"
            :class="{ active: Math.floor(currentSlide / visibleItems) === n - 1 }"
            class="indicator"
          ></span>
        </div>
      </div>

      <div class="work-actions">
        <router-link to="/commission" class="btn btn-primary">聯絡委託</router-link>
        <button class="btn" @click="share">{{ copied ? '已複製連結' : '分享作品' }}</button>
      </div>
    </div>

    <div v-else-if="status === 'notfound'" class="error-message">
      <h2>找不到作品</h2>
      <p>抱歉，您查找的作品不存在，或還沒上架。</p>
      <button @click="goBack" class="btn">返回作品集</button>
    </div>

    <ContentState
      v-else
      :status="status"
      :retry="load"
      icon="fa-image"
      empty-title="作品整理中"
      empty-text="作品正在確認授權後上架，敬請期待。"
    />

    <!-- 燈箱效果 -->
    <div v-if="lightbox.show" class="lightbox-overlay" @click="closeLightbox">
      <div class="lightbox-container" role="dialog" aria-modal="true" :aria-label="lightbox.title" @click.stop>
        <button @click="closeLightbox" class="lightbox-close" aria-label="關閉">×</button>

        <!-- 左導航按鈕 -->
        <button
          v-if="lightbox.images.length > 1"
          @click="previousLightboxImage"
          :disabled="lightbox.currentIndex === 0"
          class="lightbox-nav-btn lightbox-prev"
          aria-label="上一張"
        >
          ←
        </button>

        <!-- 主圖片 -->
        <FullImage :src="lightbox.image" :preview="smallOf(work, lightbox.image, 'preview')" :alt="lightbox.title" class="lightbox-image" />

        <!-- 右導航按鈕 -->
        <button
          v-if="lightbox.images.length > 1"
          @click="nextLightboxImage"
          :disabled="lightbox.currentIndex === lightbox.images.length - 1"
          class="lightbox-nav-btn lightbox-next"
          aria-label="下一張"
        >
          →
        </button>

        <!-- 標題和計數器 -->
        <div class="lightbox-info">
          <div class="lightbox-title">{{ lightbox.title }}</div>
          <div v-if="lightbox.images.length > 1" class="lightbox-counter">
            {{ lightbox.currentIndex + 1 }} / {{ lightbox.images.length }}
          </div>
        </div>

        <!-- 縮圖導航 -->
        <div v-if="lightbox.images.length > 1" class="lightbox-thumbnails">
          <img
            v-for="(img, index) in lightbox.images"
            :key="index"
            :src="smallOf(work, img.url, 'thumb')"
            :alt="img.title"
            @click="goToLightboxImage(index)"
            :class="{ active: index === lightbox.currentIndex }"
            class="lightbox-thumbnail"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import ContentState from '../components/ContentState.vue'
import { getWork, listWorks } from '../services/content'
import FullImage from '../components/FullImage.vue'
import { toPortfolioWork, smallOf } from '../services/portfolio'
import { setPageMeta } from '../seo'

export default {
  name: 'WorkDetail',
  components: { ContentState, FullImage },
  data() {
    return {
      work: null,
      status: 'loading',
      works: [], // 所有已上架作品（上一張／下一張用）
      mainBroken: false,
      copied: false,
      lightbox: {
        show: false,
        image: '',
        title: '',
        currentIndex: 0,
        images: []
      },
      // 畫廊滑動相關
      currentSlide: 0,
      visibleItems: 3, // 一次顯示的項目數量
      slideWidth: 250 // 每個項目的寬度 + 間距
    }
  },
  computed: {
    loading() {
      return this.status === 'loading'
    },
    currentIndex() {
      return this.work ? Math.max(0, this.works.findIndex((w) => w.id == this.work.id)) : 0
    },
    totalWorks() {
      return this.works.length
    },
    hasPrevious() {
      return this.totalWorks > 0 && this.currentIndex > 0
    },
    hasNext() {
      return this.currentIndex < this.totalWorks - 1
    },
    maxSlide() {
      if (!this.work || !this.work.gallery) return 0
      return Math.max(0, this.work.gallery.length - this.visibleItems)
    }
  },
  async mounted() {
    await this.load()
    // 初始化滑動設置
    this.updateVisibleItems()
    window.addEventListener('resize', this.updateVisibleItems)
  },
  watch: {
    '$route.params.id'(id) {
      if (id) this.load()
    }
  },
  beforeUnmount() {
    document.removeEventListener('keydown', this.handleKeydown)
    document.body.style.overflow = ''
    window.removeEventListener('resize', this.updateVisibleItems)
  },
  methods: {
    smallOf,
    async load() {
      this.status = 'loading'
      this.mainBroken = false
      this.currentSlide = 0
      const id = Number(this.$route.params.id)
      if (!Number.isInteger(id) || id <= 0) {
        this.work = null
        this.status = 'notfound'
        return
      }
      const [r, list] = await Promise.all([getWork(id), this.works.length ? null : listWorks()])
      if (list && list.status === 'ok') this.works = list.items.map((w) => ({ id: w.id, title: w.title }))
      this.work = r.item ? toPortfolioWork(r.item) : null
      this.status = r.status
      if (this.work) {
        setPageMeta({ title: this.work.title, description: this.work.description })
      }
    },
    goBack() {
      this.$router.push('/portfolio')
    },
    goPrevious() {
      if (this.hasPrevious) this.$router.push(`/work/${this.works[this.currentIndex - 1].id}`)
    },
    goNext() {
      if (this.hasNext) this.$router.push(`/work/${this.works[this.currentIndex + 1].id}`)
    },
    async share() {
      const link = window.location.href
      try {
        await navigator.clipboard.writeText(link)
        this.copied = true
        setTimeout(() => (this.copied = false), 2000)
      } catch {
        window.prompt('複製這個連結：', link)
      }
    },
    openLightbox(imageUrl, title) {
      // 收集所有圖片（包括主圖和相關圖片，排除 YouTube 影片）
      const allImages = []
      if (this.work.image) allImages.push({ url: this.work.image, title: this.work.title })
      ;(this.work.gallery || []).forEach((item, i) => {
        if (item.type === 'image') allImages.push({ url: item.url, title: item.title || `圖片 ${i + 1}` })
      })

      let currentIndex = allImages.findIndex((img) => img.url === imageUrl)
      if (currentIndex === -1) currentIndex = 0

      this.lightbox = {
        show: true,
        image: imageUrl,
        title,
        currentIndex,
        images: allImages
      }
      document.body.style.overflow = 'hidden' // 防止背景滾動
      document.addEventListener('keydown', this.handleKeydown)
    },
    closeLightbox() {
      this.lightbox.show = false
      document.body.style.overflow = '' // 恢復滾動
      document.removeEventListener('keydown', this.handleKeydown)
    },
    handleKeydown(event) {
      if (event.key === 'Escape') {
        this.closeLightbox()
      } else if (event.key === 'ArrowLeft') {
        this.previousLightboxImage()
      } else if (event.key === 'ArrowRight') {
        this.nextLightboxImage()
      }
    },
    previousLightboxImage() {
      if (this.lightbox.currentIndex > 0) {
        this.lightbox.currentIndex--
        this.updateLightboxImage()
      }
    },
    nextLightboxImage() {
      if (this.lightbox.currentIndex < this.lightbox.images.length - 1) {
        this.lightbox.currentIndex++
        this.updateLightboxImage()
      }
    },
    goToLightboxImage(index) {
      this.lightbox.currentIndex = index
      this.updateLightboxImage()
    },
    updateLightboxImage() {
      const currentImage = this.lightbox.images[this.lightbox.currentIndex]
      if (currentImage) {
        this.lightbox.image = currentImage.url
        this.lightbox.title = currentImage.title
      }
    },
    scrollGallery(direction) {
      const newSlide = this.currentSlide + direction
      if (newSlide >= 0 && newSlide <= this.maxSlide) {
        this.currentSlide = newSlide
      }
    },
    goToSlide(slideIndex) {
      const targetSlide = slideIndex * this.visibleItems
      if (targetSlide <= this.maxSlide) {
        this.currentSlide = targetSlide
      }
    },
    updateVisibleItems() {
      // 根據螢幕大小調整可見項目數量
      if (window.innerWidth <= 480) {
        this.visibleItems = 1
        this.slideWidth = window.innerWidth - 40 // 考慮 padding
      } else if (window.innerWidth <= 768) {
        this.visibleItems = 2
        this.slideWidth = (window.innerWidth - 60) / 2
      } else {
        this.visibleItems = 3
        this.slideWidth = 250
      }
      // 重置滑動位置
      this.currentSlide = Math.min(this.currentSlide, this.maxSlide)
    }
  }
}
</script>
