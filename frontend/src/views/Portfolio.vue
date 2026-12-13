<template>
  <div class="page-container">
    <h1 class="page-title">冒險相簿 Portfolio</h1>

    <ContentState
      v-if="status !== 'ok'"
      :status="status"
      :retry="load"
      icon="fa-images"
      empty-title="作品整理中"
      empty-text="作品正在一張張確認授權後上架，敬請期待。"
    />

    <template v-else>
      <div v-if="categories.length > 1" class="filters" role="group" aria-label="依分類篩選">
        <button
          v-for="c in ['全部', ...categories]"
          :key="c"
          type="button"
          :class="['filter-btn', { active: selected === c }]"
          :aria-pressed="selected === c"
          @click="selected = c"
        >
          {{ c }}
        </button>
      </div>

      <ul class="works-grid">
        <li v-for="work in filtered" :key="work.id" class="work-card">
          <router-link :to="`/work/${work.id}`" class="work-link">
            <img
              v-if="imageOf(work) && !broken[work.id]"
              :src="imageOf(work)"
              :alt="work.title"
              loading="lazy"
              @error="broken[work.id] = true"
            />
            <div v-else class="work-noimage" aria-hidden="true">
              <i class="fas fa-image"></i>
            </div>
            <div class="work-info">
              <h2 class="work-title">
                <i v-if="work.is_featured" class="fas fa-star featured" title="精選" aria-label="精選"></i>
                {{ work.title }}
              </h2>
              <p class="work-meta">
                <span v-if="work.category">{{ work.category }}</span>
                <span v-if="work.year">{{ work.year }}</span>
              </p>
            </div>
          </router-link>
        </li>
      </ul>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import ContentState from '../components/ContentState.vue'
import { listWorks, mediaUrl } from '../services/content'
import { useLoader } from '../composables/useLoader'

const { status, items, load } = useLoader(() => listWorks())
const selected = ref('全部')
const broken = reactive({})

const categories = computed(() => [...new Set(items.value.map((w) => w.category).filter(Boolean))])
const filtered = computed(() =>
  selected.value === '全部' ? items.value : items.value.filter((w) => w.category === selected.value)
)
const imageOf = (work) => mediaUrl(work.image_path)

onMounted(load)
</script>

<style scoped lang="scss">
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
}
.filter-btn {
  padding: 0.45rem 1.1rem;
  border: 1px solid #c9b79c;
  border-radius: 999px;
  background: #fffaf2;
  color: #5b4632;
  cursor: pointer;
  font-size: 0.95rem;
  &.active,
  &:hover {
    background: #5b4632;
    color: #fff;
  }
  &:focus-visible {
    outline: 3px solid #e0a84f;
    outline-offset: 2px;
  }
}
.works-grid {
  list-style: none;
  padding: 0;
  margin: 0;
  columns: 3 260px;
  column-gap: 1rem;
}
.work-card {
  break-inside: avoid;
  margin-bottom: 1rem;
  border-radius: 10px;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.1);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  &:hover {
    transform: translateY(-3px);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.16);
  }
}
.work-link {
  display: block;
  color: inherit;
  text-decoration: none;
  &:focus-visible {
    outline: 3px solid #e0a84f;
    outline-offset: -3px;
  }
}
.work-link img {
  display: block;
  width: 100%;
  height: auto;
}
.work-noimage {
  display: grid;
  place-items: center;
  aspect-ratio: 4 / 3;
  background: #f1ebe2;
  color: #b8a48a;
  font-size: 2rem;
}
.work-info {
  padding: 0.75rem 1rem 1rem;
}
.work-title {
  margin: 0 0 0.25rem;
  font-size: 1.05rem;
  color: #3b2d23;
}
.featured {
  color: #e0a84f;
  font-size: 0.85em;
}
.work-meta {
  display: flex;
  gap: 0.75rem;
  margin: 0;
  color: #7a6a58;
  font-size: 0.85rem;
}
@media (prefers-reduced-motion: reduce) {
  .work-card {
    transition: none;
    &:hover {
      transform: none;
    }
  }
}
</style>
