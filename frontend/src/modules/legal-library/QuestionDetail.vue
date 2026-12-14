<script setup lang="ts">
import PageActionBar from './PageActionBar.vue';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Message } from '@arco-design/web-vue';
import { IconArrowLeft, IconDown, IconDownload, IconUpload } from '@arco-design/web-vue/es/icon';
import { allFiles, download, exportReport, exportWorkbook, zipFiles } from './questionExports';
import { useAuthStore } from '../auth/stores/auth';
import ConfirmDialog from '../../shared/components/ConfirmDialog.vue';
import AppEmpty from '../../shared/components/AppEmpty.vue';
import AttachmentList from '../../shared/components/AttachmentList.vue';
import { Editor, Toolbar } from '@wangeditor/editor-for-vue';
import type { IDomEditor } from '@wangeditor/editor';
import '@wangeditor/editor/dist/css/style.css';
import { questionEditor } from './questionEditor';
import { displayDate, loadRegulations, type Regulation } from './regulations';
import { getRegulationQuestion, updateRegulationQuestion, type QuestionStatus, type RegulationQuestion } from './questions';
import QuestionAttachmentPreview from './QuestionAttachmentPreview.vue';

defineProps<{ navigation?: HTMLElement }>();
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const following = ref(false);
const discardDialog = ref(false);
const composerMounted = ref(false);
const draft = ref('');
const composer = ref<HTMLElement>();
const fileInput = ref<HTMLInputElement>();
const removeFile = shallowRef<File>();
const editor = shallowRef<IDomEditor>();
const pendingImages = ref(0);
const { editorConfig, toolbarConfig } = questionEditor('请输入追问内容，可补充具体疑问、图片或相关背景。', editor, pendingImages);
function disposeEditor() {
  editor.value?.destroy();
  editor.value = undefined;
}
onBeforeUnmount(disposeEditor);
function addFiles(event: Event) {
  const input = event.target as HTMLInputElement;
  files.value = [...files.value, ...Array.from(input.files ?? [])];
  input.value = '';
}
const files = shallowRef<File[]>([]);
const saving = ref(false);
const question = shallowRef<RegulationQuestion>();
const regulation = shallowRef<Regulation>();
const loading = ref(true);
const failed = ref(false);
const exportOpen = ref(false);
const exporting = ref(false);
const removal = ref(false);
const removing = ref(false);
const preview = shallowRef<File>();

const qid = computed(() => typeof route.query.qid === 'string' ? route.query.qid : '');
const statusAction = computed<Record<QuestionStatus, string>>(() => ({ '待回复': '撤回', '已回复': '追问', '已撤回': '编辑', '回复中': '' }));
const action = computed(() => question.value && (question.value.userId === 'demo' || question.value.userId === auth.currentUser?.id) ? statusAction.value[question.value.status] : '');

const origin = computed(() => route.query.from === 'qa' ? {name: 'legal-library', params: { section: 'qa' }} : ({
  name: 'legal-detail',
  query: {
    id: typeof route.query.id === 'string' ? route.query.id : question.value?.regulationId,
    version: typeof route.query.version === 'string' ? route.query.version : question.value?.version,
    tab: 'qa',
    from: route.query.from,
  },
}));

function plainText(html: string) {
  if (!html) return '';
  const host = document.createElement('div');
  host.innerHTML = html;
  return (host.textContent ?? '').trim();
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (input: number) => String(input).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

async function load() {
  loading.value = true;
  failed.value = false;
  try {
    const [found, records] = await Promise.all([getRegulationQuestion(qid.value), loadRegulations()]);
    question.value = found;
    if (found) regulation.value = records.find(({ id }) => id === found.regulationId);
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
}
onMounted(load);

async function act() {
  const current = question.value;
  if (!current) return;
  if (current.status === '待回复') {
    removal.value = true;
    return;
  }
  if (current.status === '已撤回') {
    void router.push({ name: 'legal-question-edit', query: route.query });
    return;
  }
  if (!following.value && editor.value) {
    composerMounted.value = false;
    await nextTick();
    disposeEditor();
    draft.value = '';
  }
  composerMounted.value = true;
  following.value = true;
  await nextTick();
  composer.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function confirmRemoval() {
  const current = question.value;
  if (!current || removing.value) return;
  removing.value = true;
  try {
    await updateRegulationQuestion(current.id, { status: '已撤回' });
    question.value = { ...current, status: '已撤回' };
    Message.success('撤回成功');
    removal.value = false;
  } catch {
    Message.error('撤回失败，请重试');
  } finally {
    removing.value = false;
  }
}

async function runExport(kind: 'Excel' | 'PDF' | 'ZIP') {
  const current = question.value;
  if (!current || exporting.value) return;
  exportOpen.value = false;
  if (kind === 'ZIP' && !allFiles(current).length) return Message.info('该答疑暂无附件');
  exporting.value = true;
  try {
    if (kind === 'Excel') await exportWorkbook(current);
    else if (kind === 'PDF') await exportReport(current, auth.currentUser?.name ?? '');
    else await zipFiles(current);
  } catch {
    Message.error('文件生成失败，请重试');
  } finally {
    exporting.value = false;
  }
}
async function discardFollowup() {
  discardDialog.value = false;
  editor.value?.blur();
  following.value = false;
  composerMounted.value = false;
  await nextTick();
  disposeEditor();
  draft.value = '';
  files.value = [];
}

function cancelFollowup() {
  if (saving.value) return;
  if (files.value.length || pendingImages.value || (editor.value && !editor.value.isEmpty())) {
    discardDialog.value = true;
    return;
  }
  void discardFollowup();
}

async function submitFollowup() {
  if (!question.value || saving.value || pendingImages.value) return;
  const content = plainText(draft.value).replace(/[\u200b\u00a0]/g, ' ').trim();
  if (!content && !/<img\s/i.test(draft.value)) {
    Message.warning('请输入追问内容');
    editor.value?.focus();
    return;
  }
  saving.value = true;
  try {
    await updateRegulationQuestion(question.value.id, {}, { content: content || '图片', richContent: draft.value, time: new Date().toISOString(), attachments: files.value });
    question.value = await getRegulationQuestion(qid.value);
    editor.value?.blur();
    following.value = false;
    files.value = [];
    Message.success('追问已提交');
    return true;
  } catch {
    Message.error('追问提交失败，请重试');
    return false;
  } finally {
    saving.value = false;
  }
}
const thread = computed(() => {
  const q = question.value;
  if (!q) return [];
  const blocks = [];
  if (q.reply) blocks.push({ ...q.reply, mark: 'A', title: '回复内容' });
  for (const followup of q.followups ?? []) {
    blocks.push({ ...followup, hours: undefined, mark: '追', title: '追问内容' });
    if (followup.reply) blocks.push({ ...followup.reply, mark: 'A', title: '回复内容' });
  }
  return blocks;
});
</script>

<template>
  <div class="question-detail">
    <PageActionBar :navigation="navigation">
      <nav class="detail-header" aria-label="面包屑">
        <button type="button" class="back-button" @click="router.push(origin)"><IconArrowLeft aria-hidden="true" /> {{ route.query.from === 'qa' ? 'Q&A' : '法规详情' }}</button>
        <span class="breadcrumb-divider" aria-hidden="true">/</span>
        <h1>答疑详情</h1>
      </nav>
      <div v-if="question && !loading" class="actions">
        <div class="detail-toolbar">
          <div class="toolbar-left">
            <a-dropdown v-model:popup-visible="exportOpen" trigger="click" position="bl" auto-fit-popup-width>
              <a-button class="app-btn-neutral-outline" style="width:108px" :loading="exporting">
                导出答疑 <IconDown aria-hidden="true" />
              </a-button>
              <template #content>
                <a-doption style="min-width:108px;box-sizing:border-box" @click="runExport('Excel')">Excel</a-doption>
                <a-doption style="min-width:108px;box-sizing:border-box" @click="runExport('PDF')">PDF</a-doption>
              </template>
            </a-dropdown>
            <a-button class="app-btn-neutral-outline" :disabled="exporting" @click="runExport('ZIP')"><template #icon><IconDownload /></template>下载文件</a-button>
          </div>
          <a-button v-if="action" type="primary" :aria-label="action + '答疑'" @click="act">{{ action === '追问' ? '+追问' : action }}</a-button>
        </div>
      </div>


    </PageActionBar>

    <section v-if="loading" class="detail-surface detail-state" role="status"><a-skeleton animation><a-skeleton-line :rows="6" /></a-skeleton></section>
    <section v-else-if="failed || !question" class="detail-surface detail-state">
      <AppEmpty description="未找到该答疑" /><a-button type="primary" @click="load">重新加载</a-button>
    </section>
    <template v-else>
      <section class="detail-surface question-surface">
        <div class="qa-block">
          <div class="qa-heading">
            <span class="qa-mark qa-mark-question" aria-hidden="true">Q</span>
            <h2 class="qa-title">{{ question.title }}</h2>
            <a-tag :color="question.status === '已回复' ? 'arcoblue' : question.status === '已撤回' ? 'gray' : 'orange'">{{ question.status }}</a-tag>
          </div>
          <dl class="qa-meta">
            <div><dt>法规编号：</dt><dd>{{ question.number }}</dd></div>
            <div><dt>国家/组织：</dt><dd>{{ question.country }}</dd></div>
            <div><dt>条款号：</dt><dd>{{ question.clause || '—' }}</dd></div>
            <div><dt>创建时间：</dt><dd>{{ formatDateTime(question.created) }}</dd></div>
            <div><dt>提问人：</dt><dd>{{ question.author }}</dd></div>
          </dl>
          <div class="qa-body"><div class="qa-content" v-html="question.content" />
          <AttachmentList :files="question.attachments ?? []" downloadable @preview="preview = $event" @download="download($event,$event.name)" />
        </div>
        </div>

      </section>
      <section v-for="(block,index) in thread" :key="index" class="detail-surface">
        <div class="qa-heading">
          <span class="qa-mark" :class="block.mark === 'A' ? 'qa-mark-answer' : 'qa-mark-question'">{{ block.mark }}</span>
          <h2 class="qa-title">{{ block.title }}</h2>
        <dl class="qa-meta inline-meta">
          <div><dt>{{ block.mark === 'A' ? '回复时间' : '创建时间' }}：</dt><dd>{{ formatDateTime(block.time) }}</dd></div>
          <div v-if="block.hours !== undefined"><dt>工时(h)：</dt><dd>{{ block.hours }}</dd></div>
        </dl>
        </div>
        <div class="qa-body"><div v-if="'richContent' in block && block.richContent" class="qa-content" v-html="block.richContent" />
        <p v-else class="answer-content">{{ block.content }}</p>
          <AttachmentList :files="block.attachments ?? []" downloadable @preview="preview = $event" @download="download($event,$event.name)" />
        </div>
      </section>
      <section v-if="!question.reply" class="detail-surface"><AppEmpty description="暂无回复" /></section>
      <section v-if="composerMounted" v-show="following" ref="composer" class="detail-surface composer">
        <div class="qa-heading">
          <span class="qa-mark qa-mark-question">追</span><h2 class="qa-title">添加追问</h2>
          <a-button class="app-btn-neutral-outline cancel-followup" :disabled="saving" @click="cancelFollowup">取消</a-button>
          <a-button type="primary" :loading="saving" :disabled="!!pendingImages" @click="submitFollowup">提交</a-button>
        </div>
        <div class="qa-body">
          <div class="rich-field">
            <Toolbar :editor="editor" :default-config="toolbarConfig" />
            <Editor v-model="draft" :default-config="editorConfig" style="height:220px" @on-created="editor = $event" />
          </div>
          <a-button class="app-btn-neutral-outline" @click="fileInput?.click()"><template #icon><IconUpload /></template>上传附件</a-button>
          <input ref="fileInput" type="file" hidden multiple @change="addFiles" />
          <AttachmentList :files="files" removable @preview="preview = $event" @remove="removeFile = $event" />
        </div>
      </section>
    </template>

    <ConfirmDialog v-model:visible="discardDialog" title="当前页面有未保存的修改，确定要放弃吗？"
      cancel-text="继续填写" ok-text="放弃" @confirm="discardFollowup" />
    <ConfirmDialog :visible="!!removeFile" title="确定删除此附件吗？" ok-text="删除"
      @update:visible="removeFile = undefined" @confirm="files = files.filter(file => file !== removeFile); removeFile = undefined" />
    <QuestionAttachmentPreview v-if="preview" :file="preview" @close="preview = undefined" />
    <ConfirmDialog :visible="removal" title="确定撤回此答疑吗？" ok-text="确定"
      :busy="removing" @update:visible="removal = false" @confirm="confirmRemoval" />
  </div>
</template>

<style scoped>
.question-detail { display: grid; gap: 12px; min-width: 0; }
.detail-header { display: flex; align-items: center; gap: 12px; font-size: 14px; line-height: 22px; }
.detail-header h1 { margin: 0; color: var(--color-text-1); font-size: inherit; font-weight: 600; white-space: nowrap; }
.back-button { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 0; border: 0; background: transparent; color: var(--color-text-3); font: inherit; cursor: pointer; white-space: nowrap; }
.back-button :deep(.arco-icon) { font-size: 16px; }
.back-button:hover { color: var(--app-accent); }
.breadcrumb-divider { color: var(--color-text-3); }
.detail-surface { min-width: 0; padding: 20px; border-radius: 16px; background: var(--app-surface); box-shadow: var(--app-shadow-4); }
.detail-state { display: grid; justify-items: center; gap: 12px; padding-block: 48px; }
.toolbar-surface { padding: 12px 20px; }
.detail-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.toolbar-left { display: flex; align-items: center; gap: 8px; }
.question-surface { display: grid; gap: 20px; }
.qa-block { min-width: 0; }
.qa-heading { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.qa-mark { display: grid; place-items: center; width: 24px; height: 24px; flex: none; border-radius: 4px; font-size: 13px; font-weight: 600; }
.qa-mark-question { background: rgb(var(--primary-1)); color: var(--app-accent); }
.qa-mark-answer { background: var(--color-fill-2); color: var(--color-text-2); }
.qa-title { margin: 0; color: var(--color-text-1); font-size: 16px; font-weight: 600; line-height: 24px; overflow-wrap: anywhere; }
.qa-meta { display: flex; flex-wrap: wrap; gap: 8px 24px; margin: 12px 0; font-size: 13px; }
.qa-meta > div { display: flex; gap: 4px; }
.qa-meta dd { color: var(--color-text-1); }
.qa-content { padding: 12px; border-radius: 6px; background: var(--app-surface-soft); line-height: 1.7; overflow-wrap: anywhere; }
.answer-block { padding-top: 20px; border-top: 1px solid var(--app-divider); }
.answer-content { margin: 0; padding: 12px; border-radius: 6px; background: var(--app-surface-soft); line-height: 1.7; overflow-wrap: anywhere; }
/* 暂无回复：统一占位图（无数据.png）+ 下方文案，取代原「A + 暂无回复」行（DESIGN.md · Empty） */
.answer-empty { padding-top: 20px; border-top: 1px solid var(--app-divider); }
.qa-files { display: grid; gap: 4px; margin: 12px 0 0; padding: 0; list-style: none; }
.qa-files li { display: flex; align-items: center; gap: 8px; min-width: 0; padding: 4px 8px; border-radius: 6px; background: var(--app-surface-soft); }
.qa-files li > span { min-width: 0; overflow-wrap: anywhere; }
.qa-file-action { margin-left: auto; flex: none; }
@media (max-width: 767px) {
  .detail-surface { padding: 16px 12px; }
  .toolbar-surface { padding: 12px; }
}
.actions { margin-left:auto; }
.detail-toolbar { justify-content:flex-end; gap:8px; }
.toolbar-left :deep(.arco-icon-down) { margin-left:6px; }
.qa-meta { margin-left:32px; }
.qa-meta > div { gap:0; }
.qa-meta dt { color:var(--color-text-3); }
.qa-meta dd { margin:0; color:var(--color-text-1); }
.answer-content { white-space:pre-wrap; }
.follow-files { display:flex; align-items:center; gap:8px; margin-top:16px; }
.qa-content :deep(figure) { margin: 12px 0; }
.qa-content :deep(img) { display: block; max-width: 100%; height: auto; }
.qa-content :deep(figcaption) { margin-top: 6px; color: var(--color-text-3); font-size: 12px; }
.qa-body { display:grid; gap:12px; min-width:0; margin:12px 0 0 32px; }
.qa-body > .qa-content, .qa-body > .answer-content { background:transparent; padding:0; }
.qa-content :deep(p:first-child) { margin-top:0; }
.qa-heading .inline-meta { margin:0 0 0 8px; }
.composer { scroll-margin-top:80px; }
.cancel-followup { margin-left:auto; }
.rich-field { min-width:0; border:1px solid var(--app-control-border); border-radius:4px; }
.rich-field :deep(.w-e-toolbar) { border-bottom:1px solid var(--app-divider); }
.qa-body > .arco-btn { justify-self:start; }
</style>
