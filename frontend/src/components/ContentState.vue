<template>
  <div class="content-state" :class="`is-${status}`" role="status" aria-live="polite">
    <template v-if="status === 'loading'">
      <div class="spinner" aria-hidden="true"></div>
      <p>載入中…</p>
    </template>
    <template v-else-if="status === 'error'">
      <i class="fas fa-plug-circle-exclamation" aria-hidden="true"></i>
      <p class="content-state-title">暫時連不上內容資料庫</p>
      <p>請稍後重新整理頁面。</p>
      <button v-if="retry" type="button" class="btn" @click="retry">重新載入</button>
    </template>
    <template v-else>
      <i :class="['fas', icon]" aria-hidden="true"></i>
      <p class="content-state-title">{{ emptyTitle }}</p>
      <p v-if="emptyText">{{ emptyText }}</p>
      <slot />
    </template>
  </div>
</template>

<script>
// 公開頁的載入中／空的／連不上狀態。status: loading | empty | unconfigured | error
export default {
  name: 'ContentState',
  props: {
    status: { type: String, required: true },
    emptyTitle: { type: String, default: '內容準備中' },
    emptyText: { type: String, default: '這裡還沒有公開的內容，敬請期待。' },
    icon: { type: String, default: 'fa-feather' },
    retry: { type: Function, default: null }
  }
}
</script>

<style scoped>
/* 配合原版頁面：灰階、Cinzel 標題字、和各頁 .loading 一樣的轉圈 */
.content-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 3rem 1rem;
  color: #7f8c8d;
  text-align: center;
}
.content-state i {
  font-size: 2.5rem;
  color: #8f8f8f;
}
.content-state-title {
  margin: 0.25rem 0 0;
  font-family: 'Cinzel', serif;
  font-size: 1.2rem;
  font-weight: 700;
  color: #2c3e50;
}
.content-state p {
  margin: 0;
}
.spinner {
  width: 50px;
  height: 50px;
  margin-bottom: 0.5rem;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #313131;
  border-radius: 50%;
  animation: content-state-spin 1s linear infinite;
}
@keyframes content-state-spin {
  to {
    transform: rotate(360deg);
  }
}
.content-state .btn {
  margin-top: 0.75rem;
  padding: 0.6rem 1.4rem;
  border: none;
  border-radius: 6px;
  background: #474747;
  color: #fff;
  cursor: pointer;
}
.content-state .btn:hover {
  background: #313131;
}
@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation: none;
  }
}
</style>
