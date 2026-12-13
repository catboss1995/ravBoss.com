<template>
  <section class="admin-section account-settings">
    <header class="section-head">
      <h2><i class="fas fa-user-gear" aria-hidden="true"></i> 帳號設定</h2>
    </header>
    <p v-if="email" class="admin-muted">目前登入：{{ email }}</p>

    <form class="admin-form" novalidate @submit.prevent="save">
      <h3>設定／變更密碼</h3>
      <p class="help">
        設定好之後，登入頁就能直接用「信箱＋密碼」登入，不用每次收信。第一次設定也是在這裡，用登入連結登入後直接輸入新密碼即可。
      </p>
      <!-- 讓密碼管理工具知道這組密碼屬於哪個帳號 -->
      <input type="email" name="username" autocomplete="username" :value="email || ''" readonly hidden />
      <div class="field">
        <label for="acc-new-password" class="label">新密碼</label>
        <input
          id="acc-new-password"
          v-model="password"
          type="password"
          autocomplete="new-password"
          :minlength="MIN_PASSWORD_LENGTH"
          :maxlength="MAX_PASSWORD_LENGTH"
          class="input"
        />
        <p class="help">至少 {{ MIN_PASSWORD_LENGTH }} 個字元；建議用一句好記的長句，或交給密碼管理工具產生。</p>
      </div>
      <div class="field">
        <label for="acc-confirm-password" class="label">再輸入一次新密碼</label>
        <input
          id="acc-confirm-password"
          v-model="confirm"
          type="password"
          autocomplete="new-password"
          :maxlength="MAX_PASSWORD_LENGTH"
          class="input"
        />
      </div>
      <ul v-if="errors.length" class="errors" role="alert">
        <li v-for="e in errors" :key="e">{{ e }}</li>
      </ul>
      <p v-if="message" :class="['flash', message.type]" :role="message.type === 'error' ? 'alert' : 'status'">{{ message.text }}</p>
      <div class="form-actions">
        <button type="submit" class="abtn primary" :disabled="saving">{{ saving ? '更新中…' : '更新密碼' }}</button>
      </div>
    </form>
  </section>
</template>

<script setup>
import { ref } from 'vue'
import { MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH, validateNewPassword, updatePassword } from '../../services/admin'

defineProps({ email: { type: String, default: '' } })

const password = ref('')
const confirm = ref('')
const saving = ref(false)
const errors = ref([])
const message = ref(null)

async function save() {
  message.value = null
  errors.value = validateNewPassword(password.value, confirm.value)
  if (errors.value.length) return
  saving.value = true
  try {
    await updatePassword(password.value)
    password.value = ''
    confirm.value = ''
    message.value = { type: 'ok', text: '密碼已更新。下次可以直接用信箱＋密碼登入。' }
  } catch (e) {
    message.value = { type: 'error', text: e.message }
  } finally {
    saving.value = false
  }
}
</script>
