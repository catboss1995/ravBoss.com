<template>
  <div class="image-field">
    <div class="preview">
      <img v-if="preview" :src="preview" alt="" />
      <span v-else class="empty"><i class="fas fa-image" aria-hidden="true"></i> 沒有圖片</span>
    </div>
    <div class="controls">
      <label class="abtn">
        <i class="fas fa-upload" aria-hidden="true"></i> {{ uploading ? '上傳中…' : modelValue ? '換一張' : '上傳圖片' }}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          :disabled="uploading"
          :aria-label="`${label}：選擇圖片`"
          @change="onFile"
        />
      </label>
      <button v-if="modelValue" type="button" class="abtn ghost" @click="$emit('update:modelValue', null)">移除</button>
    </div>
    <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { mediaUrl } from '../../services/content'
import { uploadImage } from '../../services/admin'

const props = defineProps({
  modelValue: { type: String, default: null },
  folder: { type: String, default: 'misc' },
  label: { type: String, default: '圖片' }
})
const emit = defineEmits(['update:modelValue', 'uploaded'])
const uploading = ref(false)
const error = ref('')
const preview = computed(() => mediaUrl(props.modelValue, 640))

async function onFile(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  error.value = ''
  uploading.value = true
  try {
    const path = await uploadImage(file, props.folder)
    emit('uploaded', path)
    emit('update:modelValue', path)
  } catch (err) {
    error.value = `上傳失敗：${err.message}`
  } finally {
    uploading.value = false
  }
}
</script>

<style scoped>
.image-field {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
}
.preview {
  width: 120px;
  height: 90px;
  border-radius: 6px;
  overflow: hidden;
  background: #f1ebe2;
  display: grid;
  place-items: center;
}
.preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.empty {
  color: #8a7a68;
  font-size: 0.85rem;
}
.controls {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.controls input[type='file'] {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}
.controls label:focus-within {
  outline: 3px solid #e0a84f;
}
.field-error {
  flex-basis: 100%;
  margin: 0;
  color: #b3261e;
}
</style>
