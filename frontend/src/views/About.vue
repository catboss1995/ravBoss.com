<style lang="scss" scoped>
@use "../styles/about.scss" as *;
</style>

<template>
  <div class="scene about">
    <h1 class="page-title">關於 About the Artist</h1>

    <!-- 攤開的冒險者檔案夾 -->
    <div class="folder leather">
      <aside class="portrait">
        <!-- 金色星盤：圓心對準畫裡的圓月，鳥巢和煙圈會蓋過刻度 -->
        <div class="astrolabe">
          <svg viewBox="-450 -450 900 900" aria-hidden="true">
            <defs>
              <radialGradient id="about-sky"><stop offset=".6" stop-color="#3b4a9c" /><stop offset="1" stop-color="#161a40" /></radialGradient>
            </defs>
            <circle r="372" fill="url(#about-sky)" />
            <g fill="none" stroke="#e2b96f">
              <circle r="300" stroke-width="3" />
              <circle r="372" stroke-width="5" />
              <circle r="384" stroke-width="1.5" stroke-opacity=".7" />
              <circle class="ticks" r="357" stroke-width="16" stroke-opacity=".75" pathLength="360" stroke-dasharray=".45 4.55" />
              <circle class="ticks" r="349" stroke-width="32" pathLength="360" stroke-dasharray=".7 29.3" />
            </g>
            <g class="rays" fill="#e2b96f">
              <path v-for="n in 24" :key="n" :transform="`rotate(${n * 15})`" :d="n % 2 ? 'M-3-394 0-420 3-394Z' : 'M-8-392 0-446 8-392Z'" />
            </g>
          </svg>
          <img v-halftone src="../assets/me-520.webp" :srcset="`${avatarSmall} 520w, ${avatarImage} 900w`" sizes="(max-width: 860px) 80vw, 400px" alt="貓大（烏鴉）的站主插圖" width="900" height="891" />
        </div>
        <h2 class="nameplate">烏鴉<i aria-hidden="true"></i>貓大</h2>
      </aside>

      <div class="paper record">
        <span class="nail" aria-hidden="true"></span>
        <p class="intro"><strong class="cap">歡</strong>迎查閱我的冒險者檔案！我是一位穿梭在現實與幻想之間的創作者，專精於將腦海中的奇幻世界透過畫筆帶到現實中。</p>

        <h3>冒險技能</h3>
        <ul class="skills">
            <li>奇幻插畫</li>
            <li>角色設定</li>
            <li>世界觀設計</li>
            <li>概念藝術</li>
            <li>委託創作</li>
        </ul>

        <h3>聯絡方式</h3>
        <p>
          想要進行委託或有任何疑問嗎？歡迎透過以下方式與我聯絡，讓我們一起踏上創作的冒險旅程！
        </p>
        <ul class="contact">
          <li>委託：請到 <router-link to="/commission">委託鐵匠鋪</router-link> 填寫委託表單</li>
          <li>其他事情：歡迎透過下方社群帳號私訊</li>
        </ul>
        <WaxSeal class="seal" />
      </div>

      <section class="tracks">
        <h3>社群連結</h3>
        <p>關注我的冒險足跡，獲取最新作品動態！</p>
        <div class="medals">
            <a href="https://www.plurk.com/ktv80607" target="_blank" rel="noopener noreferrer" class="medal">
              <i class="fa-solid fa-feather" aria-hidden="true"></i><span>Plurk</span>
            </a>
            <a href="https://bsky.app/profile/catbosstw.bsky.social" target="_blank" rel="noopener noreferrer" class="medal">
              <i class="fas fa-cloud" aria-hidden="true"></i><span>Bluesky</span>
            </a>
            <a href="https://www.instagram.com/fishbosscat/" target="_blank" rel="noopener noreferrer" class="medal">
              <i class="fab fa-instagram" aria-hidden="true"></i><span>Instagram</span>
            </a>
            <a href="https://www.artstation.com/catboss1995" target="_blank" rel="noopener noreferrer" class="medal">
              <i class="fab fa-artstation" aria-hidden="true"></i><span>ArtStation</span>
            </a>
            <a href="https://discord.gg/catboss1995" target="_blank" rel="noopener noreferrer" class="medal">
              <i class="fab fa-discord" aria-hidden="true"></i><span>Discord</span>
            </a>
            <a href="https://www.deviantart.com/catbosstw" target="_blank" rel="noopener noreferrer" class="medal">
              <i class="fa-brands fa-deviantart" aria-hidden="true"></i><span>Deviantart</span>
            </a>
        </div>
      </section>
    </div>
  </div>
</template>

<script>
import halftone from '../motion/halftone';
import WaxSeal from '../components/WaxSeal.vue';
import avatarImage from '../assets/me.webp';
import avatarSmall from '../assets/me-520.webp';

export default {
  name: "About",
  components: { WaxSeal },
  directives: { halftone },
  data: () => ({ avatarImage, avatarSmall })
};
</script>
