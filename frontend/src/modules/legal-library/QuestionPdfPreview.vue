<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { getDocument, GlobalWorkerOptions, type PDFDocumentLoadingTask, type PDFDocumentProxy, type RenderTask } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

const props = defineProps<{ file: File }>();
const emit = defineEmits<{ error: [] }>();
const canvas = ref<HTMLCanvasElement>();
const pageNumber = ref(1);
const pageCount = ref(0);
const loading = ref(true);
let documentTask: PDFDocumentLoadingTask | undefined;
let pdf: PDFDocumentProxy | undefined;
let renderTask: RenderTask | undefined;
let disposed = false;

async function renderPage() {
  const target = canvas.value;
  if (!pdf || !target) return;
  loading.value = true;
  try {
    const page = await pdf.getPage(pageNumber.value);
    if (disposed) return;
    const original = page.getViewport({ scale: 1 });
    const scale = Math.min(2, 1600 / Math.max(original.width, original.height));
    const viewport = page.getViewport({ scale });
    target.width = Math.ceil(viewport.width);
    target.height = Math.ceil(viewport.height);
    renderTask = page.render({ canvas: target, viewport });
    await renderTask.promise;
    page.cleanup();
  } catch {
    if (!disposed) emit('error');
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  try {
    const data = await props.file.arrayBuffer();
    if (disposed) return;
    GlobalWorkerOptions.workerSrc = workerUrl;
    documentTask = getDocument({ data });
    pdf = await documentTask.promise;
    if (disposed) return;
    pageCount.value = pdf.numPages;
    await renderPage();
  } catch {
    if (!disposed) emit('error');
  }
});
watch(pageNumber, renderPage);
onBeforeUnmount(() => {
  disposed = true;
  renderTask?.cancel();
  void documentTask?.destroy().catch(() => {});
});
</script>

<template>
  <div v-if="pageCount > 1" class="pdf-controls">
    <a-button class="app-btn-neutral-outline" :disabled="loading || pageNumber === 1" @click="pageNumber--">上一页</a-button>
    <span>{{ pageNumber }} / {{ pageCount }}</span>
    <a-button class="app-btn-neutral-outline" :disabled="loading || pageNumber === pageCount" @click="pageNumber++">下一页</a-button>
  </div>
  <p v-if="loading" role="status">正在加载预览</p>
  <canvas v-show="!loading" ref="canvas" :aria-label="'PDF 第 ' + pageNumber + ' 页'" />
</template>

<style scoped>
.pdf-controls { display: flex; align-items: center; justify-content: center; gap: 12px; padding: 8px; }
p { text-align: center; color: var(--color-text-2); }
canvas { display: block; max-width: 100%; height: auto; margin-inline: auto; }
</style>
