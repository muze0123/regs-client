<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef } from 'vue';
import { useRouter } from 'vue-router';
import { Message } from '@arco-design/web-vue';
import { IconDown } from '@arco-design/web-vue/es/icon';
import { useAuthStore } from '../auth/stores/auth';
import { loadRegulationQuestions, type RegulationQuestion } from './questions';
import { exportQuestionList } from './questionExports';
import { groups } from './categories';
import QuestionList from './QuestionList.vue';

const auth = useAuthStore();
const router = useRouter();
const fields = [
 { key: 'number', label: '法规编号' },
  { key: 'title', label: '主题' }, { key: 'author', label: '提问人' },
] as const;
const draft = reactive({ number: '', title: '', author: '' });
const applied = ref({ ...draft });
const dates = ref<string[]>([]);
const status = ref('');
const page = ref(1);
const size = ref(10);
const rows = shallowRef<RegulationQuestion[]>([]);
const countries = ref<string[]>([]);
const countryOptions = computed(() => [...new Set([
  ...groups.flatMap(group => group.items.map(item => item.zh)),
  ...rows.value.map(question => question.country),
].filter(Boolean))]);
const loading = ref(true);
const failed = ref(false);
const exporting = ref(false);
const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' });
const matches = computed(() => rows.value.filter(q => {
  const day = date.format(new Date(q.created));
  return fields.every(({key}) => q[key].toLowerCase().includes(applied.value[key].trim().toLowerCase()))
    && (!countries.value.length || countries.value.includes(q.country))
    && (!status.value || status.value === q.status)
    && (!dates.value?.length || (day >= dates.value[0] && day <= dates.value[1]));
}));
const visible = computed(() => matches.value.slice((page.value - 1) * size.value, page.value * size.value));
function search() {
  applied.value = { ...draft };
  page.value = 1;
}
function clear() {
  Object.assign(draft, { number: '', title: '', author: '' });
  countries.value = [];
  dates.value = [];
  status.value = '';
  search();
}
async function load() {
  loading.value = true;
  failed.value = false;
  try {
    if (auth.currentUser) rows.value = await loadRegulationQuestions(auth.currentUser.id);
  } catch { failed.value = true; }
  finally { loading.value = false; }
}
async function runExport(format: 'Excel' | 'PDF') {
  if (exporting.value || !matches.value.length) return;
  exporting.value = true;
  try { await exportQuestionList(matches.value, format, auth.currentUser?.name ?? ''); }
  catch { Message.error('答疑导出失败，请重试'); }
  finally { exporting.value = false; }
}
function withdrawn(id: string) {
  rows.value = rows.value.map(q => q.id === id ? { ...q, status: '已撤回' } : q);
  page.value = Math.min(page.value, Math.ceil(matches.value.length / size.value) || 1);
}
onMounted(load);
</script>

<template>
  <form class="panel filters" aria-label="答疑筛选" @submit.prevent="search">
    <label>
      <span>国家/组织：</span>
      <a-select v-model="countries" :options="countryOptions" multiple allow-search allow-clear
        :max-tag-count="1" placeholder="请选择国家/组织" aria-label="国家/组织" @change="search" />
    </label>
    <label v-for="field in fields.slice(0, 2)" :key="field.key">
      <span>{{ field.label }}：</span>
      <a-input v-model="draft[field.key]" :aria-label="field.label" :placeholder="'请输入' + field.label" allow-clear @clear="search" />
    </label>
    <label><span>创建日期：</span><a-range-picker v-model="dates" value-format="YYYY-MM-DD" :placeholder="['开始日期', '结束日期']" allow-clear @change="search" /></label>
    <label><span>状态：</span><a-select v-model="status" :options="['待回复','已回复','回复中','已撤回']" placeholder="请选择" allow-clear @change="search" /></label>
    <label><span>提问人：</span><a-input v-model="draft.author" aria-label="提问人" placeholder="请输入" allow-clear @clear="search" /></label>
    <div class="filter-actions"><a-button type="primary" html-type="submit">查询</a-button><a-button class="reset" @click="clear">重置</a-button></div>
  </form>
  <section class="panel results" aria-label="答疑列表">
    <header><div class="list-heading"><h2>答疑列表</h2><span>共 {{ matches.length }} 条</span></div><div class="actions">
      <a-dropdown trigger="click" position="br" auto-fit-popup-width>
        <a-button class="app-btn-neutral-outline" :disabled="!matches.length" :loading="exporting">导出 <icon-down /></a-button>
        <template #content><a-doption @click="runExport('Excel')">Excel</a-doption><a-doption @click="runExport('PDF')">PDF</a-doption></template>
      </a-dropdown>
      <a-button type="primary" @click="router.push({ name: 'legal-question-new', query: { from: 'qa' } })">+提问</a-button>
    </div></header>
    <a-spin v-if="loading" />
    <p v-else-if="failed" role="alert">答疑加载失败 <a-button @click="load">重试</a-button></p>
    <QuestionList v-else :questions="visible" global @withdraw="withdrawn" />
    <a-pagination v-if="matches.length > 10" v-model:current="page" v-model:page-size="size" :total="matches.length"
      :page-size-options="[10,20,30]" show-page-size show-jumper @page-size-change="page = 1" />
  </section>
</template>

<style scoped>
.panel { min-width: 0; border-radius: 16px; background: var(--app-surface); box-shadow: var(--app-shadow-4); }
.filters { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 15px 24px; padding: 18px 20px; }
.filters label { display: grid; grid-template-columns: 78px minmax(0,1fr); gap: 15px; align-items: center; }
.filters label > span:first-child { text-align: right; }
.reset { background: transparent; border: 1px solid var(--app-control-border); }
.list-heading { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px; }
.list-heading h2 { margin: 0; font-size: 16px; }
.list-heading span { font-size: 12px; color: var(--color-text-2); }
.filters :deep(.arco-picker) { width: 100%; min-width: 0; }
.filter-actions { grid-column: 1/-1; display: flex; justify-content: flex-end; gap: 8px; }
.results :deep(.question-row:hover) { background: color-mix(in srgb, var(--app-primary-light-bg) 38%, var(--app-surface)); }
.results { padding-block: 18px; }
.results header { display: flex; justify-content: space-between; align-items: center; padding: 0 20px 12px; }
.actions { display: flex; gap: 8px; }
.results :deep(.arco-pagination) { justify-content: flex-end; flex-wrap: wrap; padding: 16px; }
@media(max-width:950px){.filters {grid-template-columns:repeat(2,minmax(0,1fr));}}
@media(max-width:650px){.filters {grid-template-columns:minmax(0,1fr);padding-inline:12px;}}
</style>
