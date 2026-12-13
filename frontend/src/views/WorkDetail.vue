<template>
  <div class="page-container">
    <router-link to="/portfolio" class="back-link">← 回冒險相簿</router-link>

    <ContentState
      v-if="status !== 'ok'"
      :status="status === 'notfound' ? 'empty' : status"
      :retry="load"
      icon="fa-image"
      :empty-title="status === 'notfound' ? '找不到這件作品' : '作品整理中'"
      :empty-text="status === 'notfound' ? '它可能還沒上架，或已經下架了。' : '作品正在確認授權後上架，敬請期待。'"
    />

    <article v-else class="work-detail">
      <figure class="work-figure">
        <button
          v-if="mainImage && !mainBroken"
          type="button"
          class="image-button"
          @click="openLightbox(mainImage, work.title)"
        >
          <img :src="mainImage" :alt="work.title" @error="mainBroken = true" />
        </button>
        <div v-else class="work-noimage" aria-hidden="true"><i class="fas fa-image"></i></div>
      </figure>

      <div class="work-body">
        <h1 class="page-title">{{ work.title }}</h1>
        <ul class="work-tags" v-if="work.tags?.length">
          <li v-for="t in work.tags" :key="t">#{{ t }}</li>
        </ul>

        <dl class="work-specs">
          <template v-if="work.category"><dt>分類</dt><dd>{{ work.category }}</dd></template>
          <template v-if="work.year"><dt>年份</dt><dd>{{ work.year }}</dd></template>
          <template v-if="work.medium"><dt>媒材</dt><dd>{{ work.medium }}</dd></template>
          <template v-if="work.dimensions"><dt>尺寸</dt><dd>{{ work.dimensions }}</dd></template>
          <dt>授權</dt><dd>{{ LICENSE_LABELS[work.license_status] || '—' }}</dd>
        </dl>

        <section v-if="work.description">
          <h2>作品說明</h2>
          <p v-for="(p, i) in paragraphs(work.description)" :key="i">{{ p }}</p>
        </section>
        <section v-if="work.process">
          <h2>創作過程</h2>
          <p v-for="(p, i) in paragraphs(work.process)" :key="i">{{ p }}</p>
        </section>

        <div class="work-actions">
          <router-link to="/commission" class="btn btn-primary">我也想委託</router-link>
          <button type="button" class="btn" @click="share">{{ copied ? '已複製連結' : '分享作品' }}</button>
        </div>
      </div>

      <section v-if="gallery.length" class="work-gallery">
        <h2>相關圖片與影片</h2>
        <ul>
          <li v-for="(g, i) in gallery" :key="i">
            <div v-if="g.embed" class="video">
              <iframe
                :src="g.embed"
                :title="g.title || `${work.title} 影片`"
                loading="lazy"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowfullscreen
              ></iframe>
            </div>
            <button v-else-if="g.src" type="button" class="image-button" @click="openLightbox(g.src, g.title)">
              <img :src="g.src" :alt="g.title || `${work.title} 相關圖片`" loading="lazy" />
            </button>
            <p v-if="g.title" class="caption">{{ g.title }}</p>
          </li>
        </ul>
      </section>
    </article>

    <div v-if="lightbox" class="lightbox" role="dialog" aria-modal="true" :aria-label="lightbox.title" @click="lightbox = null">
      <button type="button" class="lightbox-close" aria-label="關閉" @click="lightbox = null">×</button>
      <img :src="lightbox.src" :alt="lightbox.title" @click.stop />
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import ContentState from '../components/ContentState.vue'
import { getWork, mediaUrl, youtubeEmbedUrl, paragraphs, LICENSE_LABELS } from '../services/content'

const route = useRoute()
const status = ref('loading')
const work = ref(null)
const mainBroken = ref(false)
const lightbox = ref(null)
const copied = ref(false)

async function load() {
  status.value = 'loading'
  mainBroken.value = false
  const id = Number(route.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    status.value = 'notfound'
    return
  }
  const r = await getWork(id)
  work.value = r.item
  status.value = r.status
  if (r.item) document.title = `${r.item.title}｜RavBoss.com`
}

const mainImage = computed(() => mediaUrl(work.value?.image_path))
const gallery = computed(() =>
  (work.value?.gallery || [])
    .map((g) =>
      g.type === 'youtube'
        ? { title: g.title, embed: youtubeEmbedUrl(g.url) }
        : { title: g.title, src: mediaUrl(g.url) }
    )
    .filter((g) => g.embed || g.src)
)

function openLightbox(src, title) {
  lightbox.value = { src, title: title || '' }
}
function onKey(e) {
  if (e.key === 'Escape') lightbox.value = null
}

async function share() {
  try {
    await navigator.clipboard.writeText(window.location.href)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    window.prompt('複製這個連結：', window.location.href)
  }
}

onMounted(() => {
  load()
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
watch(() => route.params.id, (v) => v && load())
</script>

<style scoped lang="scss">
.back-link {
  display: inline-block;
  margin-bottom: 1rem;
  color: #5b4632;
}
.work-detail {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  gap: 2rem;
}
.work-figure {
  margin: 0;
}
.image-button {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  background: none;
  cursor: zoom-in;
  img {
    display: block;
    width: 100%;
    border-radius: 8px;
  }
}
.work-noimage {
  display: grid;
  place-items: center;
  aspect-ratio: 4 / 3;
  border-radius: 8px;
  background: #f1ebe2;
  color: #b8a48a;
  font-size: 3rem;
}
.work-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  padding: 0;
  margin: -0.75rem 0 1rem;
  list-style: none;
  color: #7a6a58;
  font-size: 0.9rem;
}
.work-specs {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.35rem 1rem;
  margin: 0 0 1.5rem;
  dt {
    color: #7a6a58;
  }
  dd {
    margin: 0;
  }
}
.work-body h2,
.work-gallery h2 {
  margin: 1.25rem 0 0.5rem;
  font-size: 1.1rem;
  color: #3b2d23;
}
.work-body p {
  line-height: 1.8;
}
.work-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 1.5rem;
}
.work-gallery {
  grid-column: 1 / -1;
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 1rem;
    padding: 0;
    list-style: none;
  }
  .caption {
    margin: 0.35rem 0 0;
    color: #7a6a58;
    font-size: 0.9rem;
  }
}
.video {
  position: relative;
  aspect-ratio: 16 / 9;
  iframe {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    border: 0;
    border-radius: 8px;
  }
}
.lightbox {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: grid;
  place-items: center;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.85);
  img {
    max-width: 100%;
    max-height: 90vh;
  }
}
.lightbox-close {
  position: absolute;
  top: 0.5rem;
  right: 1rem;
  border: 0;
  background: none;
  color: #fff;
  font-size: 2.5rem;
  cursor: pointer;
}
@media (max-width: 768px) {
  .work-detail {
    grid-template-columns: 1fr;
  }
}
</style>
