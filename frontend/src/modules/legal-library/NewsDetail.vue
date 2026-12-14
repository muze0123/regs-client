<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref, shallowRef, watch } from 'vue';
import { useRoute } from 'vue-router';
import { IconArrowLeft, IconDownload } from '@arco-design/web-vue/es/icon';
import { Message } from '@arco-design/web-vue';
import AppEmpty from '../../shared/components/AppEmpty.vue';
import AttachmentList from '../../shared/components/AttachmentList.vue';
import { download } from './questionExports';
import PageActionBar from './PageActionBar.vue';
import { displayDate, loadRegulations, versionLabel, type Regulation } from './regulations';
import { draftDetail, draftId, newsId, recorderNews, recorderDetail, recorderSections, type NewsSection } from './newsDetails';

defineProps<{ navigation?: HTMLElement }>();
const route = useRoute();
const rows = shallowRef<Regulation[]>([]);
const loading = ref(true);
const failed = ref(false);
const exporting = ref(false);
const item = computed(() => rows.value.find(row => newsId(row) === route.query.id));
const isRecorder = computed(() => route.query.id === recorderNews.id);
const detail = computed(() => {
  if (isRecorder.value) return recorderDetail;
  if (route.query.id === draftId) return draftDetail;
  return undefined;
});
const AttachmentPreview = defineAsyncComponent(() => import('./QuestionAttachmentPreview.vue'));
const preview = shallowRef<File>();
const attachments = shallowRef<File[]>([]);
const attachmentFailed = ref(false);
const retry = ref(0);
watch([item, retry], async ([row], _, onCleanup) => {
  preview.value = undefined;
  attachments.value = [];
  attachmentFailed.value = false;
  if (!row || !detail.value) return;
  const controller = new AbortController();
  onCleanup(() => controller.abort());
  try {
    const response = await fetch(import.meta.env.BASE_URL + 'news/' + newsId(row) + '.pdf', { signal: controller.signal });
    const blob = await response.blob();
    if (!response.ok || await blob.slice(0, 5).text() !== '%PDF-') throw new Error('Invalid PDF');
    if (!controller.signal.aborted) {
      attachments.value = [new File([blob], row.title + '（资讯摘要）.pdf', { type: 'application/pdf' })];
    }
  } catch {
    if (!controller.signal.aborted) attachmentFailed.value = true;
  }
});

const returnTo = computed(() => {
  const from = route.query.from;
  return typeof from === 'string' && from.startsWith('/client/legalLibrary/news?') ? from : '/client/legalLibrary/news';
});
const title = computed(() => item.value && [item.value.number, item.value.title || item.value.originalTitle].filter(Boolean).join(' '));
const metadata = computed(() => {
  const row = item.value;
  if (!row) return [];
  return [
    ['版本', versionLabel(row.versions[0] || '—')], ['国家/组织', row.jurisdiction],
    ['资讯状态', row.status], ['发布时间', displayDate(row.published)], ['生效时间', displayDate(row.effective)],
    ['影响产品', detail.value?.product || '—'], ['影响车型', row.vehicles || '—'],
  ];
});
// The source draft shows headings only. Keep missing article text distinct from regulation metadata.
const sections = computed<NewsSection[]>(() => isRecorder.value ? recorderSections
  : recorderSections.map(({ label }) => ({ label, paragraphs: ['—'] })));
const schedule = computed(() => [
  ['文件发布时间', detail.value?.filePublished || '—'],
  ['对已认证车型的生效时间', detail.value?.certified || '—'],
  ['对新认证车型的生效时间', detail.value?.newlyCertified || '—'],
]);

async function load() {
  loading.value = true;
  failed.value = false;
  try {
    rows.value = [recorderNews, ...await loadRegulations()];
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
}
onMounted(load);

async function exportNews() {
  if (exporting.value || !item.value) return;
  exporting.value = true;
  const data = [['资讯详情', title.value], ...metadata.value, ['主要内容'], ...sections.value.map(section => {
    const points = section.points?.map((point, index) => (index + 1) + '. ' + point) ?? [];
    return [section.label, [...section.paragraphs, ...points].join('\n')];
  }),
    ['实施时间'], ...schedule.value, ['附件', attachments.value[0]?.name || '—'], ['原附件名称', detail.value?.attachment || '—']];
  try {
    const { Workbook } = await import('exceljs');
    const workbook = new Workbook();
    const sheet = workbook.addWorksheet('资讯详情');
    sheet.addRows(data);
    sheet.getColumn(1).width = 32;
    sheet.getColumn(2).width = 80;
    sheet.getColumn(2).alignment = { wrapText: true };
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([await workbook.xlsx.writeBuffer()]));
    link.download = data[0][1] + '.xlsx';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  } catch {
    Message.error('资讯导出失败，请重试');
  } finally {
    exporting.value = false;
  }
}
</script>

<template>
  <PageActionBar :navigation="navigation">
    <nav class="back-navigation" aria-label="面包屑">
      <router-link class="back-link" :to="returnTo"><icon-arrow-left />法规资讯</router-link>
      <span class="breadcrumb-divider">/</span>
      <h1 class="back-current">资讯详情</h1>
    </nav>
    <a-button v-if="item" class="app-btn-neutral-outline" :loading="exporting" @click="exportNews">
      <template #icon><icon-download /></template>导出
    </a-button>
  </PageActionBar>
  <section v-if="loading" class="detail-surface detail-state"><a-skeleton animation><a-skeleton-line :rows="4" /></a-skeleton></section>
  <section v-else-if="failed" class="detail-surface detail-state">
    <a-result status="error" title="资讯加载失败"><template #extra><a-button @click="load">重新加载</a-button></template></a-result>
  </section>
  <section v-else-if="!item" class="detail-surface detail-state"><AppEmpty description="未找到该资讯" /></section>
  <template v-else>
    <section class="detail-surface summary">
      <h1>{{ title }}</h1>
      <dl class="metadata">
        <div v-for="[label, value] in metadata" :key="label"><dt>{{ label }}</dt><dd>{{ value }}</dd></div>
      </dl>
    </section>
    <article class="detail-surface summary">
      <h2>主要内容</h2>
      <section v-for="section in sections" :key="section.label">
        <h3>{{ section.label }}</h3>
        <p v-for="paragraph in section.paragraphs" :key="paragraph">{{ paragraph }}</p>
        <ol v-if="section.points">
          <li v-for="point in section.points" :key="point">{{ point }}</li>
        </ol>
      </section>
    </article>
    <section class="detail-surface summary">
      <h2>实施时间</h2>
      <dl class="schedule">
        <div v-for="[label, value] in schedule" :key="label"><dt>{{ label }}：</dt><dd>{{ value }}</dd></div>
      </dl>
    </section>
    <section class="detail-surface summary">
      <h2>附件</h2>
      <template v-if="detail">
        <AttachmentList v-if="attachments.length" :files="attachments" downloadable
          @preview="preview = $event" @download="download($event, $event.name)" />
        <a-button v-else-if="attachmentFailed" @click="retry++">重新加载附件</a-button>
        <a-spin v-else />
        <a v-if="detail.source" class="source" :href="detail.source" target="_blank" rel="noopener">前往原系统查看原件</a>
        <AttachmentPreview v-if="preview" :file="preview" @close="preview = undefined" />
      </template>
      <p v-else>暂无附件</p>
    </section>
  </template>
</template>

<style scoped src="./detailSummary.css"></style>
<style scoped>
h2 { margin: 0 0 16px; font-size: 16px; font-weight: 600; line-height: 24px; }
article section { padding: 12px; border-radius: 8px; background: color-mix(in srgb, var(--app-surface-soft) 55%, var(--app-surface)); color: var(--color-text-2); line-height: 1.5; }
article section + section { margin-top: 16px; }
article p, article ol { margin: 12px 0 0; color: inherit; line-height: inherit; }
article ol { padding-left: 40px; list-style: decimal; }
h3 { margin: 0; color: var(--color-text-1); font-size: 14px; line-height: 22px; font-weight: 600; }
p { margin: 0; line-height: 24px; color: var(--color-text-3); }
.schedule { display: grid; gap: 12px; margin: 0; }
.schedule div { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px; }
.source { display: inline-block; margin-top: 8px; color: var(--app-accent); text-decoration: none; }
</style>
