<script setup lang="ts">
import { downloadCatalogueWorkbook, fillRegulationWorkbook } from './catalogueExports';
import { useFloatingHeader } from './useFloatingHeader';
import FilterOptionsRow from './FilterOptionsRow.vue';
import { vehicleTypes, vehicleKey } from './vehicleTypes';
import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue';
import { useRoute, useRouter, type LocationQueryRaw, type LocationQueryValue } from 'vue-router';
import { Message } from '@arco-design/web-vue';
import { IconApps, IconCloseCircleFill, IconDown, IconDownload, IconFile, IconList, IconSearch, IconStar, IconStarFill } from '@arco-design/web-vue/es/icon';
import AppEmpty from '../../shared/components/AppEmpty.vue';
import AppPagination from '../../shared/components/AppPagination.vue';
import RegulationTableHeader from './RegulationTableHeader.vue';
import { groups } from './categories';
import { displayDate, versionLabel, hasTranslation, loadRegulations, sourceDetailId, splitOptions, statuses, statusColors, useRegulationFavorites, type Regulation } from './regulations';

import CountryFilter from './CountryFilter.vue';
import FilterCalendar from './FilterCalendar.vue';
import { datePresets, dateRange, inRange } from './filterDates';

const props = defineProps<{ favoritesOnly?: boolean; navigation?: HTMLElement }>();
const route = useRoute();
const router = useRouter();
const saved = useRegulationFavorites();
const records = shallowRef<Regulation[]>([]);
const loading = ref(true);
const failed = ref(false);
const exporting = ref(false);
const pageSizes = [10, 20, 50, 100];
const moduleOptions = [
  '化学品', '材料性能', '可持续', '软件升级', '驾驶员行为', '被动安全', '数据安全', '网络安全',
  'CE', '照明与光信号设备', '制动', '防盗', '自动驾驶系统', '控制和显示', '驾驶员视野', '电子电气',
  '排放和燃料消耗', '一般要求', '质量和尺寸', '杂项', '噪声', '乘员保护', '行人保护',
  '转向装置、车轮和轮胎', '型式核准和认证', '主动安全', '一般安全', '无线电', '驾驶员辅助', '主制动', '税收',
];
const dateSortFields = [
  { key: 'published', label: '发布时间' },
  { key: 'effective', label: '生效时间' },
] as const;
const dateFilters = [...dateSortFields, { key: 'updated', label: '更新时间' }] as const;
const moduleFilter = ref<InstanceType<typeof FilterOptionsRow>>();
const vehicleFilter = ref<InstanceType<typeof FilterOptionsRow>>();
const countryFilter = ref<InstanceType<typeof CountryFilter>>();
type DateField = typeof dateFilters[number]['key'];
type DateSortField = typeof dateSortFields[number]['key'];
const activePopup = ref<DateField>();
const sortField = computed(() => dateSortFields.find(({ key }) => key === route.query.sort)?.key);
const sortDirection = computed(() => route.query.order === 'desc' ? 'descending' : 'ascending');
const gridView = computed(() => route.query.view === 'grid');
const jurisdictions = groups.flatMap(({ items }) => items);

const searchQuery = computed(() => typeof route.query.q === 'string' ? route.query.q.trim() : '');
const resultQuery = ref(searchQuery.value);
watch(searchQuery, (value) => { resultQuery.value = value; });

function submitResultSearch() {
  const q = resultQuery.value.trim();
  update({ q: q || undefined, type: undefined });
}

const category = computed(() => jurisdictions.find((entry) => entry.id === route.query.category)?.zh);
const selectedStatus = computed(() => typeof route.query.status === 'string' ? route.query.status : '');
const pageSize = computed(() => pageSizes.includes(Number(route.query.size)) ? Number(route.query.size) : 20);

function values(value: LocationQueryValue | LocationQueryValue[] | undefined) {
  return (Array.isArray(value) ? value : [value]).filter((entry): entry is string => Boolean(entry));
}
const countries = computed(() => [...new Set([...(category.value ? [category.value] : []), ...values(route.query.country)])]);
const vehicles = computed(() => values(route.query.vehicle));
const modules = computed(() => values(route.query.module));
const selectedDates = computed(() => Object.fromEntries(
  dateFilters.map(({ key }) => [key, values(route.query[key])]),
) as Record<DateField, string[]>);
function setPopup(key: DateField, visible: boolean) {
  if (visible) {
    activePopup.value = key;
    void nextTick(() => {
      if (activePopup.value === key) document.querySelector<HTMLElement>('#reg-filter-options-' + key + ' input, #reg-filter-options-' + key + ' button')?.focus();
    });
  } else if (activePopup.value === key) {
    activePopup.value = undefined;
  }
}

function closePopup(key: DateField) {
  if (activePopup.value !== key) return;
  activePopup.value = undefined;
  document.getElementById('reg-filter-' + key)?.focus();
}

function update(patch: LocationQueryRaw, resetPage = true) {
  void router.push({
    name: 'legal-library',
    params: route.params,
    query: { ...route.query, page: resetPage ? undefined : route.query.page, ...patch },
  });
}

function setCountries(value: string[]) {
  update({ country: value, category: undefined });
}

function applyDate(field: DateField, value: string | string[] | undefined) {
  update({ [field]: value });
  closePopup(field);
}

function changeSort(field: DateSortField) {
  const current = sortField.value === field ? sortDirection.value : undefined;
  if (current === 'descending') update({ sort: undefined, order: undefined });
  else update({ sort: field, order: current === 'ascending' ? 'desc' : 'asc' });
}

const countryOptions = computed(() => [
  ...jurisdictions.map(({ zh }) => zh),
  ...records.value.map(item => item.jurisdiction),
]);

const applied = computed(() => {
  const selected = [
    { key: 'status', label: '法规状态', value: selectedStatus.value },
    { key: 'country', label: '国家/组织', value: countries.value.join('，') },
    { key: 'vehicle', label: '车辆类型', value: vehicles.value.join('，') },
    { key: 'module', label: '功能模块', value: modules.value.join('，') },
    ...dateFilters.map(({ key, label }) => {
      const selection = selectedDates.value[key];
      const preset = datePresets.find((entry) => entry.key === selection[0]);
      return { key, label, value: preset?.label ?? selection.join(' 至 ') };
    }),
    { key: 'q', label: route.query.type === 'number' ? '编号' : route.query.type === 'title' ? '标题' : '关键词', value: searchQuery.value },
  ];
  return selected.filter(({ value }) => value);
});

function removeFilter(key: string) {
  if (key === 'country') setCountries([]);
  else if (key === 'q') update({ q: undefined, type: undefined });
  else update({ [key]: undefined });
}



const matching = computed(() => {
  const term = searchQuery.value.normalize('NFKC').toLocaleLowerCase();
  const vehicleKeys = new Set(vehicles.value.map(vehicleKey));
  const moduleGroups = modules.value.map(splitOptions);
  const publishedRange = dateRange(selectedDates.value.published);
  const effectiveRange = dateRange(selectedDates.value.effective);
  const updatedRange = dateRange(selectedDates.value.updated);
  return records.value.filter((item) => {
    if (props.favoritesOnly && !saved.favorites.includes(item.id)) return false;
    const text = route.query.type === 'number' ? item.number
      : route.query.type === 'title' ? [item.title, item.originalTitle].join(' ')
      : [item.number, item.title, item.originalTitle].join(' ');
    const recordModules = moduleGroups.length ? splitOptions(item.modules) : [];
    return (!term || text.normalize('NFKC').toLocaleLowerCase().includes(term))
      && (!selectedStatus.value || item.status === selectedStatus.value)
      && (!countries.value.length || countries.value.includes(item.jurisdiction))
      && (!vehicleKeys.size || splitOptions(item.vehicles).some((vehicle) => vehicleKeys.has(vehicleKey(vehicle))))
      && (!moduleGroups.length || moduleGroups.some((group) => group.every((entry) => recordModules.includes(entry))))
      && inRange(item.published, publishedRange)
      && inRange(item.effective, effectiveRange)
      && inRange(item.updated, updatedRange);
  });
});
const ordered = computed(() => {
  const field = sortField.value;
  if (!field) return matching.value;
  const direction = sortDirection.value === 'ascending' ? 1 : -1;
  return [...matching.value].sort((left, right) => {
    const a = displayDate(left[field]);
    const b = displayDate(right[field]);
    if (a === '—') return b === '—' ? 0 : 1;
    if (b === '—') return -1;
    return direction * a.localeCompare(b);
  });
});
const page = computed(() => {
  const requested = Math.floor(Number(route.query.page)) || 1;
  return Math.min(Math.max(1, requested), Math.max(1, Math.ceil(matching.value.length / pageSize.value)));
});
const rows = computed(() => ordered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));
const listTitle = computed(() => props.favoritesOnly ? '收藏列表' : '法规列表');
const results = ref<HTMLElement>();
watch(() => [route.query.page, route.query.sort, route.query.order] as const, ([page, sort, order], [oldPage, oldSort, oldOrder]) => {
  if (page !== oldPage && sort === oldSort && order === oldOrder) results.value?.scrollIntoView({ block: 'start' });
});

const { table, tableWrap, stickyTable, floatingHeader, scheduleHeaderMeasure } = useFloatingHeader(() => props.navigation);
watch(rows, scheduleHeaderMeasure, { flush: 'post' });

function toggleOption(key: string, selected: string[], value: string) {
  const next = selected.includes(value) ? selected.filter(item => item !== value) : [...selected, value];
  update({ [key]: value && next.length ? next : undefined });
}

function clearFilters() {
  countryFilter.value?.reset();
  vehicleFilter.value?.reset();
  moduleFilter.value?.reset();
  activePopup.value = undefined;
  resultQuery.value = '';
  void router.push({ name: 'legal-library', params: route.params, query: { view: route.query.view, size: route.query.size, sort: route.query.sort, order: route.query.order } });
}

async function load() {
  failed.value = false;
  loading.value = true;
  try {
    records.value = await loadRegulations();
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
}
onMounted(() => { saved.refresh(); void load(); });

function toggleFavorite(id: string) {
  try {
    saved.toggle(id);
    Message.success({ id: 'regulation-favorite', content: saved.favorites.includes(id) ? '已收藏' : '已取消收藏' });
  } catch {
    Message.error('收藏状态未能保存，请重试');
  }
}

async function exportResults() {
  const data = ordered.value;
  exporting.value = true;
  try {
    const { Workbook } = await import('exceljs');
    const book = new Workbook();
    fillRegulationWorkbook(book, data);
    await downloadCatalogueWorkbook(book, '法规信息');
  } catch {
    Message.error('法规列表未能导出，请重试');
  } finally {
    exporting.value = false;
  }
}

function detail(item: Regulation) {
  return { name: 'legal-detail', query: { id: item.id, from: route.fullPath } };
}
</script>

<template>
  <section class="filter-panel" aria-label="法规筛选">
    <div class="filters">
      <div class="filter-row">
        <span id="regulation-status-label" class="filter-label">法规状态</span>
        <div class="choices" role="group" aria-labelledby="regulation-status-label">
          <button v-for="status in ['', ...statuses]" :key="status" type="button" class="choice"
            :aria-pressed="selectedStatus === status" @click="update({ status: status || undefined })">{{ status || '全部' }}</button>
        </div>
      </div>
      <CountryFilter ref="countryFilter" :countries="countries" :options="countryOptions" @change="setCountries" />
      <FilterOptionsRow ref="vehicleFilter" label="车辆类型" :options="vehicleTypes" :selected="vehicles" searchable
        @choose="toggleOption('vehicle', vehicles, $event)" />
      <FilterOptionsRow ref="moduleFilter" label="功能模块" :options="moduleOptions" :selected="modules" searchable
        @choose="toggleOption('module', modules, $event)" />
      <div class="filter-row">
        <span id="regulation-date-label" class="filter-label">时间范围</span>
        <div class="choices" role="group" aria-labelledby="regulation-date-label">
          <a-popover v-for="filter in dateFilters" :key="filter.key" trigger="click" position="bl" content-class="regulation-filter-popup"
            :arrow-style="{ display: 'none' }"
            :popup-visible="activePopup === filter.key" @popup-visible-change="setPopup(filter.key, $event)">
            <button :id="'reg-filter-' + filter.key" type="button" class="choice"
              :class="{ 'choice-selected': selectedDates[filter.key].length }"
              :aria-expanded="activePopup === filter.key" @keydown.esc="closePopup(filter.key)">
              {{ filter.label }}<icon-down class="choice-arrow" :class="{ expanded: activePopup === filter.key }" />
            </button>
            <template #content>
              <FilterCalendar v-if="activePopup === filter.key" :field="filter.key" :label="filter.label"
                :selection="selectedDates[filter.key]" @close="closePopup(filter.key)" @select="applyDate(filter.key, $event)" />
            </template>
          </a-popover>
        </div>
      </div>
    </div>
    <div v-if="applied.length" class="applied-filters" aria-label="已选条件">
      <div class="applied-content">
        <span class="filter-note">已选</span>
        <span v-for="entry in applied" :key="entry.key" class="applied-chip" :title="entry.label + '：' + entry.value">
          <span>{{ entry.label }}：{{ entry.value }}</span>
          <button type="button" class="remove-filter" :aria-label="'移除' + entry.label" @click="removeFilter(entry.key)"><icon-close-circle-fill /></button>
        </span>
      </div>
      <a-button type="text" size="mini" class="clear-filters" @click="clearFilters">清空</a-button>
    </div>
  </section>

  <section ref="results" class="results" aria-labelledby="regulation-results-title">
    <div class="results-heading">
      <div class="result-title">
        <h2 id="regulation-results-title">{{ listTitle }}</h2>
        <span v-if="!loading && !failed" class="result-count" aria-live="polite">共 {{ matching.length }} 条</span>
      </div>
      <div class="result-tools">
        <form class="result-search" role="search" aria-label="列表搜索" @submit.prevent="submitResultSearch">
          <a-input v-model="resultQuery" aria-label="搜索法规编号或标题" placeholder="输入法规编号或标题" allow-clear @clear="update({ q: undefined, type: undefined })" />
          <a-button html-type="submit" aria-label="搜索法规列表"><template #icon><icon-search /></template></a-button>
        </form>
        <a-button class="export-button" :loading="exporting" :disabled="loading || !matching.length" @click="exportResults">
          <template #icon><icon-download /></template>导出
        </a-button>
        <div class="view-switch" role="group" aria-label="结果视图">
          <a-tooltip content="宫格视图" content-class="app-tooltip-light">
            <button type="button" aria-label="宫格视图" :aria-pressed="gridView" @click="update({ view: 'grid' }, false)"><icon-apps aria-hidden="true" /></button>
          </a-tooltip>
          <a-tooltip content="列表视图" content-class="app-tooltip-light">
            <button type="button" aria-label="列表视图" :aria-pressed="!gridView" @click="update({ view: undefined }, false)"><icon-list aria-hidden="true" /></button>
          </a-tooltip>
        </div>
      </div>
    </div>
    <div v-if="loading" class="result-state" role="status"><a-skeleton animation><a-skeleton-line :rows="5" /></a-skeleton></div>
    <div v-else-if="failed" class="result-state"><a-result status="error" title="法规列表加载失败"><template #extra><a-button type="primary" @click="load">重新加载</a-button></template></a-result></div>
    <div v-else-if="!rows.length" class="result-state">
      <AppEmpty :description="favoritesOnly && !saved.favorites.length ? '暂无收藏法规' : '未找到符合条件的法规'" />
    </div>
    <template v-else>
      <div v-if="!gridView" ref="tableWrap" class="table-wrap" @scroll.passive="scheduleHeaderMeasure">
        <div v-if="floatingHeader" class="floating-table-header"
          :style="{ top: floatingHeader.top + 'px', left: floatingHeader.left + 'px', width: floatingHeader.width + 'px' }">
          <div class="floating-table-viewport"
            :style="{ marginLeft: floatingHeader.inset + 'px', width: floatingHeader.viewportWidth + 'px' }">
            <table ref="stickyTable" aria-label="置顶法规表头"
              :style="{ width: floatingHeader.tableWidth + 'px', transform: 'translateX(' + -floatingHeader.scrollLeft + 'px)' }">
              <colgroup>
                <col v-for="(width, index) in floatingHeader.columns" :key="index" :style="{ width: width + 'px' }" />
              </colgroup>
              <RegulationTableHeader :date-fields="dateSortFields" :sort-field="sortField" :sort-direction="sortDirection" @sort="changeSort" />
            </table>
          </div>
        </div>
        <table ref="table" aria-labelledby="regulation-results-title">
          <RegulationTableHeader :date-fields="dateSortFields" :sort-field="sortField" :sort-direction="sortDirection" :inactive="Boolean(floatingHeader)" @sort="changeSort" />
          <tbody>
            <tr v-for="item in rows" :key="item.id" class="regulation-row" role="link" tabindex="0"
              :aria-label="'查看法规 ' + (item.title || item.originalTitle || item.number)" @click="router.push(detail(item))" @keydown.enter="router.push(detail(item))">
              <td class="regulation-name">
                <router-link class="title-link" :to="detail(item)">{{ item.title || item.originalTitle || item.number }}</router-link>
                <span class="document-tags">
                  <router-link v-if="item.id === sourceDetailId" class="document-tag" :to="detail(item)">原文</router-link>
                  <span v-else-if="item.originalTitle" class="document-tag">原文</span>
                  <span v-if="hasTranslation(item)" class="document-tag">译文</span>
                </span>
              </td>
              <td><span>{{ item.jurisdiction || '—' }}</span></td>
              <td><a-tag v-if="item.status" :color="statusColors[item.status]">{{ item.status }}</a-tag><span v-else>—</span></td>
              <td class="data-value">{{ displayDate(item.published) }}</td>
              <td class="data-value">{{ displayDate(item.effective) }}</td>
              <td>
                <span v-if="item.versions.length" class="version-label">{{ versionLabel(item.versions[0]) }}</span>
                <span v-else>—</span>
              </td>
              <td class="language-value">{{ item.originalLanguage || '—' }}</td>
              <td class="language-value">{{ item.translationLanguage || '—' }}</td>
              <td>
                <div class="row-actions">
                  <button type="button" class="favorite" :aria-label="saved.favorites.includes(item.id) ? '取消收藏' : '收藏'" :aria-pressed="saved.favorites.includes(item.id)" @click.stop="toggleFavorite(item.id)">
                    <icon-star-fill v-if="saved.favorites.includes(item.id)" /><icon-star v-else />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <ul v-else class="regulation-grid" aria-label="法规宫格">
        <li v-for="item in rows" :key="item.id" class="regulation-card">
          <div class="card-header">
            <h3 class="card-title">
              <router-link class="title-link card-detail" :to="detail(item)">{{ item.title || item.originalTitle || item.number || '—' }}</router-link>
            </h3>
            <a-tag v-if="item.status" class="card-status" :color="statusColors[item.status]">{{ item.status }}</a-tag>
          </div>
          <div class="card-metadata">
            <dl class="card-facts card-dates">
              <div><dt>国家/组织</dt><dd :title="item.jurisdiction || undefined">{{ item.jurisdiction || '—' }}</dd></div>
              <div><dt>发布时间</dt><dd class="data-value">{{ displayDate(item.published) }}</dd></div>
              <div><dt>生效时间</dt><dd class="data-value">{{ displayDate(item.effective) }}</dd></div>
            </dl>
            <dl class="card-facts card-languages">
              <div><dt>原文语种</dt><dd>{{ item.originalLanguage || '—' }}</dd></div>
              <div><dt>译文语种</dt><dd>{{ item.translationLanguage || '—' }}</dd></div>
            </dl>
          </div>
          <div class="card-footer">
            <div class="card-version">
              <span class="filter-note">版本</span>
              <span v-if="item.versions.length" class="version-label">{{ versionLabel(item.versions[0]) }}</span>
              <span v-else class="filter-note">—</span>
            </div>
            <div class="card-actions">
              <router-link v-if="item.id === sourceDetailId" class="original-link" :to="detail(item)"><icon-file />原文</router-link>
              <button type="button" class="favorite" :aria-label="saved.favorites.includes(item.id) ? '取消收藏' : '收藏'"
                :aria-pressed="saved.favorites.includes(item.id)" @click="toggleFavorite(item.id)">
                <icon-star-fill v-if="saved.favorites.includes(item.id)" /><icon-star v-else />
              </button>
            </div>
          </div>
        </li>
      </ul>
    </template>
    <AppPagination v-if="!loading && !failed" :current="page" :page-size="pageSize" :total="matching.length" :page-size-options="pageSizes"
      @change="update({ page: String($event) }, false)" @page-size-change="update({ size: String($event) })" />
  </section>
</template>

<style scoped src="./regulationFilters.css"></style>

<style scoped>
.results { min-width: 0; background: var(--app-surface); border-radius: 16px; box-shadow: var(--app-shadow-4); }
h2 { margin: 0; font-size: 16px; font-weight: 600; line-height: 24px; }
.results { --regulation-even-row: #fbfbfb; --regulation-row-hover: color-mix(in srgb, var(--app-primary-light-bg) 38%, var(--app-surface)); padding: 0 20px; scroll-margin-top: 110px; }
:global(body[arco-theme='dark'] .results) { --regulation-even-row: var(--app-surface-soft); }
.results-heading { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; padding-block: 14px; }
.result-tools { display: flex; align-items: center; gap: 8px; min-width: 0; }
.export-button { border: 1px solid var(--app-control-border); background: var(--app-surface); color: var(--color-text-2); }
.result-tools .export-button:hover:not(:disabled) { border-color: var(--app-accent); background: transparent; color: var(--app-accent); }
.result-search { display: flex; align-items: stretch; width: min(100%, 276px); min-width: 0; }
.result-search :deep(.arco-input-wrapper) { min-width: 0; border: 1px solid var(--app-control-border); border-right: 0; border-radius: 4px 0 0 4px; }
.result-search :deep(.arco-btn) { flex: 0 0 36px; padding: 0; border: 1px solid var(--app-control-border); border-left: 0; border-radius: 0 4px 4px 0; background: var(--app-surface); color: var(--color-text-2); }
.result-search:focus-within :deep(.arco-input-wrapper), .result-search:focus-within :deep(.arco-btn) { border-color: var(--app-accent); }
.result-search:focus-within :deep(.arco-btn) { color: var(--app-accent); }
.view-switch { display: inline-flex; flex: none; gap: 2px; padding: 2px; border-radius: 6px; background: var(--app-surface-soft); }
.view-switch button { display: flex; align-items: center; justify-content: center; width: 32px; min-height: 28px; padding: 0; font-size: 16px; white-space: nowrap; border: 0; border-radius: 4px; background: transparent; color: var(--color-text-2); font: inherit; cursor: pointer; }
.view-switch button[aria-pressed="true"] { background: var(--app-surface); color: var(--app-accent); box-shadow: var(--app-shadow-4); }
.result-title { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; }
.result-count { color: var(--color-text-2); font-size: 12px; }
.result-state { padding: 24px 20px; }
.table-wrap { overflow-x: auto; }
table { width: 100%; min-width: 1000px; border-collapse: collapse; text-align: left; }
.floating-table-header { position: fixed; z-index: 19; background: var(--app-table-header); pointer-events: none; }
.floating-table-viewport { overflow: hidden; }
.floating-table-header table { min-width: 0; table-layout: fixed; }
.floating-table-header :deep(button) { pointer-events: auto; }
td { height: 60px; padding: 12px 10px; color: var(--color-text-1); line-height: 22px; }
tbody tr.regulation-row { cursor: pointer; }
tbody tr.regulation-row:focus-visible { outline: 2px solid var(--app-accent); outline-offset: -2px; }
tbody tr:nth-child(even) { background: var(--regulation-even-row); }
tbody tr:focus-within, tbody tr:hover { background: var(--regulation-row-hover); }
.regulation-name { width: 32%; min-width: 250px; }
.title-link { color: var(--color-text-1); text-decoration: none; overflow-wrap: anywhere; }
.title-link:hover, .original-link:hover, a.document-tag:hover { color: var(--app-primary-strong); text-decoration: none; }
.document-tags { display: inline-flex; flex-wrap: wrap; gap: 4px; margin-inline-start: 6px; vertical-align: middle; }
.document-tag { border-radius: 4px; padding: 1px 5px; background: var(--app-primary-light-bg); color: var(--app-primary-strong); font-size: 12px; white-space: nowrap; text-decoration: none; }
.language-value { white-space: nowrap; }
.data-value, .result-count { white-space: nowrap; font-variant-numeric: tabular-nums; }
.row-actions { display: flex; align-items: center; gap: 6px; white-space: nowrap; }
.original-link { display: inline-flex; align-items: center; gap: 4px; color: var(--app-accent); text-decoration: none; }
.version-label { display: inline-block; border-radius: 4px; background: var(--app-surface-soft); padding: 2px 6px; color: var(--color-text-2); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.favorite { display: grid; width: 32px; height: 32px; place-items: center; border: 0; border-radius: 4px; background: transparent; color: var(--color-text-2); font-size: 16px; cursor: pointer; }
.favorite:hover, .favorite[aria-pressed="true"] { color: var(--app-accent); background: var(--app-primary-light-bg); }
.regulation-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin: 0; padding: 0; list-style: none; }
.regulation-card { position: relative; display: flex; flex-direction: column; gap: 14px; min-width: 0; padding: 16px 18px 10px; border: 1px solid var(--app-divider); border-radius: 12px; background: var(--app-surface); }
.regulation-card:hover, .regulation-card:focus-within { border-color: color-mix(in srgb, var(--app-accent) 46%, var(--app-divider)); box-shadow: var(--app-shadow-4); }
.card-header, .card-footer, .card-version, .card-actions { display: flex; gap: 8px; }
.card-header { align-items: flex-start; gap: 12px; }
.card-footer, .card-version, .card-actions { align-items: center; }
.card-footer { justify-content: space-between; }
.card-status { flex: none; margin-inline-start: auto; }
.card-title { min-width: 0; margin: 0; font-size: 16px; font-weight: 400; line-height: 1.5; }
.card-detail::after { position: absolute; inset: 0; z-index: 1; border-radius: 12px; content: ''; }
.card-detail:focus-visible { outline: none; }
.card-detail:focus-visible::after { outline: 2px solid var(--app-accent); outline-offset: 2px; }
.card-actions > * { position: relative; z-index: 2; flex: none; }
.card-metadata { margin-top: auto; padding: 12px; border-radius: 8px; background: var(--regulation-even-row); }
.card-facts { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 146px), 1fr)); gap: 8px 14px; margin: 0; font-size: 12px; }
.card-languages { margin-top: 8px; }
.card-facts > div { display: grid; grid-template-columns: 58px minmax(0, 1fr); align-items: baseline; column-gap: 6px; min-width: 0; white-space: nowrap; }
.card-facts dt { color: var(--color-text-2); }
.card-facts dd { min-width: 0; margin: 0; overflow: hidden; text-overflow: ellipsis; }
@media (max-width: 767px) {
  .results { padding-inline: 12px; }
  .favorite, .view-switch button { min-height: 44px; }
  .result-tools { flex-wrap: wrap; }
  .regulation-grid { grid-template-columns: minmax(0, 1fr); }
  .card-actions .favorite { width: 44px; }
}
</style>
