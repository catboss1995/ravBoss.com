<style lang="scss" scoped>
@use "./styles/navbar.scss" as *;
@use "./styles/anSpark.scss" as *;
</style>

<template>
  <div id="app">
    <!-- 羊皮紙毛邊用的濾鏡（styles/materials.scss 的 .paper） -->
    <svg class="tex-defs" aria-hidden="true">
      <filter id="torn-edge" x="-4%" y="-4%" width="108%" height="108%">
        <feTurbulence type="fractalNoise" baseFrequency=".022 .03" numOctaves="4" seed="4" />
        <feDisplacementMap in="SourceGraphic" scale="13" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
    <nav v-if="!$route.meta.admin" class="navbar">
      <div class="nav-container">
        <!-- 漢堡選單按鈕 (僅在移動設備顯示) -->
        <button type="button" class="hamburger-menu" :class="{ 'active': mobileMenuOpen }"
          :aria-expanded="mobileMenuOpen" :aria-label="mobileMenuOpen ? '關閉選單' : '開啟選單'" @click="toggleMobileMenu">
          <span></span>
          <span></span>
          <span></span>
        </button>

        <!-- 手機版標頭品牌（桌面隱藏） -->
        <router-link to="/" class="mobile-brand" @click="closeMobileMenu">
          <img src="./assets/LOGO-s.png" alt="" aria-hidden="true" />
          <span>RavBoss</span>
        </router-link>

        <!-- 導航選單 (在桌面顯示為水平，在移動設備點擊漢堡選單後顯示為垂直) -->
        <div class="nav-links" :class="{ 'active': mobileMenuOpen }">
          <!-- 左側選單項目 -->
          <div class="nav-group left-group">
            <router-link to="/portfolio" class="nav-link button-container forge-btn" @click="closeMobileMenu">
              <div class="nav-text">
                <div class="chinese">冒險相簿</div>
                <div class="english">Portfolio</div>
              </div>
            </router-link>
            <router-link to="/commission" class="nav-link button-container forge-btn" @click="closeMobileMenu">
              <div class="nav-text">
                <div class="chinese">委託鐵匠鋪</div>
                <div class="english">Commission</div>
              </div>
            </router-link>
            <router-link to="/terms" class="nav-link button-container forge-btn" @click="closeMobileMenu">
              <div class="nav-text">
                <div class="chinese">委託契約</div>
                <div class="english">Terms</div>
              </div>
            </router-link>
            <router-link to="/news" class="nav-link button-container forge-btn" @click="closeMobileMenu">
              <div class="nav-text">
                <div class="chinese">冒險日誌</div>
                <div class="english">Blog</div>
              </div>
            </router-link>
          </div>

          <!-- Logo (始終顯示在中間) -->
          <router-link to="/" class="nav-logo" @click="closeMobileMenu">
            <img ref="logoTilt" src="./assets/LOGO-s.png" alt="旅程起點 Journey Start" style="transform-style: preserve-3d; transform: translateZ(20px) !important;"/>
          </router-link>

          <!-- 右側選單項目 -->
          <div class="nav-group right-group">
            <router-link to="/store" class="nav-link button-container forge-btn" @click="closeMobileMenu">
              <div class="nav-text">
                <div class="chinese">公會市集</div>
                <div class="english">Goods</div>
              </div>
            </router-link>
            <router-link to="/about" class="nav-link button-container forge-btn" @click="closeMobileMenu">
              <div class="nav-text">
                <div class="chinese">工會資訊</div>
                <div class="english">About</div>
              </div>
            </router-link>
            <router-link to="/board" class="nav-link button-container forge-btn" @click="closeMobileMenu">
              <div class="nav-text">
                <div class="chinese">告示板</div>
                <div class="english">Board</div>
              </div>
            </router-link>
            <router-link to="/links" class="nav-link button-container forge-btn" @click="closeMobileMenu">
              <div class="nav-text">
                <div class="chinese">冒險者</div>
                <div class="english">Friends Links</div>
              </div>
            </router-link>
          </div>
        </div>

      </div>
    </nav>

    <main class="main-content">
      <SceneBackdrop v-if="!$route.meta.admin && $route.path !== '/'" />
      <router-view v-slot="{ Component }">
        <transition :name="navigated ? 'page' : 'none'" :css="navigated" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>

    <!-- 換頁時的劍光 -->
    <span v-if="slash" :key="slash" class="route-slash" aria-hidden="true" @animationend="slash = 0"></span>

    <footer v-if="!$route.meta.admin" class="footer">
      <EmberField :count="34" />
      <FooterSky />
      <div class="footer-badge" aria-hidden="true">
        <svg viewBox="0 0 160 160"><path id="ring" fill="none" d="M80 80m-60 0a60 60 0 1 1 120 0a60 60 0 1 1-120 0" /><circle cx="80" cy="80" r="76" /><circle cx="80" cy="80" r="51" /><text textLength="370"><textPath href="#ring">RAVBOSS ✦ FORGE &amp; TALES ✦ SINCE 2025 ✦</textPath></text></svg>
        <img src="./assets/LOGO-s.png" alt="" />
      </div>
      <p class="footer-name">RavBoss</p>
      <p class="footer-tagline">鴉行會・記錄每一個冒險瞬間與創作故事</p>
      <nav class="footer-nav" aria-label="頁尾導覽">
        <router-link to="/portfolio">冒險相簿</router-link>
        <router-link to="/commission">委託鐵匠鋪</router-link>
        <router-link to="/terms">委託契約</router-link>
        <router-link to="/news">冒險日誌</router-link>
        <router-link to="/store">公會市集</router-link>
        <router-link to="/about">工會資訊</router-link>
      </nav>
      <nav class="footer-nav footer-sites" aria-label="貓大的其他網站">
        <a :href="LUMINA_URL" target="_blank" rel="noopener noreferrer">靈光閣 Lumina Craft</a>
        <a :href="PARTS_URL" target="_blank" rel="noopener noreferrer">貓大的零件開發鋪</a>
      </nav>
      <p class="footer-copy">© 2025–{{ new Date().getFullYear() }} RavBoss｜鴉行會版權所有</p>
    </footer>
  </div>
</template>

<script>
import VanillaTilt from 'vanilla-tilt';
import EmberField from './components/EmberField.vue';
import FooterSky from './components/FooterSky.vue';
import SceneBackdrop from './components/SceneBackdrop.vue';
import { installSparks } from './motion/sparks';
import { motionAllowed } from './motion/env';
import { LUMINA_URL, PARTS_URL } from './services/tools';
export default {
  name: "App",
  components: { EmberField, FooterSky, SceneBackdrop },
  data() {
    return {
      LUMINA_URL,
      PARTS_URL,
      mobileMenuOpen: false,
      slash: 0,
      navigated: false // 第一次載入不做換頁淡入
    };
  },
  watch: {
    "$route.name"(to, from) {
      if (from) this.navigated = true;
      if (from && !this.$route.meta.admin && motionAllowed()) this.slash = Date.now();
    }
  },
  mounted() {
    // 使用 nextTick 確保 DOM 已渲染
    this.$nextTick(() => {
      this.initTilt();
    });
    
    window.addEventListener('resize', this.handleResize);
    this.removeSparks = installSparks();
  },
  
  beforeUnmount() {
    window.removeEventListener('resize', this.handleResize);
    if (this.removeSparks) this.removeSparks();
  },
  
  methods: {
    toggleMobileMenu() {
      this.mobileMenuOpen = !this.mobileMenuOpen;
      // 當選單打開時，禁止頁面滾動
      document.body.style.overflow = this.mobileMenuOpen ? 'hidden' : '';
    },
    
    closeMobileMenu() {
      if (this.mobileMenuOpen) {
        this.mobileMenuOpen = false;
        document.body.style.overflow = '';
      }
    },
    
    initTilt() {
      if (this.$refs.logoTilt && window.innerWidth > 768 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        
        // 確保沒有其他樣式覆蓋我們的 transform-style
        this.$refs.logoTilt.style.transformStyle = 'preserve-3d';
        
        // 使用更明顯的參數
        VanillaTilt.init(this.$refs.logoTilt, {
          max: 25,            // 增加最大傾斜角度
          speed: 300,         // 適中的速度
          scale: 1.1,         // 增加懸停時的縮放比例
          reset: true,        // 當鼠標離開時重置傾斜
          perspective: 800,   // 減小透視值，使 3D 效果更明顯
        });
      }
    },
    
    handleResize() {
      // 在視窗大小改變時關閉移動選單
      if (window.innerWidth > 768 && this.mobileMenuOpen) {
        this.mobileMenuOpen = false;
        document.body.style.overflow = '';
      }
      
      // 重新初始化 tilt 效果
      if (this.$refs.logoTilt && this.$refs.logoTilt.vanillaTilt) {
        this.$refs.logoTilt.vanillaTilt.destroy();
      }
      this.initTilt();
    }
  }
};
</script>