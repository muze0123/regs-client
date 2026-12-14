<script setup lang="ts">
import FilterOptionsRow from './FilterOptionsRow.vue';
import { vehicleTypes, vehicleKey } from './vehicleTypes';
import { computed, onMounted, ref, shallowRef } from 'vue';
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router';
import { Message } from '@arco-design/web-vue';
import CountryFilter from './CountryFilter.vue';
import FilterCalendar from './FilterCalendar.vue';
import { datePresets, dateRange, inRange } from './filterDates';
import { IconCloseCircleFill, IconDown, IconDownload, IconFile } from '@arco-design/web-vue/es/icon';
import AppEmpty from '../../shared/components/AppEmpty.vue';
import AppPagination from '../../shared/components/AppPagination.vue';
import { newsId, recorderNews } from './newsDetails';
import { displayDate, versionLabel, loadRegulations, splitOptions, statuses, statusColors, type Regulation } from './regulations';

const route = useRoute();
const router = useRouter();
const rows = shallowRef<Regulation[]>([]);
const loading = ref(true);
const failed = ref(false);
const sizes = [10, 20, 30];
const size = computed(() => sizes.find(n => n === Number(route.query.pageSize)) ?? 10);
const dates = [
  { key: 'releaseDateStr', label: '发布时间', field: 'published' },
  { key: 'effectiveDateStr', label: '生效时间', field: 'effective' },
  { key: 'updateDateStr', label: '更新时间', field: 'updated' },
] as const;
const moduleFilter = ref<InstanceType<typeof FilterOptionsRow>>();
const vehicleFilter = ref<InstanceType<typeof FilterOptionsRow>>();
const countryFilter = ref<InstanceType<typeof CountryFilter>>();

function values(key: string) {
  const value = route.query[key];
  return (Array.isArray(value) ? value : [value]).filter((v): v is string => !!v);
}

function update(patch: LocationQueryRaw) {
  void router.push({ query: { ...route.query, pageNo: undefined, ...patch } });
}

function change(key: string, value: unknown) {
  const selection = Array.isArray(value) ? value.map(String) : undefined;
  update({ [key]: selection });
}

const countries = computed(() => values('countryIds'));
const byCountry = computed(() => countries.value.length
  ? rows.value.filter(row => countries.value.includes(row.jurisdiction)) : rows.value);
const fields = computed(() => [
  { key: 'countryIds', label: '国家/组织', options: [...new Set(rows.value.map(row => row.jurisdiction))] },
  { key: 'vehicles', label: '车辆类型', options: vehicleTypes },
  { key: 'moduleIds', label: '功能模块', options: [...new Set(rows.value.flatMap(row => splitOptions(row.modules)))] },
]);
const activePopup = ref('');

function setPopup(key: string, open: boolean) {
  if (open) {
    activePopup.value = key;
  } else if (activePopup.value === key) {
    activePopup.value = '';
  }
}

function closePopup(key: string) {
  setPopup(key, false);
  document.getElementById('reg-filter-' + key)?.focus();
}

function applyDate(key: string, value: string | string[] | undefined) {
  update({ [key]: value });
  closePopup(key);
}

function toggleOption(key: string, selected: string[], value: string) {
  const next = selected.includes(value) ? selected.filter(item => item !== value) : [...selected, value];
  update({ [key]: value && next.length ? next : undefined });
}

function clearFilters() {
  countryFilter.value?.reset();
  vehicleFilter.value?.reset();
  moduleFilter.value?.reset();
  activePopup.value = '';
  void router.push({ query: { pageSize: route.query.pageSize } });
}

const applied = computed(() => [{ key: 'lawStatusId', label: '资讯状态' }, ...fields.value, ...dates]
  .map(({ key, label }) => ({
    key, label,
    value: key.endsWith('Str')
      ? datePresets.find(preset => preset.key === values(key)[0])?.label ?? values(key).join(' 至 ')
      : values(key).join('，'),
  }))
  .filter(item => item.value));

const matches = computed(() => {
  const vehicles = values('vehicles');
  const modules = values('moduleIds');
  const ranges = dates.map(({ key, field }) => ({ field, range: dateRange(values(key)) }));
  return byCountry.value.filter(row =>
    (!route.query.lawStatusId || row.status === route.query.lawStatusId)
    && (!vehicles.length || splitOptions(row.vehicles).some(v => vehicles.some(value => vehicleKey(value) === vehicleKey(v))))
    && (!modules.length || splitOptions(row.modules).some(m => modules.includes(m)))
    && ranges.every(({ field, range }) => inRange(row[field], range)));
});
const page = computed(() => Math.max(1, Math.min(Math.floor(Number(route.query.pageNo)) || 1,
  Math.ceil(matches.value.length / size.value))));
const visible = computed(() => matches.value.slice((page.value - 1) * size.value, page.value * size.value));

const exporting = ref(false);

async function exportResults() {
  const data = matches.value;
  if (exporting.value || !data.length) return;
  exporting.value = true;
  try {
    const { Workbook } = await import('exceljs');
    const book = new Workbook();
    const sheet = book.addWorksheet('法规资讯');
    sheet.addRow(['资讯标题', '资讯状态', '版本', '国家/组织', '功能模块', '发布时间', '生效时间']);
    sheet.getRow(1).font = { bold: true };
    sheet.columns.forEach((column, index) => {
      column.width = [60, 14, 22, 20, 28, 16, 16][index];
    });
    for (const row of data) {
      sheet.addRow([
        row.title, row.status, versionLabel(row.versions[0] || '—'), row.jurisdiction,
        row.modules || '—', displayDate(row.published), displayDate(row.effective),
      ]);
    }
    const buffer = await book.xlsx.writeBuffer();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }));
    link.download = '法规资讯.xlsx';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  } catch {
    Message.error('法规资讯导出失败，请重试');
  } finally {
    exporting.value = false;
  }
}

async function load() {
  loading.value = true;
  failed.value = false;
  try {
    // Local news preview uses the regulation export and its snapshot date until the news feed is available.
    rows.value = [recorderNews, ...await loadRegulations()].map(row => ({ ...row, updated: row.updated ?? '2026-12-10' }));
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
}
onMounted(load);
</script>

<template>
  <section class="filter-panel" aria-label="法规资讯筛选">
    <div class="filters">
      <div class="filter-row">
        <span id="regulation-status-label" class="filter-label">资讯状态</span>
        <div class="choices" role="group" aria-labelledby="regulation-status-label">
          <button v-for="status in ['', ...statuses]" :key="status" type="button" class="choice"
            :aria-pressed="(route.query.lawStatusId || '') === status" @click="update({ lawStatusId: status || undefined })">{{ status || '全部' }}</button>
        </div>
      </div>
      <CountryFilter ref="countryFilter" :countries="countries" :options="fields[0].options" @change="change('countryIds', $event)" />
      <FilterOptionsRow ref="vehicleFilter" label="车辆类型" :options="vehicleTypes" :selected="values('vehicles')" searchable
        @choose="toggleOption('vehicles', values('vehicles'), $event)" />
      <FilterOptionsRow ref="moduleFilter" label="功能模块" :options="fields[2].options" :selected="values('moduleIds')" searchable
        @choose="toggleOption('moduleIds', values('moduleIds'), $event)" />
      <div class="filter-row">
        <span id="regulation-date-label" class="filter-label">时间范围</span>
        <div class="choices" role="group" aria-labelledby="regulation-date-label">
          <a-popover v-for="filter in dates" :key="filter.key" trigger="click" position="bl" content-class="regulation-filter-popup"
            :arrow-style="{ display: 'none' }"
            :popup-visible="activePopup === filter.key" @popup-visible-change="setPopup(filter.key, $event)">
            <button :id="'reg-filter-' + filter.key" type="button" class="choice"
              :class="{ 'choice-selected': values(filter.key).length }"
              :aria-expanded="activePopup === filter.key" @keydown.esc="closePopup(filter.key)">
              {{ filter.label }}<icon-down class="choice-arrow" :class="{ expanded: activePopup === filter.key }" />
            </button>
            <template #content>
              <FilterCalendar v-if="activePopup === filter.key" :field="filter.key" :label="filter.label"
                :selection="values(filter.key)" @close="closePopup(filter.key)" @select="applyDate(filter.key, $event)" />
            </template>
          </a-popover>
        </div>
      </div>
    </div>
    <div v-if="applied.length" class="applied-filters">
      <div class="applied-content">
        <span class="filter-note">已选</span>
        <span v-for="item in applied" :key="item.key" class="applied-chip">
          <span :title="item.value">{{ item.label }}：{{ item.value }}</span>
          <button class="remove-filter" :aria-label="'移除' + item.label" @click="change(item.key, undefined)"><icon-close-circle-fill /></button>
        </span>
      </div>
      <a-button type="text" size="mini" class="clear-filters" @click="clearFilters">清空</a-button>
    </div>
  </section>
  <section class="news-results" aria-label="法规资讯列表">
    <header>
      <div>法规资讯 <span aria-live="polite">共 {{ matches.length }} 条</span></div>
      <a-button class="app-btn-neutral-outline" :loading="exporting" :disabled="loading || failed || !matches.length" @click="exportResults">
        <template #icon><icon-download /></template>导出
      </a-button>
    </header>
    <a-spin v-if="loading" />
    <div v-else-if="failed"><AppEmpty description="资讯加载失败" /><a-button @click="load">重试</a-button></div>
    <AppEmpty v-else-if="!visible.length" class="question-empty" description="暂无符合条件的资讯" />
    <template v-else>
      <ul class="question-list">
        <li v-for="row in visible" :key="row.id">
          <router-link class="question-row" :to="{ name: 'legal-news-detail', query: { id: newsId(row), from: route.fullPath } }">
            <div class="question-main">
              <div class="question-heading">
                <span class="question-mark"><icon-file /></span>
                <h2>{{ row.title }}</h2>
                <a-tag :color="statusColors[row.status]">{{ row.status }}</a-tag>
              </div>
              <dl class="question-meta">
                <div><dt>版本</dt><dd>{{ versionLabel(row.versions[0] || '—') }}</dd></div>
                <div><dt>国家/组织</dt><dd>{{ row.jurisdiction }}</dd></div>
                <div><dt>功能模块</dt><dd>{{ row.modules || '—' }}</dd></div>
                <div><dt>发布时间</dt><dd>{{ displayDate(row.published) }}</dd></div>
                <div><dt>生效时间</dt><dd>{{ displayDate(row.effective) }}</dd></div>
              </dl>
            </div>
          </router-link>
        </li>
      </ul>
      <AppPagination :current="page" :page-size="size" :page-size-options="sizes" :total="matches.length"
        @change="update({ pageNo: $event })" @page-size-change="update({ pageSize: $event })" />
    </template>
  </section>
</template>

<style scoped src="./recordList.css"></style>
<style scoped src="./regulationFilters.css"></style>

<style scoped>
.news-results { min-width: 0; background: var(--app-surface); border-radius: 16px; box-shadow: var(--app-shadow-4); }
.news-results { padding-bottom: 16px; }
header { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 16px 20px; font-size: 16px; font-weight: 600; }
header div span { margin-left: 8px; font-size: 14px; font-weight: 400; color: var(--color-text-3); }
.question-row { text-decoration: none; color: var(--color-text-1); }
.question-row:hover, .question-row:focus-visible { background: color-mix(in srgb, var(--app-primary-light-bg) 38%, var(--app-surface)); }
.question-list li { min-width: 0; overflow-wrap: anywhere; }
li + li .question-row::before { content: ""; position: absolute; inset: -9px 0 auto; height: 1px; background: var(--app-divider); }
</style>
