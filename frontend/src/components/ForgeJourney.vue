<template>
  <section v-if="enabled" ref="section" class="forge" aria-label="捲動動畫：一把劍從鐵砧到附魔完成">
    <div ref="stage" class="forge-stage">
      <canvas ref="canvas" class="forge-canvas" aria-hidden="true"></canvas>

      <div class="forge-beat is-side" data-on="0,0,.16,.24">
        <p class="forge-kicker">The Forge</p>
        <h2>每一張圖，<br>都是打出來的</h2>
        <p>往下捲，看一把劍怎麼從爐火裡誕生。</p>
      </div>
      <div class="forge-beat is-center" data-on=".34,.42,.5,.58">
        <p class="forge-kicker">Gears &amp; Grit</p>
        <h2>反覆敲打，直到成形</h2>
        <p>草稿、修改、上色，一槌都不能少。</p>
      </div>
      <div class="forge-beat is-side" data-on=".78,.88,1,1">
        <p class="forge-kicker">Enchanted</p>
        <h2>劍已附魔，<br>等你來取</h2>
        <p>看看成品，或請鐵匠為你打造一件。</p>
        <div class="forge-actions">
          <router-link to="/portfolio" class="btn forge-main">翻閱冒險相簿</router-link>
          <router-link to="/commission" class="btn forge-ghost">委託鐵匠鋪</router-link>
        </div>
      </div>

      <button type="button" class="forge-skip" @click="skip">跳過動畫 ↓</button>
      <span class="forge-bar" aria-hidden="true"><i></i></span>
    </div>
  </section>
</template>

<script>
import { canRun3d } from '../motion/env'

export default {
  name: 'ForgeJourney',
  data() {
    return { enabled: canRun3d() }
  },
  mounted() {
    if (!this.enabled) return
    // 3D 程式快捲到時才下載
    this.io = new IntersectionObserver(
      ([en]) => {
        if (!en.isIntersecting) return
        this.io.disconnect()
        import('../motion/forgeScene')
          .then(({ createForgeScene }) => {
            if (this.gone) return null
            return createForgeScene({
              section: this.$refs.section,
              stage: this.$refs.stage,
              canvas: this.$refs.canvas
            })
          })
          .then((destroy) => {
            if (this.gone) destroy && destroy()
            else this.destroy = destroy
          })
          .catch((err) => {
            console.warn('鍛造動畫停用：', err)
            this.enabled = false
          })
      },
      { rootMargin: '60% 0px' }
    )
    this.io.observe(this.$refs.section)
  },
  beforeUnmount() {
    this.gone = true
    if (this.io) this.io.disconnect()
    if (this.destroy) this.destroy()
  },
  methods: {
    skip() {
      const nav = document.querySelector('.navbar')
      const bottom = this.$refs.section.getBoundingClientRect().bottom + window.scrollY
      window.scrollTo({ top: bottom - (nav ? nav.offsetHeight : 0), behavior: 'smooth' })
    }
  }
}
</script>

<style lang="scss" scoped>
.forge {
  position: relative;
  width: 100vw;
  height: 440vh;
  margin: 0 0 4.5rem calc(50% - 50vw);
}

.forge-stage {
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100svh;
  overflow: hidden;
  color: #fff;
  background: #140d08;
}

.forge-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity .9s;
}

.forge-stage.is-ready .forge-canvas { opacity: 1; }

.forge-beat {
  position: absolute;
  z-index: 2;
  top: 50%;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  text-shadow: 0 2px 24px rgba(10, 5, 2, .85);
  transform: translateY(calc(-50% + var(--y, 0px)));

  &:first-of-type:not([style]) { opacity: 1; visibility: visible; }
  &.is-on { pointer-events: auto; }

  h2 {
    margin: .4rem 0 .9rem;
    font-family: var(--font-serif);
    font-size: clamp(2rem, 4.4vw, 3.6rem);
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: .04em;
  }

  p { color: rgba(255, 255, 255, .8); font-size: 1.05rem; }

  .forge-kicker {
    color: #ffb060;
    font-family: var(--font-display);
    font-size: .95rem;
    letter-spacing: .28em;
    text-transform: uppercase;
  }
}

.is-side { left: max(2rem, calc(50% - 560px)); max-width: 480px; }
.is-center { top: 76%; right: 0; left: 0; padding: 0 1.5rem; text-align: center; }

.forge-stage.is-arcane .forge-kicker { color: #8fd0ff; }

.forge-actions { display: flex; flex-wrap: wrap; gap: 1rem; margin-top: 1.75rem; }
.forge-main { color: #1f1a15; background: linear-gradient(135deg, #d9bb83, var(--brass)); font-weight: 700; }
.forge-ghost { background: rgba(255, 255, 255, .08); border: 1px solid rgba(255, 255, 255, .5); }

.forge-skip {
  position: absolute;
  z-index: 3;
  right: 1.75rem;
  bottom: 1.5rem;
  padding: .5rem 1.1rem;
  color: #fff;
  font: inherit;
  font-size: .85rem;
  background: rgba(20, 13, 8, .55);
  border: 1px solid rgba(255, 255, 255, .3);
  border-radius: 999px;
  cursor: pointer;

  &:hover { background: rgba(168, 131, 74, .6); }
}

.forge-bar {
  position: absolute;
  z-index: 3;
  bottom: 2.3rem;
  left: 2rem;
  width: 150px;
  height: 3px;
  overflow: hidden;
  background: rgba(255, 255, 255, .18);
  border-radius: 3px;

  i {
    display: block;
    height: 100%;
    background: linear-gradient(90deg, #ff6a1a, #ffd27a 60%, #7cc6ff);
    transform: scaleX(0);
    transform-origin: left;
  }
}

@media (max-width: 768px) {
  .forge { height: 380vh; margin-bottom: 3rem; }
  .is-side { top: auto; right: 1.5rem; bottom: 90px; left: 1.5rem; transform: translateY(var(--y, 0px)); }
  .forge-beat p { font-size: .95rem; }
  .forge-bar { left: 1.5rem; width: 90px; }
  .forge-skip { right: 1.25rem; }
  .forge-actions .btn { padding: .65rem 1.2rem; font-size: .92rem; }
}
</style>
