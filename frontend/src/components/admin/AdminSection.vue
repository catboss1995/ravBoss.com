<template>
  <section class="admin-section">
    <header class="section-head">
      <h2><i :class="['fas', section.icon]" aria-hidden="true"></i> {{ section.label }}</h2>
      <button type="button" class="abtn primary" @click="startNew">＋ 新增{{ section.hint }}</button>
    </header>

    <p v-if="message" :class="['flash', message.type]" role="status">{{ message.text }}</p>

    <div v-if="loading" class="admin-muted">載入中…</div>
    <div v-else-if="loadError" class="flash error" role="alert">
      讀取失敗：{{ loadError }} <button type="button" class="abtn ghost" @click="load">重試</button>
    </div>
    <p v-else-if="!rows.length" class="admin-muted">還沒有任何{{ section.hint }}，按「新增」開始。</p>

    <ul v-else class="item-list">
      <li v-for="(r, i) in rows" :key="r.id" :class="['item', { unpublished: !r.is_published }]">
        <div class="thumb" v-if="section.imageField">
          <img v-if="mediaUrl(r[section.imageField])" :src="mediaUrl(r[section.imageField], 640)" alt="" loading="lazy" />
          <i v-else class="fas fa-image" aria-hidden="true"></i>
        </div>
        <div class="item-main">
          <p class="item-title">{{ r[section.titleField] }}</p>
          <p class="item-sub">{{ section.subtitle(r) }}</p>
          <span :class="['badge', r.is_published ? 'on' : 'off']">{{ r.is_published ? '已上架' : '未上架' }}</span>
          <span v-if="r.is_featured" class="badge featured">精選</span>
        </div>
        <div class="item-actions">
          <button type="button" class="abtn ghost" :disabled="busy || i === 0" :aria-label="`${r[section.titleField]} 上移`" @click="move(i, -1)">↑</button>
          <button type="button" class="abtn ghost" :disabled="busy || i === rows.length - 1" :aria-label="`${r[section.titleField]} 下移`" @click="move(i, 1)">↓</button>
          <button
            type="button"
            class="abtn ghost"
            :disabled="busy || (!r.is_published && section.canPublish && !section.canPublish(r))"
            :title="!r.is_published && section.canPublish && !section.canPublish(r) ? section.publishBlockedReason : ''"
            @click="togglePublish(r)"
          >
            {{ r.is_published ? '下架' : '上架' }}
          </button>
          <button type="button" class="abtn" :disabled="busy" @click="startEdit(r)">編輯</button>
          <button type="button" class="abtn danger" :disabled="busy" @click="remove(r)">刪除</button>
        </div>
      </li>
    </ul>

    <div v-if="editing" class="editor-backdrop" @click.self="cancelEdit">
      <div class="editor" role="dialog" aria-modal="true" :aria-label="editing.id ? `編輯${section.hint}` : `新增${section.hint}`">
        <header class="editor-head">
          <h3>{{ editing.id ? `編輯${section.hint}` : `新增${section.hint}` }}</h3>
          <button type="button" class="abtn ghost" aria-label="關閉" @click="cancelEdit">×</button>
        </header>
        <AdminForm
          :key="editing.id || 'new'"
          :section="section"
          :row="editing.id ? editing : null"
          :suggestions="suggestions"
          :saving="busy"
          @save="save"
          @cancel="cancelEdit"
          @uploaded="uploadedThisEdit.push($event)"
        />
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import AdminForm from './AdminForm.vue'
import { mediaUrl } from '../../services/content'
import {
  listAll,
  saveRow,
  updateFields,
  deleteRow,
  orderChanges,
  moveItem,
  removeImages,
  imagePathsOf
} from '../../services/admin'

const props = defineProps({ section: { type: Object, required: true } })

const rows = ref([])
const loading = ref(true)
const loadError = ref('')
const busy = ref(false)
const editing = ref(null)
const message = ref(null)
let uploadedThisEdit = []

const suggestions = computed(() => {
  const out = {}
  for (const f of props.section.fields) {
    if (f.suggest) out[f.key] = [...new Set(rows.value.map((r) => r[f.key]).filter(Boolean))]
  }
  return out
})

function flash(text, type = 'ok') {
  message.value = { text, type }
  if (type === 'ok') setTimeout(() => message.value?.text === text && (message.value = null), 3000)
}

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    rows.value = await listAll(props.section.table)
  } catch (e) {
    loadError.value = e.message
  } finally {
    loading.value = false
  }
}

function startNew() {
  uploadedThisEdit = []
  editing.value = { id: null }
}
function startEdit(r) {
  uploadedThisEdit = []
  editing.value = r
}
async function cancelEdit() {
  // 編輯中上傳但沒存的圖，從 Storage 清掉
  const orphan = uploadedThisEdit
  uploadedThisEdit = []
  editing.value = null
  if (orphan.length) await removeImages(orphan)
}

async function save(row) {
  busy.value = true
  try {
    const before = editing.value?.id ? editing.value : null
    if (!row.id) row.sort_order = (rows.value.at(-1)?.sort_order || 0) + 10
    const saved = await saveRow(props.section.table, row)
    const i = rows.value.findIndex((r) => r.id === saved.id)
    if (i >= 0) rows.value.splice(i, 1, saved)
    else rows.value.push(saved)

    // 換掉或移除的圖、上傳了卻沒用到的圖，一起清掉
    const keep = new Set(imagePathsOf(props.section, saved))
    const stale = [...(before ? imagePathsOf(props.section, before) : []), ...uploadedThisEdit].filter((p) => !keep.has(p))
    uploadedThisEdit = []
    editing.value = null
    const err = await removeImages(stale)
    flash(err ? `已儲存，但舊圖片沒刪掉：${err}` : '已儲存', err ? 'error' : 'ok')
  } catch (e) {
    flash(`儲存失敗：${e.message}`, 'error')
  } finally {
    busy.value = false
  }
}

async function togglePublish(r) {
  busy.value = true
  try {
    const saved = await updateFields(props.section.table, r.id, { is_published: !r.is_published })
    rows.value.splice(rows.value.indexOf(r), 1, saved)
    flash(saved.is_published ? `「${saved[props.section.titleField]}」已上架` : `「${saved[props.section.titleField]}」已下架`)
  } catch (e) {
    flash(`更新失敗：${e.message}`, 'error')
  } finally {
    busy.value = false
  }
}

async function move(i, delta) {
  busy.value = true
  const previous = rows.value
  try {
    const next = moveItem(rows.value, i, delta)
    rows.value = next
    for (const c of orderChanges(next)) {
      await updateFields(props.section.table, c.id, { sort_order: c.sort_order })
    }
    rows.value = next.map((r, idx) => ({ ...r, sort_order: (idx + 1) * 10 }))
  } catch (e) {
    rows.value = previous
    flash(`排序失敗：${e.message}`, 'error')
    await load()
  } finally {
    busy.value = false
  }
}

async function remove(r) {
  const title = r[props.section.titleField]
  if (!window.confirm(`確定要刪除「${title}」嗎？刪除後無法復原（只想暫時不公開的話，請用「下架」）。`)) return
  busy.value = true
  try {
    await deleteRow(props.section.table, r.id)
    rows.value = rows.value.filter((x) => x.id !== r.id)
    const err = await removeImages(imagePathsOf(props.section, r))
    flash(err ? `已刪除，但圖片沒刪掉：${err}` : `已刪除「${title}」`, err ? 'error' : 'ok')
  } catch (e) {
    flash(`刪除失敗：${e.message}`, 'error')
  } finally {
    busy.value = false
  }
}

onMounted(load)
watch(
  () => props.section.key,
  () => {
    editing.value = null
    message.value = null
    load()
  }
)
</script>
