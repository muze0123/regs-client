<script setup lang="ts">
import translationDemoDocx from '../../assets/legal-library/documents/demo-translation.docx?url&no-inline';
import translationDemoPdf from '../../assets/legal-library/documents/demo-translation.pdf?url';
import originalDemoDocx from '../../assets/legal-library/documents/demo-original.docx?url&no-inline';
import originalDemoPdf from '../../assets/legal-library/documents/demo-original.pdf?url';
import sasoOriginalPdf from '../../assets/legal-library/documents/saso-ds-2864-2026.pdf?url';
import PageActionBar from './PageActionBar.vue';
import { computed, onMounted, reactive, ref, shallowRef, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Message } from '@arco-design/web-vue';
import { IconArrowLeft, IconDown, IconExport, IconFile, IconFullscreen, IconStar, IconStarFill } from '@arco-design/web-vue/es/icon';
import { displayDate, hasTranslation, loadRegulations, useRegulationFavorites, type Regulation } from './regulations';
import { useAuthStore } from '../auth/stores/auth';
import QuestionList from './QuestionList.vue';
import AppEmpty from '../../shared/components/AppEmpty.vue';
import { loadRegulationQuestions, type RegulationQuestion } from './questions';

defineProps<{ navigation?: HTMLElement }>();
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const saved = useRegulationFavorites();
const records = shallowRef<Regulation[]>([]);
const loading = ref(true);
const failed = ref(false);
const item = computed(() => records.value.find(({ id }) => id === route.query.id));
const documentTabs = computed(() => {
  const tabs = [{ key: 'original', title: '原文' }];
  if (item.value && hasTranslation(item.value)) tabs.push({ key: 'translation', title: '译文' });
  return tabs;
});
const currentDocument = computed(() => documentTabs.value.find(doc => doc.key === route.query.tab) ?? documentTabs.value[0]);
const tab = computed(() => route.query.tab === 'qa' ? 'qa' : currentDocument.value.key);
const isFavorite = computed(() => Boolean(item.value && saved.favorites.includes(item.value.id)));
const version = computed(() => item.value?.versions.find((entry) => entry === route.query.version) ?? item.value?.versions[0]);
const documentFullscreen = ref(false);
const newQuestions = shallowRef<RegulationQuestion[]>([]);
watch(() => [item.value?.id, auth.currentUser?.id] as const, async ([regulationId, userId], _, onCleanup) => {
  newQuestions.value = [];
  if (!regulationId || !userId) return;
  let current = true;
  onCleanup(() => { current = false; });
  try {
    const savedQuestions = await loadRegulationQuestions(userId, regulationId);
    if (current) newQuestions.value = savedQuestions;
  } catch {
    if (current && tab.value === 'qa') Message.error('答疑记录未能加载，请刷新重试');
  }
});
const exportOpen = ref(false);
const regulationDocuments: Record<string, Record<string, Partial<Record<'PDF' | 'Word', string>>>> = {
  'saso-ds-2864-2026/2026': { original: { PDF: sasoOriginalPdf } },
  'demo-reg-001/V1.0': {
    original: { PDF: originalDemoPdf, Word: originalDemoDocx },
    translation: { PDF: translationDemoPdf, Word: translationDemoDocx },
  },
};

const versionDocuments = computed(() =>
  item.value ? regulationDocuments[item.value.id + '/' + version.value] : undefined,
);
const selectedPdf = computed(() => versionDocuments.value?.[currentDocument.value.key]?.PDF);

function exportDocumentAs(format: 'PDF' | 'Word') {
  exportOpen.value = false;
  const record = item.value;
  const selectedDocument = currentDocument.value;
  const url = versionDocuments.value?.[selectedDocument.key]?.[format];
  if (!url || !record) {
    Message.info(`该版本暂无可导出的${selectedDocument.title}${format}文件`);
    return;
  }
  const extension = format === 'PDF' ? 'pdf' : 'docx';
  const filename = [record.number, version.value, selectedDocument.title].filter(Boolean).join('_').replace(/[\\/:*?"<>|]/g, '_');
  const link = document.createElement('a');
  link.href = url;
  link.download = filename + '.' + extension;
  link.click();
}

const returnTo = computed(() => {
  const raw = route.query.from;
  if (typeof raw === 'string' && raw.startsWith('/client/legalLibrary/')) {
    const resolved = router.resolve(raw);
    if (resolved.name === 'legal-library' && ['search', 'favorites', 'news'].includes(String(resolved.params.section))) return resolved.fullPath;
  }
  return '/client/legalLibrary/search';
});

async function load() {
  loading.value = true;
  failed.value = false;
  try {
    records.value = await loadRegulations();
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
}
onMounted(() => { saved.refresh(); void load(); });

function toggleFavorite() {
  if (!item.value) return;
  try {
    saved.toggle(item.value.id);
    Message.success({ id: 'regulation-favorite', content: isFavorite.value ? '已收藏' : '已取消收藏' });
  } catch {
    Message.error('收藏状态未能保存，请重试');
  }
}

function changeVersion(value: string) {
  void router.replace({ query: { ...route.query, version: value } });
}

function changeTab(value: string | number) {
  void router.replace({ query: { ...route.query, tab: value === 'original' ? undefined : value } });
}
</script>

<template>
  <PageActionBar :navigation="navigation">
    <nav class="back-navigation" aria-label="面包屑">
      <router-link class="back-link" :to="returnTo"><icon-arrow-left aria-hidden="true" />{{ returnTo.startsWith('/client/legalLibrary/news') ? '法规资讯' : '法规列表' }}</router-link>
      <span class="breadcrumb-divider" aria-hidden="true">/</span>
      <h1 class="back-current">法规详情</h1>
    </nav>
  </PageActionBar>
  <section v-if="loading" class="detail-surface detail-state" role="status"><a-skeleton animation><a-skeleton-line :rows="4" /></a-skeleton></section>
  <section v-else-if="failed" class="detail-surface detail-state"><a-result status="error" title="法规加载失败"><template #extra><a-button type="primary" @click="load">重新加载</a-button></template></a-result></section>
  <section v-else-if="!item" class="detail-surface detail-state"><AppEmpty description="未找到该法规" /></section>
  <template v-else>
    <section class="detail-surface summary" aria-labelledby="regulation-detail-title">
      <div class="summary-header">
        <h1 id="regulation-detail-title">{{ item.title || item.originalTitle || '法规详情' }}</h1>
        <div class="summary-actions">
          <a-select v-if="item.versions.length" :model-value="version" :options="[...new Set(item.versions)]" aria-label="法规版本"
            @change="changeVersion($event as string)" />
          <a-button class="app-btn-neutral-outline favorite-button" :aria-label="isFavorite ? '取消收藏' : '收藏'" :aria-pressed="isFavorite" @click="toggleFavorite">
            <template #icon>
              <icon-star-fill v-if="isFavorite" aria-hidden="true" /><icon-star v-else aria-hidden="true" />
            </template>
          </a-button>
        </div>
      </div>
      <dl class="metadata">
        <div><dt>国家/组织</dt><dd>{{ item.jurisdiction || '—' }}</dd></div>
        <div><dt>状态</dt><dd>{{ item.status || '—' }}</dd></div>
        <div><dt>发布时间</dt><dd class="numeric">{{ displayDate(item.published) }}</dd></div>
        <div><dt>生效时间</dt><dd class="numeric">{{ displayDate(item.effective) }}</dd></div>
        <div><dt>原文语种</dt><dd>{{ item.originalLanguage || '—' }}</dd></div>
        <div><dt>译文语种</dt><dd>{{ item.translationLanguage || '—' }}</dd></div>
      </dl>
    </section>

    <section class="detail-surface document" aria-label="法规文档与答疑">
      <a-tabs :active-key="tab" @change="changeTab">
        <template #extra>
          <div v-if="tab !== 'qa'" class="document-actions">
            <a-button class="app-btn-neutral-outline" @click="documentFullscreen = true"><template #icon><icon-fullscreen /></template>全屏</a-button>
            <a-dropdown v-model:popup-visible="exportOpen" trigger="click" position="bl">
              <a-button class="app-btn-neutral-outline" :aria-expanded="exportOpen" aria-haspopup="menu">
                <template #icon><icon-export /></template>导出<icon-down class="export-chevron" :class="{ open: exportOpen }" aria-hidden="true" />
              </a-button>
              <template #content>
                <a-doption @click="exportDocumentAs('PDF')">PDF</a-doption>
                <a-doption @click="exportDocumentAs('Word')">Word</a-doption>
              </template>
            </a-dropdown>
          </div>
          <a-button v-else type="primary" @click="router.push({ name: 'legal-question-new', query: { ...route.query, version } })">+提问</a-button>
        </template>
        <a-tab-pane v-for="doc in documentTabs" :key="doc.key" :title="doc.title">
          <iframe v-if="doc.key === tab && selectedPdf" class="document-preview" :src="selectedPdf" :title="doc.title + ' PDF 预览'" />
          <div v-else class="document-body">
            <icon-file class="document-icon" aria-hidden="true" />
            <p>{{ doc.title }}阅读区</p>
            <span v-if="version">{{ version }}</span>
          </div>
        </a-tab-pane>
        <a-tab-pane key="qa" title="Q&A">
          <QuestionList :questions="newQuestions" @withdraw="id => newQuestions = newQuestions.map(q => q.id === id ? { ...q, status: '已撤回' } : q)" />
        </a-tab-pane>
      </a-tabs>
    </section>

    <a-modal v-model:visible="documentFullscreen" :title="currentDocument.title" fullscreen :footer="false">
      <iframe v-if="documentFullscreen && selectedPdf" class="document-preview document-preview-fullscreen" :src="selectedPdf" :title="currentDocument.title + ' PDF 预览'" />
      <div v-else class="document-body document-fullscreen">
        <icon-file class="document-icon" aria-hidden="true" />
        <p>{{ currentDocument.title }}阅读区</p>
        <span v-if="version">{{ version }}</span>
      </div>
    </a-modal>


  </template>
</template>

<style scoped src="./detailSummary.css"></style>
<style scoped>
.summary-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; }
.summary-actions, .document-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.summary-actions { flex-shrink: 0; }
.summary-actions :deep(.arco-select) { width: 126px; }
.favorite-button[aria-pressed='true'] { border-color: var(--app-accent); color: var(--app-accent); }
.favorite-button :deep(.arco-icon) { font-size: 18px; }
.document { min-height: 320px; }
.document :deep(.arco-tabs-nav) { align-items: center; gap: 8px; min-height: 52px; padding-inline: 20px; }
.document :deep(.arco-tabs-tab) { display: inline-flex; align-items: center; min-height: 52px; }
.document :deep(.arco-tabs-content) { padding-top: 0; }
.document-actions { justify-content: flex-end; }
.document-actions :deep(.arco-btn) { padding-inline: 10px; }
.document-actions .export-chevron { margin-inline-start: 2px; font-size: 12px; color: var(--color-text-3); }
.document-actions .export-chevron.open { transform: rotate(180deg); }
.document-body { display: grid; justify-items: center; align-content: center; gap: 8px; min-height: 320px; margin: 16px 20px 20px; border-radius: 8px; background: var(--app-surface-soft); text-align: center; }
.document-body p { margin: 0; color: var(--color-text-1); }
.document-body span { color: var(--color-text-2); font-size: 12px; }
.document-icon { margin-bottom: 4px; color: var(--color-text-2); font-size: 24px; }
.document-preview { display: block; width: calc(100% - 40px); height: 560px; margin: 16px 20px 20px; border: 0; }
.document-preview-fullscreen { width: 100%; height: 78dvh; margin: 0; }
.document-fullscreen { min-height: 70dvh; margin: 0; }
@media (max-width: 767px) {
  .summary { padding: 14px; }
  .summary-header { display: grid; gap: 12px; }
  .document :deep(.arco-tabs-nav), .question-list { padding-inline: 12px; }
  .document :deep(.arco-tabs-tab) { margin-inline: 8px; }
  .document-body { margin-inline: 12px; }
}
</style>
