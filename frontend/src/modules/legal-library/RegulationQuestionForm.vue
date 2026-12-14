<script setup lang="ts">
import PageActionBar from './PageActionBar.vue';
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from 'vue';
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router';
import { Message } from '@arco-design/web-vue';
import { IconArrowLeft, IconUpload } from '@arco-design/web-vue/es/icon';
import { DomEditor, type IDomEditor } from '@wangeditor/editor';
import { Editor, Toolbar } from '@wangeditor/editor-for-vue';
import '@wangeditor/editor/dist/css/style.css';
import { useAuthStore } from '../auth/stores/auth';
import ConfirmDialog from '../../shared/components/ConfirmDialog.vue';
import AttachmentList from '../../shared/components/AttachmentList.vue';
import { questionEditor } from './questionEditor';
import { groups } from './categories';
import { loadRegulations, splitOptions, type Regulation } from './regulations';
import { getRegulationQuestion, saveRegulationQuestion, updateRegulationQuestion } from './questions';

const props = defineProps<{ navigation?: HTMLElement }>();
const AttachmentPreview = defineAsyncComponent(() => import('./QuestionAttachmentPreview.vue'));
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const form = ref<HTMLFormElement>();
const fileInput = ref<HTMLInputElement>();
const editor = shallowRef<IDomEditor>();
const records = shallowRef<Regulation[]>([]);
const attachments = shallowRef<File[]>([]);
const preview = shallowRef<File>();
const removal = shallowRef<File>();
const leaveDialog = ref(false);
const pendingImages = ref(0);
let resolveLeave: ((leave: boolean) => void) | undefined;
let leaveRequest: Promise<boolean> | undefined;
const loading = ref(true);
const failed = ref(false);
const saving = ref(false);
const submitted = ref(false);
const model = reactive({ country: '', regulationId: '', clause: '', title: '', content: '' });
const errors = reactive({ country: '', regulationId: '', title: '', content: '' });
const initial = ref({ country: '', regulationId: '' });

const originId = typeof route.query.id === 'string' ? route.query.id : '';
const originVersion = typeof route.query.version === 'string' ? route.query.version : undefined;
const editing = computed(() => route.name === 'legal-question-edit');
const editingId = typeof route.query.qid === 'string' ? route.query.qid : '';
const fromQa = route.query.from === 'qa';
const origin = fromQa ? { name: 'legal-library', params: { section: 'qa' } } : originId
  ? { name: 'legal-detail', query: { id: originId, version: originVersion, tab: 'qa', from: route.query.from } }
  : { name: 'legal-library', params: { section: 'search' } };
const countries = [...new Set(groups.flatMap((group) => group.items.map(({ zh }) => zh)))];
const countryOptions = computed(() => [...new Set([...countries, initial.value.country].filter(Boolean))]
  .map((label) => ({ value: label, label })));
function versionFor(regulation: Regulation) {
  if (regulation.id === originId && originVersion && regulation.versions.includes(originVersion)) return originVersion;
  return regulation.versions[0];
}
const regulationOptions = computed(() => records.value
  .filter((entry) => entry.number.trim() && splitOptions(entry.jurisdiction).includes(model.country))
  .map((entry) => {
    const version = versionFor(entry);
    return { value: entry.id, label: version ? entry.number + '（' + version + '）' : entry.number };
  }));

const searchable = (input: string, option: { label?: string }) =>
  (option.label ?? '').toLowerCase().includes(input.trim().toLowerCase());
const placeholder = [
  '1、针对于具体哪个法规条款理解有疑惑，或需要进一步给出解释和理解部分；',
  '2、遇到问题的详细背景，法规使用场景；',
  '3、提问主要针对的具体产品信息；',
  '4、主要想解决关键点。',
].join('\n');
const { editorConfig, toolbarConfig } = questionEditor(placeholder, editor, pendingImages);
function setupEditor(instance: IDomEditor) {
  editor.value = instance;
  const editable = instance.getEditableContainer();
  editable?.setAttribute('aria-labelledby', 'question-content-label');
  editable?.setAttribute('aria-required', 'true');
  editable?.setAttribute('aria-describedby', 'question-content-error');
}
onBeforeUnmount(() => {
  finishLeave(false);
  window.removeEventListener('beforeunload', warnBeforeUnload);
  if (!editor.value || editor.value.isDestroyed) return;
  const textarea = DomEditor.getTextarea(editor.value) as unknown as {
    onDOMSelectionChange?: { cancel?: () => void };
  };
  textarea.onDOMSelectionChange?.cancel?.();
  editor.value.destroy();
});

async function load() {
  loading.value = true;
  failed.value = false;
  try {
    records.value = await loadRegulations();
    const current = records.value.find(({ id }) => id === originId);
    const country = splitOptions(current?.jurisdiction ?? '')[0] ?? '';
    initial.value = { country, regulationId: current?.number.trim() ? current.id : '' };
    Object.assign(model, initial.value);
    if (editing.value && editingId) {
      const question = await getRegulationQuestion(editingId);
      if (question) {
        attachments.value = question.attachments ?? [];
        const questionRegulation = records.value.find(({ id }) => id === question.regulationId);
        Object.assign(model, {
          country: question.country || country,
          regulationId: questionRegulation && questionRegulation.number.trim() ? questionRegulation.id : initial.value.regulationId,
          clause: question.clause ?? '',
          title: question.title ?? '',
          content: question.content ?? '',
        });
        initial.value = { country: model.country, regulationId: model.regulationId };
      }
    }
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
}
onMounted(load);
watch(loading, (pending) => {
  if (pending || failed.value) return;
  // Arco attaches select attributes to its wrapper. Associate each label with the search input.
  form.value?.querySelectorAll<HTMLElement>('[data-select-id]').forEach((field) => {
    const input = field.querySelector('input');
    if (!input || !field.dataset.selectId) return;
    input.id = field.dataset.selectId;
    input.setAttribute('aria-required', 'true');
  });
}, { flush: 'post' });

function changeCountry(value: unknown) {
  model.country = typeof value === 'string' ? value : '';
  model.regulationId = '';
  errors.country = '';
  errors.regulationId = '';
}
function addFiles(event: Event) {
  const input = event.target as HTMLInputElement;
  attachments.value = [...attachments.value, ...Array.from(input.files ?? [])];
  input.value = '';
}
function confirmRemoval() {
  attachments.value = attachments.value.filter((file) => file !== removal.value);
  removal.value = undefined;
}
function validate() {
  errors.country = model.country ? '' : '请选择国家/组织';
  errors.regulationId = regulationOptions.value.some(({ value }) => value === model.regulationId) ? '' : '请选择法规编号';
  errors.title = model.title.trim() ? '' : '请输入主题';
  errors.content = editor.value && !editor.value.isEmpty() ? '' : '请输入答疑内容';
  const invalid = (Object.keys(errors) as Array<keyof typeof errors>).find((field) => errors[field]);
  if (!invalid) return true;
  if (invalid === 'content') editor.value?.focus();
  else form.value?.querySelector<HTMLElement>('[data-field="' + invalid + '"] input')?.focus();
  return false;
}

function hasChanges() {
  return !submitted.value && (model.country !== initial.value.country || model.regulationId !== initial.value.regulationId
    || Boolean(model.clause || model.title || attachments.value.length || pendingImages.value
      || (editor.value && !editor.value.isEmpty())));
}
function warnBeforeUnload(event: BeforeUnloadEvent) {
  if (!hasChanges()) return;
  event.preventDefault();
  event.returnValue = '';
}
onMounted(() => window.addEventListener('beforeunload', warnBeforeUnload));

function finishLeave(leave: boolean) {
  leaveDialog.value = false;
  resolveLeave?.(leave);
  resolveLeave = undefined;
  leaveRequest = undefined;
}
onBeforeRouteLeave(() => {
  if (submitted.value) return true;
  if (saving.value) return false;
  if (!hasChanges()) return true;
  leaveDialog.value = true;
  leaveRequest ??= new Promise<boolean>((resolve) => { resolveLeave = resolve; });
  return leaveRequest;
});
function goBack() {
  if (leaveDialog.value) return;
  if (window.history.state?.back === router.resolve(origin).fullPath) router.back();
  else void router.replace(origin);
}

async function submit() {
  if (saving.value || submitted.value || pendingImages.value || loading.value || failed.value || !validate()) return;
  const regulation = records.value.find(({ id }) => id === model.regulationId);
  const user = auth.currentUser;
  if (!regulation || !user) return;
  const version = versionFor(regulation);
  saving.value = true;
  try {
    const payload = {
      regulationId: regulation.id,
      number: regulation.number,
      country: model.country,
      version,
      clause: model.clause.trim(),
      title: model.title.trim(),
      content: model.content,
      attachments: attachments.value,
    };
    if (editing.value && editingId) {
      try {
        await updateRegulationQuestion(editingId, payload);
      } catch {
        // Demo questions are not persisted; keep the edit usable by saving a local copy.
        await saveRegulationQuestion(user, payload);
      }
    } else {
      await saveRegulationQuestion(user, payload);
    }
    submitted.value = true;
    Message.success(editing.value ? '答疑已更新' : '答疑已提交');
    if (fromQa || (regulation.id === originId && version === originVersion)) goBack();
    else await router.replace({ name: 'legal-detail', query: { ...origin.query, id: regulation.id, version, tab: 'qa' } });
  } catch {
    Message.error('答疑未能保存，请重试');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <form ref="form" class="question-form" aria-labelledby="new-question-title" @submit.prevent="submit">
    <PageActionBar :navigation="navigation">
          <nav class="question-navigation" aria-label="面包屑">
            <button type="button" class="back-button" :disabled="saving" @click="goBack">
              <IconArrowLeft aria-hidden="true" /> {{ fromQa ? 'Q&A' : '法规详情' }}
            </button>
            <span class="breadcrumb-divider" aria-hidden="true">/</span>
            <h1 id="new-question-title">{{ editing ? '编辑答疑' : '新建答疑' }}</h1>
          </nav>
          <div class="question-actions">
            <a-button class="app-btn-neutral-outline" :disabled="saving" @click="goBack">取消</a-button>
            <a-button type="primary" html-type="submit" :loading="saving" :disabled="loading || failed || pendingImages > 0">提交</a-button>
          </div>
    </PageActionBar>

    <section v-if="failed" class="form-section" role="alert">
      法规数据加载失败 <a-button type="text" @click="load">重试</a-button>
    </section>
    <template v-else-if="loading">
      <section class="form-section" aria-label="正在加载法规数据" aria-busy="true"><a-skeleton animation><a-skeleton-line :rows="3" /></a-skeleton></section>
    </template>
    <template v-else>
      <section class="form-section" aria-labelledby="question-info">
        <h2 id="question-info">基本信息</h2>
        <div class="basic-fields">
          <div class="field" data-field="country" data-select-id="question-country">
            <label for="question-country"><span class="required" aria-hidden="true">*</span>国家/组织：</label>
            <a-select :model-value="model.country || undefined" :options="countryOptions" placeholder="请选择国家/组织"
              :error="Boolean(errors.country)" allow-search allow-clear
              :filter-option="searchable" @change="changeCountry" />
            <small v-if="errors.country" role="alert">{{ errors.country }}</small>
          </div>
          <div class="field" data-field="regulationId" data-select-id="question-number">
            <label for="question-number"><span class="required" aria-hidden="true">*</span>法规编号：</label>
            <a-select :model-value="model.regulationId || undefined" :options="regulationOptions"
              :placeholder="model.country ? '请选择法规编号' : '请先选择国家/组织'"
              :disabled="!model.country" :error="Boolean(errors.regulationId)" allow-search allow-clear :filter-option="searchable"
              :virtual-list-props="{ height: 280 }" @change="model.regulationId = String($event ?? ''); errors.regulationId = ''" />
            <small v-if="errors.regulationId" role="alert">{{ errors.regulationId }}</small>
          </div>
          <div class="field">
            <label for="question-clause">条款号：</label>
            <a-input v-model="model.clause" placeholder="请输入条款号" :input-attrs="{ id: 'question-clause' }" :max-length="100" show-word-limit />
          </div>
        </div>
      </section>

      <section class="form-section content-fields" aria-labelledby="question-body">
        <h2 id="question-body">答疑内容</h2>
        <div class="field" data-field="title">
          <label for="question-title"><span class="required" aria-hidden="true">*</span>主题：</label>
          <a-input v-model="model.title" placeholder="请输入主题" :input-attrs="{ id: 'question-title', 'aria-required': true }"
            :max-length="200" show-word-limit :error="Boolean(errors.title)" @input="errors.title = ''" />
          <small v-if="errors.title" role="alert">{{ errors.title }}</small>
        </div>
        <div class="field">
          <span id="question-content-label" class="field-label"><span class="required" aria-hidden="true">*</span>内容编辑：</span>
          <div class="rich-field" :class="{ invalid: errors.content }">
            <Toolbar :editor="editor" :default-config="toolbarConfig" mode="default" />
            <div class="editor-body">
              <Editor v-model="model.content" :default-config="editorConfig" mode="default"
                @on-created="setupEditor" @on-change="errors.content = ''" />
            </div>
          </div>
          <small id="question-content-error" role="alert">{{ errors.content }}</small>
        </div>
        <div class="field">
          <a-button class="app-btn-neutral-outline upload-button" @click="fileInput?.click()">
            <template #icon><IconUpload /></template>上传附件
          </a-button>
          <input ref="fileInput" type="file" multiple hidden @change="addFiles" />
          <AttachmentList :files="attachments" removable @preview="preview = $event" @remove="removal = $event" />
        </div>
      </section>
    </template>
    <AttachmentPreview v-if="preview" :file="preview" @close="preview = undefined" />
    <ConfirmDialog :visible="leaveDialog" title="当前页面有未保存的修改，确定要放弃吗？" cancel-text="继续填写" ok-text="放弃"
      @update:visible="finishLeave(false)" @confirm="finishLeave(true)" />
    <ConfirmDialog :visible="Boolean(removal)" icon="warning" title="确定删除此附件吗？"
      ok-text="删除" @update:visible="removal = undefined" @confirm="confirmRemoval" />
  </form>
</template>

<style scoped>
.question-form { display: grid; gap: 12px; min-width: 0; }
.question-navigation, .question-actions { display: flex; align-items: center; gap: 8px; }
.question-navigation { gap: 12px; font-size: 14px; line-height: 22px; }
.question-navigation h1 { margin: 0; color: var(--color-text-1); font-size: inherit; font-weight: 600; white-space: nowrap; }
.back-button { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 0; border: 0; background: transparent; color: var(--color-text-3); font: inherit; cursor: pointer; white-space: nowrap; }
.back-button .arco-icon { font-size: 16px; }
.back-button:hover:not(:disabled) { color: var(--app-accent); }
.breadcrumb-divider { color: var(--color-text-3); }
.question-actions { margin-inline-start: auto; }
.form-section { min-width: 0; padding: 20px; border-radius: 16px; background: var(--app-surface); box-shadow: var(--app-shadow-4); }
.form-section h2 { margin: 0 0 16px; color: var(--color-text-1); font-size: 16px; font-weight: 600; line-height: 24px; }
.basic-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 500px)); gap: 16px 32px; }
.basic-fields .field { grid-template-columns: 92px minmax(0, 400px); align-items: center; }
.basic-fields label { text-align: right; white-space: nowrap; }
.basic-fields .field > small { grid-column: 2; }
.content-fields > .field + .field { margin-top: 20px; }
.field { display: grid; gap: 8px; min-width: 0; align-content: start; }
.field > label, .field-label { color: var(--color-text-1); font-size: 14px; font-weight: 400; line-height: 22px; }
.required, .field > small { color: var(--app-color-danger); }
.required { margin-inline-end: 4px; }
.field > small:empty { display: none; }
.rich-field {
  --w-e-textarea-bg-color: var(--app-surface);
  --w-e-textarea-color: var(--color-text-1);
  --w-e-textarea-border-color: var(--app-control-border);
  --w-e-textarea-slight-border-color: var(--app-divider);
  --w-e-textarea-slight-bg-color: var(--app-surface-soft);
  --w-e-toolbar-bg-color: var(--app-surface);
  --w-e-toolbar-color: var(--color-text-2);
  --w-e-toolbar-active-color: var(--app-accent);
  --w-e-toolbar-active-bg-color: var(--color-fill-2);
  --w-e-toolbar-disabled-color: var(--color-text-4);
  --w-e-toolbar-border-color: var(--app-divider);
  --w-e-modal-button-bg-color: var(--app-surface-soft);
  --w-e-modal-button-border-color: var(--app-control-border);
  min-width: 0;
  border: 1px solid var(--app-control-border);
  border-radius: 4px;
}
.rich-field:focus-within { border-color: var(--app-accent); }
.rich-field.invalid { border-color: var(--app-color-danger); }
.rich-field :deep(.w-e-toolbar) { border-bottom: 1px solid var(--app-divider); border-radius: 4px 4px 0 0; }
.editor-body { height: 240px; }
.rich-field :deep(.w-e-text-placeholder) { inset-inline-end: 12px; color: var(--color-text-3); white-space: pre-wrap; line-height: 1.65; font-style: normal; }
.upload-button { justify-self: start; }
@media (max-width: 860px) {
  .basic-fields { grid-template-columns: minmax(0, 500px); }
}
@media (max-width: 767px) {
  .form-section { padding: 16px 12px; }
  .question-actions :deep(.arco-btn), .question-navigation .back-button { min-height: 44px; }
  .basic-fields .field { grid-template-columns: 86px minmax(0, 400px); }
  /* wangEditor positions these surfaces inline from the caret. Keep them inside the editor on narrow screens. */
  .rich-field :deep(.w-e-modal), .rich-field :deep(.w-e-hover-bar) {
    left: 0 !important;
    max-width: 100%;
    box-sizing: border-box;
  }
  .rich-field :deep(.w-e-hover-bar) { flex-wrap: wrap; }
}
</style>
