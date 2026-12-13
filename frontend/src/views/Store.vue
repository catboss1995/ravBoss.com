<template>
  <div class="page-container">
    <h1 class="page-title">公會市集 Goods</h1>
    <p class="store-note">商品都在外部平台販售，點「前往購買」會開新分頁。</p>

    <ContentState
      v-if="status !== 'ok'"
      :status="status"
      :retry="load"
      icon="fa-store"
      empty-title="市集還沒開張"
      empty-text="目前沒有上架中的商品，有新品時會在這裡和告示板公告。"
    />

    <template v-else>
      <div v-if="categories.length > 1" class="filters" role="group" aria-label="依分類篩選">
        <button
          v-for="c in ['全部', ...categories]"
          :key="c"
          type="button"
          :class="['btn', { 'btn-primary': selected === c }]"
          :aria-pressed="selected === c"
          @click="selected = c"
        >
          {{ c }}
        </button>
      </div>

      <ul class="products">
        <li v-for="p in filtered" :key="p.id" class="product card">
          <img
            v-if="mediaUrl(p.image_path) && !broken[p.id]"
            :src="mediaUrl(p.image_path)"
            :alt="p.name"
            loading="lazy"
            class="product-image"
            @error="broken[p.id] = true"
          />
          <div v-else class="product-noimage" aria-hidden="true"><i class="fas fa-box-open"></i></div>
          <h2 class="card-title">{{ p.name }}</h2>
          <p v-if="p.category" class="product-category">{{ p.category }}</p>
          <p v-if="p.description" class="product-description">{{ p.description }}</p>
          <div class="product-footer">
            <span v-if="p.price != null" class="price">NT$ {{ Number(p.price).toLocaleString('en-US') }}</span>
            <a
              v-if="safeUrl(p.buy_url)"
              :href="safeUrl(p.buy_url)"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-success"
            >
              前往購買 <i class="fas fa-up-right-from-square" aria-hidden="true"></i>
            </a>
            <span v-else class="soon">即將開賣</span>
          </div>
        </li>
      </ul>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import ContentState from '../components/ContentState.vue'
import { listProducts, mediaUrl, safeUrl } from '../services/content'
import { useLoader } from '../composables/useLoader'

const { status, items, load } = useLoader(() => listProducts())
const selected = ref('全部')
const broken = reactive({})
const categories = computed(() => [...new Set(items.value.map((p) => p.category).filter(Boolean))])
const filtered = computed(() =>
  selected.value === '全部' ? items.value : items.value.filter((p) => p.category === selected.value)
)
onMounted(load)
</script>

<style scoped lang="scss">
.store-note {
  margin: -0.75rem 0 1.25rem;
  color: #7a6a58;
}
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
}
.products {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 1.25rem;
  padding: 0;
  list-style: none;
}
.product {
  display: flex;
  flex-direction: column;
  margin: 0;
}
.product-image,
.product-noimage {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: 6px;
  margin-bottom: 0.75rem;
}
.product-noimage {
  display: grid;
  place-items: center;
  background: #f1ebe2;
  color: #b8a48a;
  font-size: 2.5rem;
}
.product-category {
  margin: -0.5rem 0 0.5rem;
  color: #7a6a58;
  font-size: 0.85rem;
}
.product-description {
  flex: 1;
  line-height: 1.6;
}
.product-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-top: 0.75rem;
}
.price {
  font-weight: 700;
  color: #3b2d23;
}
.soon {
  color: #7a6a58;
}
</style>
