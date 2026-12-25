<style lang="scss" scoped>
@use "../styles/portfolio.scss" as *;
</style>

<template>
  <div class="page-container">
    <h1 class="page-title">冒險相簿 Portfolio</h1>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>

      <p>載入中...</p>
    </div>

    <ContentState
      v-else-if="status !== 'ok'"
      :status="status"
      :retry="reload"
      icon="fa-images"
      empty-title="作品整理中"
      empty-text="作品正在一張張確認授權後上架，敬請期待。"
    />

    <div v-else>
      <div class="portfolio-filters" role="group" aria-label="依分類篩選">
        <div
          v-for="category in categories"
          :key="category.name"
          @click="filterByCategory(category.name)"
          @keydown.enter.prevent="filterByCategory(category.name)"
          @keydown.space.prevent="filterByCategory(category.name)"
          :class="['filter-card', selectedCategory === category.name ? 'active' : '']"
          role="button"
          tabindex="0"
          :aria-pressed="selectedCategory === category.name"
        >
          <!-- 這裡放分類圖片 -->
          <div class="filter-image">
            <img
              v-if="categoryImage(category)"
              :src="categoryImage(category)"
              :alt="category.name"
              class="category-img"
              decoding="async"
              @error="handleCategoryImageError(category)"
            />
            <div v-else class="category-img category-fallback" :style="{ background: gradientFor(category.name) }"></div>
            <!-- 分類名稱覆蓋在圖片上 -->
            <div class="filter-label">
              {{ category.name }}
            </div>
          </div>
        </div>
      </div>

      <div ref="masonryGrid" class="portfolio-grid masonry-grid">
        <div class="masonry-sizer" aria-hidden="true"></div>
        <!-- 全部作品一直留在頁面上，切分類只切顯示：圖片不必重新載入，版面不會抖 -->
        <div
          v-for="work in works"
          v-show="isShown(work)"
          :key="work.id"
          :class="['portfolio-item card masonry-item', { 'is-off': !isShown(work) }]"
          role="button"
          tabindex="0"
          :aria-label="work.title"
          @click="goToWorkDetail(work.id)"
          @keydown.enter.prevent="goToWorkDetail(work.id)"
        >
          <div class="portfolio-image">
            <img
              v-if="work.image && !brokenWork[work.id]"
              :src="work.thumb"
              :alt="work.title"
              :width="work.size[0]"
              :height="work.size[1]"
              :loading="work.size[0] ? 'lazy' : 'eager'"
              decoding="async"
              class="work-image"
              @error="handleImageError(work)"
              @load="handleImageLoad"
            >
            <div
              v-else
              class="placeholder-image"
              :style="{
                height: placeholderHeight(work.id) + 'px',
                background: gradientFor(work.title)
              }"
            >
              <p>{{ work.title }}</p>
            </div>

            <div class="portfolio-info">
              <h3 class="card-title">{{ work.title }}</h3>
              <p class="portfolio-category">{{ work.category }}</p>
              <p class="portfolio-description">{{ work.description }}</p>
            </div>
          </div>
        </div>
      </div>

      <p v-if="filteredWorks.length === 0" class="portfolio-empty">這個分類還沒有上架的作品。</p>
    </div>

    <!-- 作品詳情 Modal -->
    <div v-if="showWorkModal" class="work-modal-overlay" @click="closeWorkModal">
      <div class="work-modal-container" role="dialog" aria-modal="true" :aria-label="selectedWork && selectedWork.title" @click.stop>
        <div class="work-modal-header">
          <button @click="closeWorkModal" class="modal-close" aria-label="關閉">×</button>

          <div class="work-navigation">
            <button @click="goPreviousWork" :disabled="!hasPrevious" class="btn nav-btn">← 上一張</button>
            <span class="work-counter">{{ currentWorkIndex + 1 }} / {{ allWorks.length }}</span>
            <button @click="goNextWork" :disabled="!hasNext" class="btn nav-btn">下一張 →</button>
          </div>
        </div>

        <div class="work-modal-content" v-if="selectedWork">
          <div class="work-modal-left">
            <!-- 主圖片 -->
            <div class="work-image-section">
              <img
                v-if="selectedWork.image"
                :src="selectedWork.preview"
                :alt="selectedWork.title"
                @click="openLightbox(selectedWork.image, selectedWork.title)"
                class="main-image"
              />
              <div v-else class="placeholder-image">
                <p>{{ selectedWork.title }}</p>
              </div>
            </div>

            <!-- 相關圖片畫廊 -->
            <div class="work-gallery" v-if="selectedWork.gallery && selectedWork.gallery.length > 0">
              <h3>相關圖片與影片</h3>
              <div class="gallery-container">
                <button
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
                    <div
                      v-for="(item, index) in selectedWork.gallery"
                      :key="index"
                      class="gallery-item"
                    >
                      <img
                        v-if="item.type === 'image'"
                        :src="item.thumb"
                        :alt="item.title || `${selectedWork.title} - 相關圖片`"
                        @click="openLightbox(item.url, item.title || `${selectedWork.title} - 相關圖片`)"
                        class="gallery-image"
                      />
                      <div v-else-if="item.type === 'youtube'" class="youtube-container">
                        <iframe
                          :src="item.embed"
                          :title="item.title || `${selectedWork.title} 影片`"
                          class="youtube-iframe"
                          frameborder="0"
                          loading="lazy"
                          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowfullscreen
                        ></iframe>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  @click="scrollGallery(1)"
                  :disabled="currentSlide >= maxSlide"
                  class="gallery-nav-btn gallery-next"
                  aria-label="下一張"
                >
                  →
                </button>
              </div>

              <!-- 指示器 -->
              <div v-if="selectedWork.gallery.length > visibleItems" class="gallery-indicators">
                <span
                  v-for="slideIndex in Math.ceil((selectedWork.gallery.length - visibleItems + 1))"
                  :key="slideIndex"
                  @click="goToSlide(slideIndex - 1)"
                  :class="['indicator', currentSlide === (slideIndex - 1) * visibleItems ? 'active' : '']"
                ></span>
              </div>
            </div>
          </div>

          <div class="work-modal-right">
            <div class="work-info-section">
              <h1 class="work-title">{{ selectedWork.title }}</h1>
              <div class="work-meta">
                <span class="work-category" v-if="selectedWork.category">{{ selectedWork.category }}</span>
                <span class="work-date" v-if="selectedWork.date">{{ selectedWork.date }}</span>
              </div>

              <template v-if="selectedWork.description">
                <h3>作品描述</h3>
                <p class="work-description">{{ selectedWork.description }}</p>
              </template>

              <h3>技術規格</h3>
              <ul class="work-specs">
                <li v-if="selectedWork.dimensions"><strong>尺寸：</strong>{{ selectedWork.dimensions }}</li>
                <li v-if="selectedWork.software"><strong>軟體：</strong>{{ selectedWork.software }}</li>
                <li v-if="selectedWork.date"><strong>完成日期：</strong>{{ selectedWork.date }}</li>
                <li v-if="selectedWork.duration"><strong>製作時間：</strong>{{ selectedWork.duration }}</li>
                <li v-if="selectedWork.license"><strong>授權：</strong>{{ selectedWork.license }}</li>
              </ul>

              <template v-if="selectedWork.process">
                <h3>創作過程</h3>
                <p class="work-process">{{ selectedWork.process }}</p>
              </template>

              <div class="work-actions">
                <button class="btn btn-primary" @click="copyWorkDetails">聯絡委託</button>
                <button class="btn" @click="copyShareLink">{{ copied ? '已複製連結' : '分享作品' }}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 燈箱效果 -->
    <div v-if="lightbox.show" class="lightbox-overlay" @click="closeLightbox">
      <div class="lightbox-container" role="dialog" aria-modal="true" :aria-label="lightbox.title" @click.stop>
        <button @click="closeLightbox" class="lightbox-close" aria-label="關閉">×</button>

        <!-- 左導航按鈕 -->
        <button
          v-if="lightbox.images.length > 1"
          @click="previousLightboxImage"
          class="lightbox-nav-btn lightbox-prev"
          aria-label="上一張"
        >
          ←
        </button>

        <!-- 主圖片 -->
        <FullImage :src="lightbox.image" :preview="smallOf(selectedWork, lightbox.image, 'preview')" :alt="lightbox.title" class="lightbox-image" />

        <!-- 右導航按鈕 -->
        <button
          v-if="lightbox.images.length > 1"
          @click="nextLightboxImage"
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
            v-for="(image, index) in lightbox.images"
            :key="index"
            :src="smallOf(selectedWork, image.url, 'thumb')"
            :alt="image.title"
            @click="goToLightboxImage(index)"
            :class="['lightbox-thumbnail', lightbox.currentIndex === index ? 'active' : '']"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import Masonry from "masonry-layout";
import ContentState from "../components/ContentState.vue";
import { listWorks, listPortfolioCategories } from "../services/content";
import FullImage from "../components/FullImage.vue";
import { toPortfolioWork, buildCategories, gradientFor, smallOf } from "../services/portfolio";

export default {
  name: "Portfolio",
  components: { ContentState, FullImage },
  data() {
    return {
      works: [],
      status: "loading",
      selectedCategory: "全部",
      categoryRows: null,
      brokenCategory: {},
      brokenWork: {},
      masonry: null,
      // Modal 相關狀態
      showWorkModal: false,
      selectedWork: null,
      allWorks: [], // 用於導航的完整作品列表
      currentWorkIndex: 0, // 當前作品在列表中的索引
      copied: false,
      // 燈箱相關狀態
      lightbox: {
        show: false,
        image: '',
        title: '',
        currentIndex: 0,
        images: []
      },
      // 畫廊滑動相關
      currentSlide: 0,
      visibleItems: 3,
      slideWidth: 250
    };
  },
  computed: {
    loading() {
      return this.status === "loading";
    },
    // 分類圖卡：沿用原本的「全部、場景插畫、人物插畫、手繪、隨筆/塗鴉/梗圖」，
    // 後台「相簿分類」有設定就用後台的；作品有其他分類時自動補在後面
    categories() {
      return buildCategories(this.categoryRows, this.works);
    },
    filteredWorks() {
      if (this.selectedCategory === "全部") {
        return this.works;
      }
      return this.works.filter(this.isShown);
    },
    // Modal 導航相關
    hasPrevious() {
      return this.currentWorkIndex > 0;
    },
    hasNext() {
      return this.currentWorkIndex < this.allWorks.length - 1;
    },
    maxSlide() {
      if (!this.selectedWork || !this.selectedWork.gallery) return 0;
      return Math.max(0, this.selectedWork.gallery.length - this.visibleItems);
    }
  },
  async mounted() {
    await this.fetchWorks();

    // 初始化滑動設置
    this.updateVisibleItems();
    window.addEventListener('resize', this.updateVisibleItems);
    document.addEventListener('keydown', this.handleKeydown);
  },
  beforeUnmount() {
    this.destroyMasonry();

    // 清理事件監聽器
    document.removeEventListener('keydown', this.handleKeydown);
    document.body.style.overflow = ''; // 恢復滾動
    window.removeEventListener('resize', this.updateVisibleItems);
  },
  methods: {
    smallOf,
    gradientFor,
    async fetchWorks() {
      this.status = "loading";
      this.destroyMasonry();
      const [w, c] = await Promise.all([listWorks(), listPortfolioCategories()]);
      // 分類表讀不到（例如還沒建立）時，改用預設分類，不影響作品顯示
      this.categoryRows = c.status === "ok" || c.status === "empty" ? c.items : null;
      this.works = w.items.map(toPortfolioWork);
      this.status = w.status;
      if (this.status === "ok") {
        // 在資料載入完成後初始化 Masonry
        this.$nextTick(() => {
          this.initMasonry();
        });
      }
    },
    reload() {
      return this.fetchWorks();
    },
    initMasonry() {
      if (this.$refs.masonryGrid) {
        this.masonry = new Masonry(this.$refs.masonryGrid, {
          itemSelector: '.masonry-item:not(.is-off)',
          columnWidth: '.masonry-sizer',
          transitionDuration: 0, // 直接到位，不讓作品滑來滑去
          percentPosition: true,
          gutter: 0, // 移除間隔
        });
      }
    },
    destroyMasonry() {
      if (this.masonry) {
        this.masonry.destroy();
        this.masonry = null;
      }
    },
    isShown(work) {
      return this.selectedCategory === "全部" || work.category === this.selectedCategory;
    },
    async filterByCategory(category) {
      if (category === this.selectedCategory) return;
      this.selectedCategory = category;

      // 等待 DOM 更新後重新排列瀑布流
      await this.$nextTick();

      if (this.masonry) {
        this.masonry.reloadItems();
        this.masonry.layout();
      }
    },
    placeholderHeight(id) {
      // 沒有圖的作品用固定（依 id 決定）的高度，維持瀑布流的錯落感
      const heights = [200, 250, 300, 350, 320, 380, 400];
      return heights[Number(id) % heights.length];
    },
    handleImageLoad() {
      // 圖片載入完成後重新佈局 Masonry
      if (this.masonry) {
        this.$nextTick(() => {
          this.masonry.layout();
        });
      }
    },
    handleImageError(work) {
      this.brokenWork = { ...this.brokenWork, [work.id]: true };
      this.handleImageLoad();
    },
    categoryImage(category) {
      const stage = this.brokenCategory[category.name] || 0;
      if (stage === 0) return category.image;
      if (stage === 1 && category.fallback && category.fallback !== category.image) return category.fallback;
      return null;
    },
    handleCategoryImageError(category) {
      // 分類圖讀不到時，「全部」退回內建圖，其他分類改顯示漸層色卡
      const stage = this.brokenCategory[category.name] || 0;
      this.brokenCategory = { ...this.brokenCategory, [category.name]: stage + 1 };
    },
    goToWorkDetail(id) {
      // 打開 Modal 而不是路由跳轉（單件作品網址仍是 /work/:id）
      this.openWorkModal(id);
    },

    // Modal 相關方法
    openWorkModal(workId) {
      const work = this.works.find(w => w.id == workId);
      if (!work) return;

      this.selectedWork = work;
      this.allWorks = this.filteredWorks; // 依目前篩選的作品順序導航
      this.currentWorkIndex = this.allWorks.findIndex(w => w.id == workId);
      if (this.currentWorkIndex === -1) {
        this.allWorks = this.works;
        this.currentWorkIndex = this.allWorks.findIndex(w => w.id == workId);
      }
      this.copied = false;

      this.showWorkModal = true;
      document.body.style.overflow = 'hidden'; // 防止背景滾動

      // 初始化畫廊設置
      this.currentSlide = 0;
      this.updateVisibleItems();
    },

    closeWorkModal() {
      this.showWorkModal = false;
      this.selectedWork = null;
      this.closeLightbox(); // 關閉可能開啟的燈箱
      document.body.style.overflow = ''; // 恢復滾動
    },

    // 導航方法
    goPreviousWork() {
      if (this.hasPrevious) {
        this.openWorkModal(this.allWorks[this.currentWorkIndex - 1].id);
      }
    },

    goNextWork() {
      if (this.hasNext) {
        this.openWorkModal(this.allWorks[this.currentWorkIndex + 1].id);
      }
    },

    // 燈箱相關方法
    openLightbox(imageUrl, title) {
      // 收集所有圖片（包括主圖和相關圖片，不含影片）
      const allImages = [];

      if (this.selectedWork.image) {
        allImages.push({
          url: this.selectedWork.image,
          title: `${this.selectedWork.title} - 主圖`
        });
      }

      (this.selectedWork.gallery || []).forEach(item => {
        if (item.type === 'image') {
          allImages.push({
            url: item.url,
            title: item.title || `${this.selectedWork.title} - 相關圖片`
          });
        }
      });

      // 找到當前圖片的索引
      let currentIndex = allImages.findIndex(img => img.url === imageUrl);
      if (currentIndex === -1) currentIndex = 0;

      this.lightbox = {
        show: true,
        image: imageUrl,
        title: title,
        currentIndex: currentIndex,
        images: allImages
      };
    },

    closeLightbox() {
      this.lightbox.show = false;
    },

    handleKeydown(event) {
      if (event.key === 'Escape') {
        if (this.lightbox.show) {
          this.closeLightbox();
        } else if (this.showWorkModal) {
          this.closeWorkModal();
        }
      } else if (event.key === 'ArrowLeft' && this.lightbox.show) {
        this.previousLightboxImage();
      } else if (event.key === 'ArrowRight' && this.lightbox.show) {
        this.nextLightboxImage();
      }
    },

    previousLightboxImage() {
      // 支援循環：如果在第一張，跳到最後一張
      if (this.lightbox.currentIndex > 0) {
        this.lightbox.currentIndex--;
      } else {
        this.lightbox.currentIndex = this.lightbox.images.length - 1;
      }
      this.updateLightboxImage();
    },

    nextLightboxImage() {
      // 支援循環：如果在最後一張，跳到第一張
      if (this.lightbox.currentIndex < this.lightbox.images.length - 1) {
        this.lightbox.currentIndex++;
      } else {
        this.lightbox.currentIndex = 0;
      }
      this.updateLightboxImage();
    },

    goToLightboxImage(index) {
      this.lightbox.currentIndex = index;
      this.updateLightboxImage();
    },

    updateLightboxImage() {
      const currentImage = this.lightbox.images[this.lightbox.currentIndex];
      if (currentImage) {
        this.lightbox.image = currentImage.url;
        this.lightbox.title = currentImage.title;
      }
    },

    // 畫廊滑動方法
    scrollGallery(direction) {
      const newSlide = this.currentSlide + direction;
      if (newSlide >= 0 && newSlide <= this.maxSlide) {
        this.currentSlide = newSlide;
      }
    },

    goToSlide(slideIndex) {
      const targetSlide = slideIndex * this.visibleItems;
      if (targetSlide <= this.maxSlide) {
        this.currentSlide = targetSlide;
      }
    },

    updateVisibleItems() {
      // 根據螢幕大小調整可見項目數量
      if (window.innerWidth <= 480) {
        this.visibleItems = 1;
        this.slideWidth = window.innerWidth - 40;
      } else if (window.innerWidth <= 768) {
        this.visibleItems = 2;
        this.slideWidth = (window.innerWidth - 60) / 2;
      } else {
        this.visibleItems = 3;
        this.slideWidth = 250;
      }

      // 重置滑動位置
      this.currentSlide = Math.min(this.currentSlide, this.maxSlide);
    },

    shareUrl() {
      return new URL(this.$router.resolve(`/work/${this.selectedWork.id}`).href, window.location.origin).href;
    },

    async copyWorkDetails() {
      if (!this.selectedWork) return;
      const details = [
        `作品名稱: ${this.selectedWork.title}`,
        this.selectedWork.dimensions ? `技術規格: ${this.selectedWork.dimensions}` : null,
        `作品連結: ${this.shareUrl()}`
      ].filter(Boolean).join('\n');
      try {
        await navigator.clipboard.writeText(details);
        alert('作品資訊已複製到剪貼簿，請到委託鐵匠鋪填表委託');
      } catch {
        // 不能寫剪貼簿時直接前往委託頁
      }
      this.closeWorkModal();
      this.$router.push('/commission');
    },

    async copyShareLink() {
      if (!this.selectedWork) return;
      const link = this.shareUrl();
      try {
        await navigator.clipboard.writeText(link);
        this.copied = true;
        setTimeout(() => (this.copied = false), 2000);
      } catch {
        window.prompt('複製這個連結：', link);
      }
    }
  },
};
</script>
