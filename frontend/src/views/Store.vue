<style lang="scss" scoped>
@use "../styles/store.scss" as *;
</style>

<template>
  <div class="scene store">
    <h1 class="page-title">商鋪 Artifact Shop</h1>

    <div class="stall">
      <div class="awning" aria-hidden="true"></div>
      <div class="stall-back wood">
        <!-- 自製工具：資料來自零件鋪，靈光閣是主打 -->
        <section v-if="tools.length" class="tools" aria-labelledby="tools-title">
          <h2 id="tools-title" class="shelf-title">貓大的自製工具</h2>
          <p class="shelf-lede">畫圖之外也打造軟體，全部免費下載。</p>

          <article v-if="lumina" class="flagship">
            <a :href="lumina.url" target="_blank" rel="noopener noreferrer" class="flagship-shot" :aria-label="`${lumina.name} 介紹與下載`">
              <img v-if="lumina.image && !broken.lumina" :src="lumina.image" :alt="lumina.caption" loading="lazy" @error="broken.lumina = true" />
              <i v-else class="fas fa-box-open" aria-hidden="true"></i>
            </a>
            <div class="flagship-text">
              <h3><img v-if="lumina.icon && !broken.luminaIcon" :src="lumina.icon" alt="" width="44" height="44" @error="broken.luminaIcon = true" />{{ lumina.name }}</h3>
              <p>{{ lumina.summary }}</p>
              <ul>
                <li v-for="f in lumina.features" :key="f">{{ f }}</li>
              </ul>
              <p class="tool-meta">{{ [lumina.license, ...lumina.platforms].filter(Boolean).join('・') }}</p>
              <div class="flagship-links">
                <a v-if="lumina.homepage" :href="lumina.homepage" target="_blank" rel="noopener noreferrer" class="btn">前往靈光閣官網</a>
                <a :href="lumina.url" target="_blank" rel="noopener noreferrer" class="btn">介紹與下載</a>
              </div>
            </div>
          </article>

          <ul v-if="otherTools.length" class="shelves">
            <li v-for="tool in otherTools" :key="tool.id" class="product-item">
              <div class="product-image">
                <img v-if="tool.thumb && !broken[tool.id]" :src="tool.thumb" :alt="tool.caption" loading="lazy" @error="broken[tool.id] = true" />
                <i v-else class="fas fa-box-open" aria-hidden="true"></i>
              </div>
              <div class="product-label">
                <h3>{{ tool.name }}</h3>
                <p class="product-category">{{ tool.platforms.join('・') }}</p>
                <p class="product-description">{{ tool.summary }}</p>
                <div class="product-price">
                  <span class="price">{{ tool.license }}</span>
                  <a :href="tool.url" target="_blank" rel="noopener noreferrer" class="buy" :aria-label="`${tool.name} 介紹與下載`">介紹與下載</a>
                </div>
              </div>
            </li>
          </ul>
          <p class="shelf-more"><a :href="PARTS_URL" target="_blank" rel="noopener noreferrer" class="btn">逛逛零件開發鋪</a></p>
        </section>

        <template v-if="status === 'ok'">
          <h2 v-if="tools.length" class="shelf-title">周邊商品</h2>
          <!-- 分類：掛在棚架下的小木牌 -->
          <div class="store-categories" role="group" aria-label="依分類篩選">
            <button
              v-for="category in categories"
              :key="category"
              type="button"
              :aria-pressed="selectedCategory === category"
              :class="['hang-sign', { active: selectedCategory === category }]"
              @click="selectedCategory = category"
            >{{ category }}</button>
          </div>

          <ul v-if="filteredProducts.length" class="shelves">
            <li v-for="product in filteredProducts" :key="product.id" class="product-item">
              <div class="product-image">
                <img
                  v-if="mediaUrl(product.image_path) && !broken[product.id]"
                  :src="mediaUrl(product.image_path, 640)"
                  :alt="product.name"
                  loading="lazy"
                  @error="broken[product.id] = true"
                />
                <i v-else class="fas fa-box-open" aria-hidden="true"></i>
              </div>
              <div class="product-label">
                <h2>{{ product.name }}</h2>
                <p v-if="product.category" class="product-category">{{ product.category }}</p>
                <p v-if="product.description" class="product-description">{{ product.description }}</p>
                <div class="product-price">
                  <span v-if="product.price != null" class="price">NT$ {{ Number(product.price).toLocaleString('en-US') }}</span>
                  <a v-if="safeUrl(product.buy_url)" :href="safeUrl(product.buy_url)" target="_blank" rel="noopener noreferrer" class="buy">前往購買</a>
                  <span v-else class="soon">即將開賣</span>
                </div>
              </div>
            </li>
          </ul>
          <p v-else class="nothing">這個分類目前沒有商品。</p>
        </template>

        <p v-else-if="tools.length" class="goods-soon">{{ status === 'error' ? '周邊商品暫時讀不到，請稍後重新整理。' : '周邊商品準備中，有新品時會在這裡和告示板公告。' }}</p>

        <!-- 還沒開張：棚架下掛著告示，貨架上只有蓋著布的貨 -->
        <template v-else>
          <div class="closed-sign">
            <span class="closed-chains" aria-hidden="true"><i class="chain"></i><i class="chain"></i></span>
            <div class="ornate">
              <ContentState
                class="closed-paper"
                :status="status"
                :retry="load"
                icon="fa-store"
                empty-title="市集還沒開張"
                empty-text="目前沒有上架中的商品，有新品時會在這裡和告示板公告。"
              >
                <p class="closed-links">
                  <router-link to="/portfolio">先逛冒險相簿</router-link>
                  <router-link to="/board">看告示板</router-link>
                </p>
              </ContentState>
            </div>
          </div>
          <svg class="goods" viewBox="0 0 900 190" aria-hidden="true">
            <defs>
              <linearGradient id="g-glass" x1="0" x2="1"><stop offset="0" stop-color="#1c3a3c" /><stop offset=".3" stop-color="#5d9a92" /><stop offset=".55" stop-color="#2d5f5c" /><stop offset="1" stop-color="#122526" /></linearGradient>
              <linearGradient id="g-red" x1="0" x2="1"><stop offset="0" stop-color="#3d0d0c" /><stop offset=".3" stop-color="#b0453a" /><stop offset=".55" stop-color="#7a1f18" /><stop offset="1" stop-color="#2a0807" /></linearGradient>
              <linearGradient id="g-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5230" /><stop offset="1" stop-color="#3a2413" /></linearGradient>
              <linearGradient id="g-cloth" x1="0" x2="1"><stop offset="0" stop-color="#4c4033" /><stop offset=".25" stop-color="#8d7b62" /><stop offset=".45" stop-color="#5d4f3e" /><stop offset=".7" stop-color="#94826a" /><stop offset="1" stop-color="#3d3328" /></linearGradient>
              <radialGradient id="g-lamp"><stop offset="0" stop-color="#ffdf9a" /><stop offset=".4" stop-color="#ff9a3c" stop-opacity=".55" /><stop offset="1" stop-color="#ff7a1a" stop-opacity="0" /></radialGradient>
            </defs>
            <!-- 木箱 -->
            <g><path fill="url(#g-wood)" stroke="#1d1108" stroke-width="3" d="M40 80h150v106H40z" /><path d="M40 115h150M40 150h150M58 80v106M172 80v106" stroke="#1d1108" stroke-width="3" /></g>
            <!-- 藥水瓶 -->
            <path fill="url(#g-glass)" d="M248 92h26v26c20 9 30 26 30 42 0 17-12 26-43 26s-43-9-43-26c0-16 10-33 30-42z" /><path fill="#8a6238" d="M246 78h30v16h-30z" />
            <path fill="url(#g-red)" d="M326 112h20v18c12 6 18 16 18 32v24h-56v-24c0-16 6-26 18-32z" /><path fill="#8a6238" d="M324 100h24v13h-24z" />
            <!-- 蓋布的貨 -->
            <path fill="url(#g-cloth)" d="M410 186c4-50 14-96 48-112 26-14 60-8 88 2 34 12 46 60 54 110-12-7-20 5-34-1-16-6-22 5-40 0-16-5-24 5-42 1-14-4-26 6-40 0-12-5-22 5-34 0z" />
            <path d="M462 88c-10 30-16 60-18 92M520 74c2 34 0 70-6 106M560 92c10 26 16 54 18 88" fill="none" stroke="#2c241b" stroke-opacity=".55" stroke-width="4" stroke-linecap="round" />
            <!-- 油燈 -->
            <circle cx="680" cy="120" r="95" fill="url(#g-lamp)" />
            <path d="M655 186h50l-7-18h-36zM660 92h40l-9-16h-22z" fill="#3b332c" /><path d="M662 92h36l4 76h-44z" fill="#ffb45a" fill-opacity=".35" stroke="#3b332c" stroke-width="4" /><path d="M680 112c10 14 12 22 9 32-3 9-15 9-18 0-3-11 5-16 9-32z" fill="#ffe3a0" /><path d="M668 76c0-22 24-22 24 0" fill="none" stroke="#3b332c" stroke-width="4" />
            <!-- 書堆 -->
            <path fill="#5c1c16" d="M752 160h112v26H752z" /><path fill="#2c4537" d="M762 136h96v24h-96z" /><path fill="#6b4a22" d="M756 114h90v22h-90z" /><path d="M770 160v26M846 160v26M776 136v24M844 136v24M770 114v22M832 114v22" stroke="#c9a76a" stroke-width="2.5" />
          </svg>
          <div class="plank" aria-hidden="true"></div>
        </template>
      </div>
      <div class="counter-top" aria-hidden="true"></div>
    </div>
  </div>
</template>

<script>
import ContentState from '../components/ContentState.vue'
import { listProducts, mediaUrl, safeUrl } from '../services/content'
import { PARTS_URL, listTools } from '../services/tools'
import { withDefaults } from '../services/categories'

// 原版的商品分類；商品有其他分類時自動補在後面
const DEFAULT_CATEGORIES = ['全部', '魔法道具', '冒險裝備', '珍藏物品', '限量寶物']

export default {
  name: 'Store',
  components: { ContentState },
  data() {
    return {
      PARTS_URL,
      products: [],
      tools: [],
      status: 'loading',
      broken: {},
      selectedCategory: '全部'
    }
  },
  computed: {
    lumina() {
      return this.tools.find((t) => t.id === 'lumina-craft') || null
    },
    otherTools() {
      return this.tools.filter((t) => t !== this.lumina)
    },
    categories() {
      return withDefaults(DEFAULT_CATEGORIES, this.products.map((p) => p.category))
    },
    filteredProducts() {
      if (this.selectedCategory === '全部') {
        return this.products
      }
      return this.products.filter(product => product.category === this.selectedCategory)
    }
  },
  async mounted() {
    await this.load()
  },
  methods: {
    mediaUrl,
    safeUrl,
    async load() {
      this.status = 'loading'
      // 兩邊都到齊才換掉載入畫面，版面不會跳兩次
      const [r, tools] = await Promise.all([listProducts(), listTools(import.meta.env.BASE_URL)])
      this.products = r.items
      this.tools = tools
      this.status = r.status
    }
  }
}
</script>
