<style lang="scss" scoped>
@use "../styles/store.scss" as *;

// Supabase 版補充：商品圖、外部購買連結
.product-image img {
  display: block;
  width: 100%;
  height: 200px;
  margin-bottom: 1rem;
  object-fit: cover;
  border-radius: 8px;
}

a.btn {
  display: inline-block;
  text-align: center;
  text-decoration: none;
}

.soon {
  color: #7f8c8d;
  font-size: .8rem;
}
</style>

<template>
  <div class="page-container">
    <h1 class="page-title">商鋪 Artifact Shop</h1>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>
      <p>載入中...</p>
    </div>

    <ContentState
      v-else-if="status !== 'ok'"
      :status="status"
      :retry="load"
      icon="fa-store"
      empty-title="市集還沒開張"
      empty-text="目前沒有上架中的商品，有新品時會在這裡和告示板公告。"
    />

    <div v-else>
      <div class="store-categories" role="group" aria-label="依分類篩選">
        <button
          v-for="category in categories"
          :key="category"
          type="button"
          @click="selectedCategory = category"
          :aria-pressed="selectedCategory === category"
          :class="['btn', selectedCategory === category ? 'btn-primary' : '']"
        >
          {{ category }}
        </button>
      </div>

      <div class="products-grid grid grid-3">
        <div
          v-for="product in filteredProducts"
          :key="product.id"
          class="product-item card"
        >
          <div class="product-image">
            <img
              v-if="mediaUrl(product.image_path) && !broken[product.id]"
              :src="mediaUrl(product.image_path)"
              :alt="product.name"
              loading="lazy"
              @error="broken[product.id] = true"
            />
            <div v-else class="placeholder-image">
              <p>{{ product.name }}</p>
            </div>
          </div>
          <div class="product-info">
            <h3 class="card-title">{{ product.name }}</h3>
            <p class="product-category" v-if="product.category">{{ product.category }}</p>
            <p class="product-description" v-if="product.description">{{ product.description }}</p>
            <div class="product-price">
              <span class="price" v-if="product.price != null">NT$ {{ Number(product.price).toLocaleString('en-US') }}</span>
              <span v-else></span>
              <a
                v-if="safeUrl(product.buy_url)"
                :href="safeUrl(product.buy_url)"
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn-success"
              >前往<br>購買</a>
              <span v-else class="soon">即將開賣</span>
            </div>
          </div>
        </div>
      </div>

      <p v-if="filteredProducts.length === 0" class="product-description">這個分類目前沒有商品。</p>
    </div>
  </div>
</template>

<script>
import ContentState from '../components/ContentState.vue'
import { listProducts, mediaUrl, safeUrl } from '../services/content'
import { withDefaults } from '../services/categories'

// 原版的商品分類；商品有其他分類時自動補在後面
const DEFAULT_CATEGORIES = ['全部', '魔法道具', '冒險裝備', '珍藏物品', '限量寶物']

export default {
  name: 'Store',
  components: { ContentState },
  data() {
    return {
      products: [],
      status: 'loading',
      broken: {},
      selectedCategory: '全部'
    }
  },
  computed: {
    loading() {
      return this.status === 'loading'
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
      const r = await listProducts()
      this.products = r.items
      this.status = r.status
    }
  }
}
</script>
