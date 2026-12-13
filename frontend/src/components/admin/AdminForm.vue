<template>
  <form class="admin-form" novalidate @submit.prevent="submit">
    <div v-for="f in section.fields" :key="f.key" class="field" :class="`type-${f.type}`">
      <template v-if="f.type === 'bool'">
        <label class="check">
          <input
            v-model="draft[f.key]"
            type="checkbox"
            :disabled="f.key === 'is_published' && publishBlocked && !draft[f.key]"
          />
          {{ f.label }}
        </label>
        <p v-if="f.key === 'is_published' && publishBlocked" class="help warn">{{ section.publishBlockedReason }}</p>
      </template>

      <template v-else>
        <label :for="`f-${f.key}`" class="label">
          {{ f.label }}<span v-if="f.required" class="req" aria-hidden="true">*</span>
        </label>

        <input
          v-if="f.type === 'text' || f.type === 'url'"
          :id="`f-${f.key}`"
          v-model="draft[f.key]"
          :type="f.type === 'url' ? 'url' : 'text'"
          :placeholder="f.placeholder"
          :required="f.required"
          :list="f.suggest ? `dl-${f.key}` : undefined"
          class="input"
        />
        <datalist v-if="f.suggest" :id="`dl-${f.key}`">
          <option v-for="s in suggestions[f.key] || []" :key="s" :value="s" />
        </datalist>

        <textarea
          v-if="f.type === 'textarea'"
          :id="`f-${f.key}`"
          v-model="draft[f.key]"
          :rows="f.rows || 4"
          class="input"
        ></textarea>

        <input
          v-if="f.type === 'number'"
          :id="`f-${f.key}`"
          v-model="draft[f.key]"
          type="number"
          inputmode="numeric"
          :min="f.min"
          :max="f.max"
          class="input"
        />

        <input
          v-if="f.type === 'date'"
          :id="`f-${f.key}`"
          v-model="draft[f.key]"
          type="date"
          class="input"
        />

        <input
          v-if="f.type === 'datetime'"
          :id="`f-${f.key}`"
          v-model="draft[f.key]"
          type="datetime-local"
          class="input"
        />

        <select v-if="f.type === 'select'" :id="`f-${f.key}`" v-model="draft[f.key]" class="input">
          <option v-for="o in f.options" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>

        <input
          v-if="f.type === 'tags'"
          :id="`f-${f.key}`"
          v-model="tagText[f.key]"
          type="text"
          :placeholder="f.placeholder || '用逗號分隔'"
          class="input"
        />

        <ImageField
          v-if="f.type === 'image'"
          v-model="draft[f.key]"
          :folder="f.folder"
          :label="f.label"
          @uploaded="$emit('uploaded', $event)"
        />

        <div v-if="f.type === 'links'" class="rows">
          <div v-for="(l, i) in draft[f.key]" :key="i" class="row">
            <input v-model="l.label" type="text" placeholder="名稱，例如 Instagram" class="input" :aria-label="`連結 ${i + 1} 名稱`" />
            <input v-model="l.url" type="url" placeholder="https://…" class="input" :aria-label="`連結 ${i + 1} 網址`" />
            <button type="button" class="abtn ghost" :aria-label="`刪除連結 ${i + 1}`" @click="draft[f.key].splice(i, 1)">
              <i class="fas fa-trash" aria-hidden="true"></i>
            </button>
          </div>
          <button type="button" class="abtn ghost" @click="draft[f.key].push({ label: '', url: '' })">＋ 新增連結</button>
        </div>

        <div v-if="f.type === 'gallery'" class="rows">
          <div v-for="(g, i) in draft[f.key]" :key="i" class="gallery-row">
            <div class="row">
              <select v-model="g.type" class="input narrow" :aria-label="`項目 ${i + 1} 類型`">
                <option value="image">圖片</option>
                <option value="youtube">YouTube 影片</option>
              </select>
              <input v-model="g.title" type="text" placeholder="說明，例如：草稿階段" class="input" :aria-label="`項目 ${i + 1} 說明`" />
              <button type="button" class="abtn ghost" :disabled="i === 0" :aria-label="`項目 ${i + 1} 上移`" @click="moveGallery(f.key, i, -1)">↑</button>
              <button type="button" class="abtn ghost" :disabled="i === draft[f.key].length - 1" :aria-label="`項目 ${i + 1} 下移`" @click="moveGallery(f.key, i, 1)">↓</button>
              <button type="button" class="abtn ghost" :aria-label="`刪除項目 ${i + 1}`" @click="draft[f.key].splice(i, 1)">
                <i class="fas fa-trash" aria-hidden="true"></i>
              </button>
            </div>
            <input
              v-if="g.type === 'youtube'"
              v-model="g.url"
              type="url"
              placeholder="https://youtu.be/…"
              class="input"
              :aria-label="`項目 ${i + 1} YouTube 網址`"
            />
            <ImageField v-else v-model="g.url" :folder="f.folder" :label="`項目 ${i + 1}`" @uploaded="$emit('uploaded', $event)" />
          </div>
          <button type="button" class="abtn ghost" @click="draft[f.key].push({ type: 'image', url: '', title: '' })">＋ 新增圖片或影片</button>
        </div>
      </template>

      <p v-if="f.help" class="help">{{ f.help }}</p>
    </div>

    <ul v-if="errors.length" class="errors" role="alert">
      <li v-for="e in errors" :key="e">{{ e }}</li>
    </ul>

    <div class="form-actions">
      <button type="submit" class="abtn primary" :disabled="saving">{{ saving ? '儲存中…' : '儲存' }}</button>
      <button type="button" class="abtn ghost" :disabled="saving" @click="$emit('cancel')">取消</button>
    </div>
  </form>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import ImageField from './ImageField.vue'
import { normalizeRow, validateRow } from './adminSchema'
import { moveItem } from '../../services/admin'

const props = defineProps({
  section: { type: Object, required: true },
  row: { type: Object, default: null },
  suggestions: { type: Object, default: () => ({}) },
  saving: { type: Boolean, default: false }
})
const emit = defineEmits(['save', 'cancel', 'uploaded'])

function toLocalInput(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const base = { ...props.section.defaults(), ...(props.row || {}) }
const draft = reactive(JSON.parse(JSON.stringify(base)))
const tagText = reactive({})
for (const f of props.section.fields) {
  if (f.type === 'tags') tagText[f.key] = (draft[f.key] || []).join(', ')
  if ((f.type === 'links' || f.type === 'gallery') && !Array.isArray(draft[f.key])) draft[f.key] = []
  if (f.type === 'datetime') draft[f.key] = toLocalInput(draft[f.key])
  if (f.type === 'number' && draft[f.key] == null) draft[f.key] = ''
  if (f.type === 'date') draft[f.key] = draft[f.key] ? String(draft[f.key]).slice(0, 10) : ''
}
const errors = ref([])

const publishBlocked = computed(() => props.section.canPublish && !props.section.canPublish(draft))

function moveGallery(key, i, delta) {
  draft[key] = moveItem(draft[key], i, delta)
}

function submit() {
  const merged = { ...draft }
  for (const k of Object.keys(tagText)) merged[k] = tagText[k]
  const row = normalizeRow(props.section, merged)
  errors.value = validateRow(props.section, row)
  if (errors.value.length) return
  emit('save', row)
}
</script>
