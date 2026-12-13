<template>
  <div class="admin">
    <!-- 尚未設定 Supabase -->
    <div v-if="!configured" class="admin-card">
      <h1>內容管理後台</h1>
      <p v-if="problem === 'secret-key'" class="flash error">
        VITE_SUPABASE_ANON_KEY 填成了 service_role（secret）key。這種 key 會略過所有權限檢查，絕對不能放在前端；請改成 anon（publishable）key。
      </p>
      <p v-else>這個網站還沒連上 Supabase，所以後台暫時不能用。</p>
      <p>設定方式請看 repo 裡的 <code>docs/supabase-setup.md</code>。</p>
    </div>

    <div v-else-if="phase === 'checking'" class="admin-card"><p class="admin-muted">確認登入狀態…</p></div>

    <!-- 登入 -->
    <div v-else-if="phase === 'signed-out'" class="admin-card">
      <h1>內容管理後台</h1>
      <!-- 主要：信箱＋密碼 -->
      <template v-if="loginMode === 'password'">
        <form class="login-form" @submit.prevent="loginWithPassword">
          <label for="admin-email" class="label">管理員信箱</label>
          <input id="admin-email" v-model="email" type="email" autocomplete="username" required class="input" />
          <label for="admin-password" class="label">密碼</label>
          <input
            id="admin-password"
            v-model="password"
            type="password"
            autocomplete="current-password"
            required
            class="input"
          />
          <button type="submit" class="abtn primary" :disabled="signingIn">{{ signingIn ? '登入中…' : '登入' }}</button>
        </form>
        <p v-if="authError" class="flash error" role="alert">{{ authError }}</p>
        <p class="login-alt">
          <button type="button" class="link-button" @click="switchMode('magic')">忘記密碼？寄登入連結給我</button>
        </p>
      </template>

      <!-- 備援：寄登入連結（magic link） -->
      <template v-else-if="!linkSent">
        <p>輸入管理員信箱，我們會寄一封登入連結給你，點信裡的連結就會回到這裡並登入。登入後可以到「帳號設定」重新設定密碼。</p>
        <form class="login-form" @submit.prevent="requestLink">
          <label for="admin-email-link" class="label">管理員信箱</label>
          <input id="admin-email-link" v-model="email" type="email" autocomplete="email" required class="input" />
          <button type="submit" class="abtn primary" :disabled="sending">{{ sending ? '寄送中…' : '寄登入連結' }}</button>
        </form>
        <p v-if="authError" class="flash error" role="alert">{{ authError }}</p>
        <p class="login-alt">
          <button type="button" class="link-button" @click="switchMode('password')">← 改用密碼登入</button>
        </p>
      </template>
      <template v-else>
        <p class="flash ok" role="status">如果這個信箱是管理員帳號，登入連結已經寄出。請到信箱點連結（記得看垃圾郵件匣）。</p>
        <p class="admin-muted">請用同一個瀏覽器開啟連結。登入後可以到「帳號設定」設定新密碼。</p>
        <p class="login-alt">
          <button type="button" class="link-button" @click="linkSent = false">換一個信箱</button>
          <button type="button" class="link-button" @click="switchMode('password')">← 改用密碼登入</button>
        </p>
      </template>
    </div>

    <!-- 登入了但不是管理員 -->
    <div v-else-if="phase === 'not-admin'" class="admin-card">
      <h1>沒有管理權限</h1>
      <p>目前登入的帳號（{{ session?.user?.email }}）不在管理員名單裡。</p>
      <p class="admin-muted">要把信箱加進名單，請照 <code>docs/supabase-setup.md</code> 在 Supabase SQL Editor 執行。</p>
      <button type="button" class="abtn" @click="logout">登出</button>
    </div>

    <!-- 後台 -->
    <div v-else class="admin-shell">
      <header class="admin-top">
        <h1>內容管理</h1>
        <div class="admin-user">
          <span class="admin-muted">{{ session?.user?.email }}</span>
          <router-link to="/" class="abtn ghost">回網站</router-link>
          <button type="button" class="abtn ghost" @click="logout">登出</button>
        </div>
      </header>

      <nav class="admin-nav" aria-label="後台區塊">
        <router-link
          v-for="s in navItems"
          :key="s.key"
          :to="`/admin/${s.key}`"
          :class="['admin-tab', { active: current === s.key }]"
          :aria-current="current === s.key ? 'page' : undefined"
        >
          <i :class="['fas', s.icon]" aria-hidden="true"></i> {{ s.label }}
        </router-link>
      </nav>

      <AccountSettings v-if="current === 'account'" :email="session?.user?.email" />
      <div v-else-if="current === 'commission'" class="commission-admin">
        <CommissionSettings />
        <AdminSection :section="sectionByKey.commission_prices" />
      </div>
      <AdminSection v-else :section="sectionByKey[current]" />
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AdminSection from '../../components/admin/AdminSection.vue'
import CommissionSettings from '../../components/admin/CommissionSettings.vue'
import AccountSettings from '../../components/admin/AccountSettings.vue'
import { sections, sectionByKey } from '../../components/admin/adminSchema'
import { isSupabaseConfigured, supabaseProblem } from '../../lib/supabase'
import {
  sendMagicLink,
  signInWithPassword,
  authErrorMessage,
  getSession,
  onAuthChange,
  signOut,
  checkIsAdmin
} from '../../services/admin'
import '../../styles/admin.scss'

const route = useRoute()
const router = useRouter()
const configured = isSupabaseConfigured
const problem = supabaseProblem

const navItems = [
  ...sections.filter((s) => s.key !== 'commission_prices'),
  { key: 'commission', label: '委託鐵匠鋪', icon: 'fa-fire' },
  { key: 'account', label: '帳號設定', icon: 'fa-user-gear' }
]
const current = computed(() => {
  const key = route.params.section
  return navItems.some((s) => s.key === key) ? key : 'works'
})

const phase = ref('checking')
const session = ref(null)
const email = ref('')
const password = ref('')
const loginMode = ref('password')
const signingIn = ref(false)
const sending = ref(false)
const linkSent = ref(false)
const authError = ref('')
let unsubscribe = null

async function evaluate(s) {
  session.value = s
  if (!s) {
    phase.value = 'signed-out'
    return
  }
  phase.value = 'checking'
  try {
    phase.value = (await checkIsAdmin()) ? 'admin' : 'not-admin'
  } catch (e) {
    authError.value = `確認權限失敗：${e.message}`
    phase.value = 'signed-out'
  }
}

function switchMode(mode) {
  loginMode.value = mode
  linkSent.value = false
  authError.value = ''
}

async function loginWithPassword() {
  authError.value = ''
  signingIn.value = true
  try {
    const s = await signInWithPassword(email.value, password.value)
    password.value = ''
    if (phase.value === 'signed-out') await evaluate(s)
  } catch (e) {
    authError.value = e.message
  } finally {
    signingIn.value = false
  }
}

async function requestLink() {
  authError.value = ''
  sending.value = true
  try {
    await sendMagicLink(email.value)
    linkSent.value = true
  } catch (e) {
    // 不是管理員帳號時 Supabase 會回錯誤；為了不洩漏哪些信箱存在，畫面一樣顯示「已寄出」
    if (/signups not allowed|user not found|otp_disabled/i.test(e.message)) linkSent.value = true
    else if (/rate limit|too many|429/i.test(e.message)) authError.value = authErrorMessage(e)
    else authError.value = '寄送失敗，請稍後再試。'
  } finally {
    sending.value = false
  }
}

async function logout() {
  await signOut()
  await evaluate(null)
}

onMounted(async () => {
  if (!configured) return
  document.title = '內容管理｜RavBoss.com'
  try {
    await evaluate(await getSession())
  } catch (e) {
    authError.value = e.message
    phase.value = 'signed-out'
  }
  unsubscribe = onAuthChange((s) => {
    // token 自動更新時使用者沒變，只換 session，不重新檢查（避免畫面閃回「確認中」、編輯到一半被關掉）
    if ((s?.user?.id || null) === (session.value?.user?.id || null)) session.value = s
    else evaluate(s)
  })
  // 登入連結回來時網址會帶 ?code=…，換完 session 後清掉
  if (route.query.code) router.replace({ path: route.path })
})
onBeforeUnmount(() => unsubscribe?.())

watch(
  () => route.params.section,
  (v) => {
    if (v && !navItems.some((s) => s.key === v)) router.replace('/admin/works')
  }
)
</script>
