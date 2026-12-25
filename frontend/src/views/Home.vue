<style lang="scss" scoped>
@use "../styles/home.scss" as *;
</style>

<template>
  <div class="page-container no-top-margin">
    <!-- 英雄橫幅區域 -->
    <section class="hero-banner"
      :style="{ backgroundImage: `url(${heroBannerUrl}), linear-gradient(135deg, #3a322b 0%, #211c18 100%)` }">
      <EmberField />
      <div class="hero-overlay">
        <div class="hero-content">
          <h1 class="hero-title">旅程起點 Journey Start</h1>
          <h2 class="hero-subtitle">歡迎來到冒險者的世界</h2>
          <p class="hero-description">這裡是你冒險旅程的起點，記錄著每一個精彩瞬間和創作故事。</p>
          <div class="hero-buttons">
            <router-link to="/portfolio" class="btn btn-primary">翻閱冒險日誌</router-link>
            <router-link to="/commission" class="btn btn-success">前往鐵匠鋪</router-link>
          </div>
        </div>
      </div>
    </section>

    <!-- 捲動 3D：鍛造一把劍。不支援 WebGL、省流量或減少動態時不顯示 -->
    <ForgeJourney />

    <!-- 修復中間三個卡片區域 -->
    <div class="features">
      <div v-reveal="0" class="card">
        <span class="card-icon" aria-hidden="true"><i class="fas fa-store"></i></span>
        <h3 class="card-title">公會市集</h3>
        <p>探索各種珍稀物品和裝備，尋找你需要的冒險道具。</p>
        <router-link to="/store" class="btn">進入市集</router-link>
      </div>

      <div v-reveal="1" class="card">
        <span class="card-icon" aria-hidden="true"><i class="fas fa-book-open"></i></span>
        <h3 class="card-title">冒險日誌</h3>
        <p>記錄著每一次冒險的精彩瞬間和創作軌跡。</p>
        <router-link to="/news" class="btn">翻閱日誌</router-link>
      </div>

      <div v-reveal="2" class="card">
        <span class="card-icon" aria-hidden="true"><i class="fas fa-users"></i></span>
        <h3 class="card-title">冒險者</h3>
        <p>認識更多志同道合的冒險夥伴，一起踏上旅程。</p>
        <router-link to="/links" class="btn">尋找夥伴</router-link>
      </div>
    </div>

    <!-- 精選作品（後台勾選「精選」且已上架的作品） -->
    <section v-if="featured.length" class="featured-works" aria-labelledby="featured-title">
      <h2 id="featured-title" class="featured-heading">精選作品 Featured</h2>
      <ul class="featured-list">
        <li v-for="(work, i) in featured" :key="work.id" v-reveal="i % 3">
          <router-link :to="`/work/${work.id}`" class="featured-item">
            <img v-if="mediaUrl(work.image_path)" :src="mediaUrl(work.image_path)" :alt="work.title" loading="lazy" />
            <span class="featured-name">{{ work.title }}</span>
          </router-link>
        </li>
      </ul>
      <router-link to="/portfolio" class="btn">看全部作品</router-link>
    </section>

    <!-- 完整布告欄區域 -->
    <section v-reveal class="bulletin" aria-labelledby="bulletin-title">
      <div class="board-frame"
        :style="{ backgroundImage: `linear-gradient(rgba(74, 56, 44, 0.7), rgba(59, 45, 35, 0.8) 70%), url(${bulletinBgUrl})` }">
        <header class="board-header">
          <h2 id="bulletin-title" class="board-title">布告欄 Board</h2>
          <div class="board-controls">
            <div class="filter-group">
              <button type="button" v-for="filter in filters" :key="filter.tag"
                :class="['tag-filter', { 'is-active': activeFilter === filter.tag }]"
                :aria-pressed="activeFilter === filter.tag"
                @click="setActiveFilter(filter.tag)">
                {{ filter.label }}
              </button>
            </div>
            <div class="search-group">
              <input type="search" v-model="searchKeyword" placeholder="搜尋公告..." aria-label="搜尋公告"
                @input="handleSearch" />
            </div>
            <div class="view-modes">
              <button :class="['mode-btn', { 'is-active': viewMode === 'carousel' }]" @click="setViewMode('carousel')"
                aria-label="輪播模式">
                <p>卷軸</p>
              </button>
              <button :class="['mode-btn', { 'is-active': viewMode === 'grid' }]" @click="setViewMode('grid')"
                aria-label="網格模式">
                <p>總覽</p>
              </button>
            </div>
          </div>
        </header>

        <ContentState v-if="flyerStatus !== 'ok'" :status="flyerStatus" icon="fa-thumbtack"
          empty-title="告示板目前是空的" empty-text="有新消息時會貼在這裡。" class="board-empty" />

        <!-- 輪播模式 -->
        <div v-if="flyerStatus === 'ok'" v-show="viewMode === 'carousel'" class="carousel-region" role="region" aria-roledescription="carousel"
          aria-label="置頂公告">
          <button class="nav-arrow prev" @click="slidePrev" :disabled="!canSlidePrev" aria-label="上一則">‹</button>
          <div class="carousel-viewport">
            <ul class="carousel-track" :style="{ transform: `translateX(${-currentIndex * (cardWidth + gap)}px)` }">
              <li v-for="flyer in filteredFlyers" :key="flyer.id" class="flyer" tabindex="0"
                @click="goToAnnouncement(flyer.id)">
                <article class="flyer-paper" :style="{ '--rand': getRandomRotation(flyer.id) }">
                  <div class="pin" aria-hidden="true"></div>
                  <h3 class="flyer-title">{{ flyer.title }}</h3>
                  <p class="flyer-desc">{{ flyer.summary || flyer.body }}</p>
                  <ul class="flyer-tags">
                    <li v-if="flyer.is_important" class="tag-new">重要</li>
                    <li v-for="tag in flyer.tags" :key="tag" :class="{ 'tag-new': tag === 'New' }">{{ tag }}</li>
                  </ul>
                  <div class="flyer-meta">
                    <span class="flyer-reward">{{ flyer.reward || '' }}</span>
                    <time class="flyer-time" :datetime="flyer.published_at" :title="formatDate(flyer.published_at)">
                      {{ formatTimeAgo(flyer.published_at) }}
                    </time>
                  </div>
                </article>
              </li>
            </ul>
          </div>
          <button class="nav-arrow next" @click="slideNext" :disabled="!canSlideNext" aria-label="下一則">›</button>
        </div>

        <!-- 網格模式 -->
        <ul v-if="flyerStatus === 'ok'" v-show="viewMode === 'grid'" class="flyer-grid">
          <li v-for="flyer in filteredFlyers" :key="flyer.id" class="flyer" tabindex="0"
            @click="goToAnnouncement(flyer.id)">
            <article class="flyer-paper" :style="{ '--rand': getRandomRotation(flyer.id) }">
              <div class="pin" aria-hidden="true"></div>
              <h3 class="flyer-title">{{ flyer.title }}</h3>
              <p class="flyer-desc">{{ flyer.summary || flyer.body }}</p>
              <ul class="flyer-tags">
                <li v-if="flyer.is_important" class="tag-new">重要</li>
                <li v-for="tag in flyer.tags" :key="tag" :class="{ 'tag-new': tag === 'New' }">{{ tag }}</li>
              </ul>
              <div class="flyer-meta">
                <span class="flyer-reward">{{ flyer.reward || '' }}</span>
                <time class="flyer-time" :datetime="flyer.published_at" :title="formatDate(flyer.published_at)">
                  {{ formatTimeAgo(flyer.published_at) }}
                </time>
              </div>
            </article>
          </li>
        </ul>

        <!-- 查看更多按鈕 -->
        <div class="view-more-container">
          <router-link to="/board" class="view-more-btn">查看更多公告</router-link>
        </div>
      </div>
    </section>
  </div>
</template>

<script>
import fantasyRiverScene from '../assets/fantasy-river-scene.webp';
import fantasyRiverSceneSmall from '../assets/fantasy-river-scene-sm.webp';
import redWoodBackground from '../assets/woodBk02.webp';
import ContentState from '../components/ContentState.vue';
import EmberField from '../components/EmberField.vue';
import ForgeJourney from '../components/ForgeJourney.vue';
import reveal from '../motion/reveal';
import { listAnnouncements, listFeaturedWorks, mediaUrl, formatDate } from '../services/content';
import { boardFilters, matchesBoardFilter, formatTimeAgo, rotationFor } from '../services/board';

export default {
  name: "Home",
  components: { ContentState, EmberField, ForgeJourney },
  directives: { reveal },
  data() {
    return {
      flyers: [],
      flyerStatus: "loading",
      featured: [],
      activeFilter: "all",
      searchKeyword: "",
      viewMode: "carousel",
      currentIndex: 0,
      visibleCount: 3,
      cardWidth: 350,
      gap: 30
    };
  },
  computed: {
    heroBannerUrl() {
      // 手機載小張的，省流量
      return window.innerWidth <= 768 ? fantasyRiverSceneSmall : fantasyRiverScene;
    },
    bulletinBgUrl() {
      return redWoodBackground;
    },
    // 篩選器選項：原版的「全部、作品、活動、系統、招募」，公告有其他分類時補在後面
    filters() {
      return boardFilters(this.flyers);
    },
    filteredFlyers() {
      let filtered = this.flyers;
      filtered = filtered.filter(f => matchesBoardFilter(f, this.activeFilter));
      const keyword = this.searchKeyword.toLowerCase().trim();
      if (keyword) {
        filtered = filtered.filter(f =>
          (f.title || "").toLowerCase().includes(keyword) ||
          (f.summary || f.body || "").toLowerCase().includes(keyword)
        );
      }
      return filtered;
    },
    canSlidePrev() {
      return this.currentIndex > 0;
    },
    canSlideNext() {
      return this.currentIndex + this.visibleCount < this.filteredFlyers.length;
    }
  },
  async mounted() {
    const [a, w] = await Promise.all([listAnnouncements(9), listFeaturedWorks(6)]);
    this.flyers = a.items;
    this.flyerStatus = a.status;
    this.featured = w.items;
  },
  methods: {
    mediaUrl,
    formatDate,
    formatTimeAgo,
    // 讓布告看起來更自然的傾斜角度（依 id 固定）
    getRandomRotation(id) {
      return rotationFor(id);
    },
    setActiveFilter(tag) {
      this.activeFilter = tag;
      this.currentIndex = 0;
    },
    handleSearch() {
      this.currentIndex = 0;
    },
    setViewMode(mode) {
      this.viewMode = mode;
    },
    slidePrev() {
      if (this.canSlidePrev) this.currentIndex = Math.max(0, this.currentIndex - 1);
    },
    slideNext() {
      if (this.canSlideNext) {
        const maxIndex = this.filteredFlyers.length - this.visibleCount;
        this.currentIndex = Math.min(maxIndex, this.currentIndex + 1);
      }
    },
    goToAnnouncement(id) {
      this.$router.push(`/board?announcement=${id}`);
    }
  }
};
</script>
<style scoped>
.board-empty {
  background: rgba(255, 250, 240, 0.9);
  border-radius: 8px;
  margin: 1rem 0;
}
.featured-works {
  margin: 0 0 4.5rem;
  padding: 0 2rem;
  text-align: center;
}
.featured-heading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.25rem;
  margin: 0 0 2rem;
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 1.75rem;
  letter-spacing: .1em;
}
.featured-heading::before,
.featured-heading::after {
  content: "";
  flex: 0 1 120px;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--brass));
}
.featured-heading::after {
  background: linear-gradient(90deg, var(--brass), transparent);
}
.featured-list {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.75rem;
  padding: 0;
  margin: 0 0 2rem;
  list-style: none;
}
.featured-item {
  position: relative;
  display: block;
  overflow: hidden;
  border-radius: 16px;
  background: var(--card-background);
  border: 1px solid var(--line);
  box-shadow: var(--box-shadow);
  color: inherit;
  text-decoration: none;
  transition: transform 0.35s ease, box-shadow 0.35s ease;
}
.featured-item:hover {
  transform: translateY(-6px);
  box-shadow: 0 18px 40px rgba(42, 36, 31, .18);
}
.featured-item img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  transition: transform .6s ease;
}
.featured-item:hover img {
  transform: scale(1.05);
}
.featured-name {
  display: block;
  padding: 1rem;
  color: var(--ink);
  font-family: var(--font-serif);
  font-weight: 600;
  letter-spacing: .1em;
  border-top: 1px solid var(--line);
}
.featured-works > .btn {
  padding: .7rem 2rem;
}
@media (max-width: 768px) {
  .featured-works {
    padding: 0 1rem;
  }
  .featured-list {
    grid-template-columns: repeat(2, 1fr);
    gap: 1rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  .featured-item,
  .featured-item:hover,
  .featured-item img {
    transition: none;
    transform: none;
  }
}
</style>
