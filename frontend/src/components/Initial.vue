<template>
  <!-- 手抄本的彩繪首字：第一個字放大放進金框，其餘照常；讀屏軟體仍讀到完整標題 -->
  <span class="illum" :aria-label="text" role="text"><span :class="['initial', { red }]" aria-hidden="true">{{ text[0] }}</span><span aria-hidden="true">{{ text.slice(1) }}</span></span>
</template>

<script>
export default {
  name: 'Initial',
  props: { text: { type: String, required: true }, red: Boolean }
}
</script>

<style scoped>
.illum { display: inline-flex; align-items: center; gap: .28em; letter-spacing: .08em; }
.initial {
  display: grid;
  place-items: center;
  width: 1.72em;
  height: 1.72em;
  color: #f6d88c;
  font-size: 1.75em;
  line-height: 1;
  letter-spacing: 0;
  background: url('../assets/initial-blue.svg') center / 100%;
  text-shadow: 0 1px 0 #6b430f, 0 2px 0 #4a2c08, 0 0 6px rgba(20, 10, 0, .8);
  filter: drop-shadow(0 2px 2px rgba(60, 30, 8, .45));
}
.initial.red { background-image: url('../assets/initial-red.svg'); }
</style>
