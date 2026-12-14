<script setup lang="ts">
import { computed, defineAsyncComponent, onUnmounted, ref, watch, type Component } from 'vue';
import '@vue-office/docx/lib/v3/index.css';
import '@vue-office/excel/lib/v3/index.css';

const props = defineProps<{ file: File }>();
const emit = defineEmits<{ close: [] }>();
const PdfPreview = defineAsyncComponent(() => import('./QuestionPdfPreview.vue'));
const viewers: Partial<Record<string, Component>> = {
  docx: defineAsyncComponent(() => import('@vue-office/docx/lib/v3/index.js').then(({ default: viewer }) => viewer as Component)),
  excel: defineAsyncComponent(() => import('@vue-office/excel/lib/v3/index.js').then(({ default: viewer }) => viewer as Component)),
};
const textTypes = new Set(['txt', 'json', 'md', 'csv', 'log', 'xml']);
const imageTypes = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp']);
const kind = computed(() => props.file.name.split('.').at(-1)?.toLowerCase() ?? '');
const viewer = computed(() => viewers[['xls', 'xlsx'].includes(kind.value) ? 'excel' : kind.value]);
const canPreview = computed(() => kind.value === 'pdf' || viewer.value || textTypes.has(kind.value) || imageTypes.has(kind.value));
const text = ref('');
const src = ref('');
const loading = ref(false);
const failed = ref(false);
let revision = 0;

function clearUrl() {
  if (src.value) URL.revokeObjectURL(src.value);
  src.value = '';
}
async function load() {
  const attempt = ++revision;
  clearUrl();
  failed.value = false;
  text.value = '';
  if (!canPreview.value) return;
  loading.value = true;
  try {
    if (textTypes.has(kind.value)) {
      const content = await props.file.text();
      if (attempt === revision) text.value = content;
    } else if (kind.value !== 'pdf') {
      src.value = URL.createObjectURL(props.file);
    }
  } catch {
    if (attempt === revision) failed.value = true;
  } finally {
    if (attempt === revision) loading.value = false;
  }
}
watch(() => props.file, load, { immediate: true });
onUnmounted(() => { revision++; clearUrl(); });
</script>

<template>
  <a-modal :visible="true" :title="file.name" width="min(880px, calc(100vw - 32px))" @cancel="emit('close')">
    <div class="preview-body">
      <p v-if="loading" role="status">正在加载预览</p>
      <div v-else-if="failed" class="preview-state" role="alert">
        <span>文件预览失败</span><a-button type="text" @click="load">重试</a-button>
      </div>
      <p v-else-if="!canPreview">该文件格式暂不支持预览</p>
      <pre v-else-if="textTypes.has(kind)">{{ text }}</pre>
      <img v-else-if="imageTypes.has(kind)" :src="src" :alt="file.name" @error="failed = true" />
      <Suspense v-else>
        <PdfPreview v-if="kind === 'pdf'" :file="file" @error="failed = true" />
        <component :is="viewer" v-else-if="src" class="office-preview" :src="src" @error="failed = true" />
        <template #fallback><p role="status">正在加载预览</p></template>
      </Suspense>
    </div>
    <template #footer><a-button class="app-btn-neutral-outline" @click="emit('close')">关闭</a-button></template>
  </a-modal>
</template>

<style scoped>
.preview-body { height: min(62dvh, 620px); overflow: auto; background: var(--app-surface); }
.preview-body p, .preview-state { text-align: center; color: var(--color-text-2); }
.preview-body pre { margin: 0; padding: 12px; white-space: pre-wrap; overflow-wrap: anywhere; }
.preview-body img { display: block; max-width: 100%; max-height: 100%; margin: auto; object-fit: contain; }
.office-preview { height: 100%; }
</style>
