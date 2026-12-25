<style lang="scss" scoped>
@use "../styles/terms.scss" as *;
</style>

<template>
  <div class="scene terms">
    <!-- 目錄：桌機是掛在旁邊的木牌，手機變成可左右滑的一排 -->
    <nav class="toc" aria-label="契約目錄">
      <a
        v-for="s in sections"
        :key="s.id"
        :href="`#${s.id}`"
        :class="['toc-item', { active: current === s.id }]"
        :aria-current="current === s.id ? 'true' : undefined"
        @click.prevent="goTo(s.id)"
      >
        <i :class="['fas', s.icon]" aria-hidden="true"></i>{{ s.label }}
      </a>
    </nav>

    <article class="scroll">
      <span class="roll" aria-hidden="true"></span>
      <div class="scroll-body">
        <div class="sheet">
          <span class="vine" aria-hidden="true"></span>
          <span class="vine right" aria-hidden="true"></span>
          <header class="scroll-head">
            <img src="../assets/logo-ink.webp" alt="RavBoss" width="520" height="520" />
            <h1>契約卷軸</h1>
            <p>Terms &amp; Conditions</p>
          </header>

          <section id="workflow" class="route">
            <h2><Initial text="委託流程" red /> <span>Commission Process</span></h2>
            <ol>
              <li>
                <i class="fas fa-envelope" aria-hidden="true"></i>
                <strong>填寫委託表單</strong>
                <span><router-link to="/commission" class="link">前往委託鐵匠鋪填表</router-link></span>
              </li>
              <li>
                <i class="fas fa-reply" aria-hidden="true"></i>
                <strong>收取回信</strong>
                <span>確認報價與截稿日<br> 等細節項目</span>
              </li>
              <li>
                <i class="fas fa-file-alt" aria-hidden="true"></i>
                <strong>確認草稿</strong>
                <span><span class="highlight">修改次數</span><br> {{ FREE_REVISIONS }}次免費小改<br> 1次大改（另外報價）</span>
              </li>
              <li>
                <i class="fas fa-money-bill" aria-hidden="true"></i>
                <strong>繳交訂金</strong>
                <span><span class="highlight">3千元以下收全款<br>以上收{{ DEPOSIT }}訂金</span><br> <span class="link">收款方法?</span></span>
              </li>
              <li>
                <i class="fas fa-palette" aria-hidden="true"></i>
                <strong>製作</strong>
                <span>需要中途確認節點<br> 與討論歡迎提出</span>
              </li>
              <li>
                <i class="fas fa-check-circle" aria-hidden="true"></i>
                <strong>確認完稿</strong>
                <span>此流程僅接受小改<br> <span class="highlight">不接受大改</span></span>
              </li>
              <li>
                <i class="fas fa-credit-card" aria-hidden="true"></i>
                <strong>繳交尾款</strong>
                <span><span class="highlight">付齊剩下金額</span></span>
              </li>
              <li>
                <i class="fas fa-download" aria-hidden="true"></i>
                <strong>收取成品</strong>
                <span><span class="highlight">結案後不接受修改</span></span>
              </li>
            </ol>
            <aside class="margin-note">
              <strong>特殊案件說明</strong>
              如果案件較為特殊可討論客製化程度，其他領域，歡迎查看<router-link to="/links">合作夥伴</router-link>
            </aside>
          </section>

            <section id="scope" class="clause">
              <h2><Initial :text="'鍛造範圍'" :red="false" /></h2>
              <p>
                本鐵匠鋪提供包括但不限於奇幻插畫、角色設定、世界觀設計、
                概念藝術等創作服務。具體鍛造內容以雙方確認的鍛造契約為準。
              </p>
            </section>
            <section id="process" class="clause">
              <h2><Initial :text="'繪圖委託鍛造流程'" :red="true" /></h2>
              <ul>
                <li>冒險者提交鍛造需求和設計要求</li>
                <li>鐵匠評估材料成本並提供報價</li>
                <li>冒險者確認訂單並支付訂金（超過3千通常為總金額的{{ DEPOSIT }}）</li>
                <li>開始鍛造並定期回報進度</li>
                <li>完成道具並交付，冒險者支付尾款</li>
              </ul>
            </section>
            <section id="payment" class="clause">
              <h2><Initial :text="'付款條件'" :red="false" /></h2>
              <p>
                委託確認後需支付{{ DEPOSIT }}訂金，剩餘款項於作品完成交付時支付。
                我們接受銀行轉帳、PayPal等付款方式。逾期付款可能影響交付時程。
              </p>
            </section>
            <section id="modification" class="clause">
              <h2><Initial :text="'修改政策'" :red="true" /></h2>
              <p>
                每個委託項目包含最多{{ FREE_REVISIONS }}次免費小改（換色、細節修改）。
                超出免費修改次數的調整將收取額外費用。
                重大修改（如風格變更、重新繪製等）限草稿階段1次，費用另外報價；完稿後不接受大改。
              </p>
            </section>
            <section id="copyright" class="clause">
              <h2><Initial :text="'著作權與使用權'" :red="false" /></h2>
              <template v-for="g in LICENSE" :key="g.title">
                <h3>{{ g.title }}</h3>
                <ul>
                  <li v-for="item in g.items" :key="item">{{ item }}</li>
                </ul>
              </template>
            </section>
            <section id="delivery" class="clause">
              <h2><Initial :text="'交付與驗收'" :red="true" /></h2>
              <p>
                作品將以數位檔案形式交付，包含高解析度原檔和適用於不同用途的格式。
                客戶應在收到作品後7天內完成驗收，逾期視為驗收通過。
              </p>
            </section>
            <section id="cancel" class="clause">
              <h2><Initial :text="'取消政策'" :red="false" /></h2>
              <p>
                委託開始後如需取消，已支付的訂金將根據完成進度決定退還金額。
                已完成超過50%的工作將不予退還訂金。
              </p>
            </section>
            <section id="disclaimer" class="clause">
              <h2><Initial :text="'免責聲明'" :red="true" /></h2>
              <p>
                我們不對因作品使用而產生的任何直接或間接損失承擔責任。
                客戶應確保委託內容不侵犯他人權益，相關法律責任由客戶承擔。
              </p>
            </section>
            <section id="contact" class="clause">
              <h2><Initial :text="'聯絡資訊'" :red="false" /></h2>
              <p>
                如對本條款有任何疑問，請透過<router-link to="/commission">委託頁</router-link>的表單，
                或 <router-link to="/about">關於頁</router-link>列出的社群帳號私訊聯絡。
              </p>
            </section>

          <footer class="scroll-foot">
            <div>
              <p><strong>本條款最後更新日期：2026年12月26日</strong></p>
              <p>RavBoss 保留隨時修改本條款的權利，修改後的條款將在網站上公佈。</p>
            </div>
          </footer>
        </div>
      </div>
      <div class="roll-foot">
        <span class="roll" aria-hidden="true"></span>
        <svg class="ribbons" viewBox="0 0 120 150" aria-hidden="true">
          <path fill="#1f3570" d="M58 0 92 0 116 128 98 118 86 138z" /><path fill="#2f4f9a" d="M64 0 80 0 101 119 98 118 88 134z" />
          <path fill="#6d180f" d="M62 0 28 0 4 128 22 118 34 138z" /><path fill="#a5301f" d="M56 0 40 0 19 119 22 118 32 134z" />
          <path fill="none" stroke="#e2b96f" stroke-width="1.6" d="M88 2l23 120M66 6l20 124M32 2 9 122M54 6 34 130" />
        </svg>
        <WaxSeal class="hang-seal" />
      </div>
    </article>
  </div>
</template>

<script>
import Initial from '../components/Initial.vue'
import WaxSeal from '../components/WaxSeal.vue'
import { DEPOSIT, FREE_REVISIONS, LICENSE } from '../services/commissionTerms'

const sections = [
  { id: 'workflow', icon: 'fa-tasks', label: '委託流程' },
  { id: 'scope', icon: 'fa-hammer', label: '鍛造範圍' },
  { id: 'process', icon: 'fa-list-ol', label: '鍛造流程' },
  { id: 'payment', icon: 'fa-coins', label: '付款條件' },
  { id: 'modification', icon: 'fa-edit', label: '修改政策' },
  { id: 'copyright', icon: 'fa-copyright', label: '著作權' },
  { id: 'delivery', icon: 'fa-shipping-fast', label: '交付驗收' },
  { id: 'cancel', icon: 'fa-ban', label: '取消政策' },
  { id: 'disclaimer', icon: 'fa-shield-alt', label: '免責聲明' },
  { id: 'contact', icon: 'fa-envelope', label: '聯絡資訊' }
]

export default {
  name: 'Terms',
  components: { Initial, WaxSeal },
  data() {
    return { sections, current: 'workflow', DEPOSIT, FREE_REVISIONS, LICENSE }
  },
  mounted() {
    window.addEventListener('scroll', this.onScroll, { passive: true })
    this.onScroll()
  },
  beforeUnmount() {
    window.removeEventListener('scroll', this.onScroll)
  },
  methods: {
    goTo(id) {
      // 距離由 terms.scss 的 scroll-margin-top 控制，不會被導覽列蓋住
      const el = document.getElementById(id)
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    },
    onScroll() {
      let now = sections[0].id
      for (const s of sections) {
        const el = document.getElementById(s.id)
        if (el && el.getBoundingClientRect().top < 220) now = s.id
      }
      this.current = now
    }
  }
}
</script>
