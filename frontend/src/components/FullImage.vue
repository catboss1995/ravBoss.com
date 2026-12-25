<template>
  <img :src="shown" :alt="alt" />
</template>

<script>
// 放大檢視：先顯示已經載好的小圖，原圖在背後下載好再換上，不會看到空白
export default {
  name: 'FullImage',
  props: { src: { type: String, required: true }, preview: { type: String, default: null }, alt: { type: String, default: '' } },
  data() {
    return { shown: this.preview || this.src }
  },
  watch: { src: 'load' },
  mounted() { this.load() },
  methods: {
    load() {
      this.shown = this.preview || this.src
      if (this.shown === this.src) return
      const want = this.src
      const img = new Image()
      img.onload = img.onerror = () => { if (this.src === want) this.shown = want }
      img.src = want
    }
  }
}
</script>
