<template>
  <section class="admin-section">
    <header class="section-head">
      <h2><i class="fas fa-fire" aria-hidden="true"></i> 鐵匠鋪狀態</h2>
    </header>
    <div v-if="loading" class="admin-muted">載入中…</div>
    <div v-else-if="loadError" class="flash error" role="alert">讀取失敗：{{ loadError }}</div>
    <form v-else class="admin-form" novalidate @submit.prevent="save">
      <div class="field">
        <label class="check"><input v-model="form.is_open" type="checkbox" /> 開放委託</label>
      </div>
      <div class="field">
        <label for="cs-note" class="label">狀態說明（公開頁顯示）</label>
        <input id="cs-note" v-model="form.status_note" type="text" class="input" placeholder="例如：目前排單 3 位，約 4 週交稿" />
      </div>
      <div class="field">
        <label for="cs-form" class="label">Google 表單網址</label>
        <input id="cs-form" v-model="form.form_url" type="url" class="input" placeholder="https://docs.google.com/forms/d/e/…/viewform" />
        <p class="help">在 Google 表單按「傳送」→ 連結圖示複製網址。要內嵌在頁面裡，請用完整的 docs.google.com 網址（forms.gle 短網址只能顯示按鈕）。</p>
      </div>
      <div class="field">
        <label class="check"><input v-model="form.embed_form" type="checkbox" /> 在委託頁內嵌表單（不勾選就只顯示「開啟委託表單」按鈕）</label>
      </div>
      <ul v-if="errors.length" class="errors" role="alert">
        <li v-for="e in errors" :key="e">{{ e }}</li>
      </ul>
      <p v-if="message" :class="['flash', message.type]" role="status">{{ message.text }}</p>
      <div class="form-actions">
        <button type="submit" class="abtn primary" :disabled="saving">{{ saving ? '儲存中…' : '儲存狀態' }}</button>
      </div>
    </form>
  </section>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { getCommissionSettings, saveCommissionSettings } from '../../services/admin'

const form = reactive({ is_open: false, status_note: '', form_url: '', embed_form: false })
const loading = ref(true)
const loadError = ref('')
const saving = ref(false)
const errors = ref([])
const message = ref(null)

onMounted(async () => {
  try {
    const s = await getCommissionSettings()
    if (s) Object.assign(form, { ...s, status_note: s.status_note || '', form_url: s.form_url || '' })
  } catch (e) {
    loadError.value = e.message
  } finally {
    loading.value = false
  }
})

async function save() {
  errors.value = []
  message.value = null
  const url = form.form_url.trim()
  if (url && !/^https:\/\//i.test(url)) errors.value.push('表單網址要以 https:// 開頭')
  if (form.is_open && !url) errors.value.push('開放委託前，請先填 Google 表單網址')
  if (errors.value.length) return
  saving.value = true
  try {
    await saveCommissionSettings({ ...form, form_url: url })
    message.value = { type: 'ok', text: '已儲存' }
  } catch (e) {
    message.value = { type: 'error', text: `儲存失敗：${e.message}` }
  } finally {
    saving.value = false
  }
}
</script>
