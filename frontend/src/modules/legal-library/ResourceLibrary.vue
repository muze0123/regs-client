<script setup lang="ts">
import { computed, defineAsyncComponent, ref, shallowRef, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Message } from '@arco-design/web-vue';
import { IconCloseCircleFill, IconDown, IconDownload, IconSettings } from '@arco-design/web-vue/es/icon';
import AppEmpty from '../../shared/components/AppEmpty.vue';
import AppPagination from '../../shared/components/AppPagination.vue';
import { groups } from './categories';
import { loadRegulations, splitOptions } from './regulations';

import FilterOptionsRow from './FilterOptionsRow.vue';
import { vehicleTypes, vehicleKey } from './vehicleTypes';
import ColumnSettingsPopover, { type ColumnSettingsItem } from '../../shared/components/ColumnSettingsPopover.vue';
import ResourceTableHeader from './ResourceTableHeader.vue';
import { useFloatingHeader } from './useFloatingHeader';
import QuestionAttachmentPreview from './QuestionAttachmentPreview.vue';
import { downloadCatalogueWorkbook, fillChecklistWorkbook } from './catalogueExports';
import { download as downloadBlob } from './questionExports';

const props = defineProps<{navigation?:HTMLElement}>();
const { table, tableWrap, stickyTable, floatingHeader, scheduleHeaderMeasure } = useFloatingHeader(() => props.navigation);
const versions = ['2026年9月版','2026年6月版','2026年3月版'];
const showUpdates = ref(false);
const updates = [
  '2026-09-15 16:48:16 【框架法规】新增法规:AMR M2 & M3,版本:CY 2026-Sep 2025',
  '2026-09-15 16:48:16 【框架法规】新增法规:IMR EUD,版本:CY 2026-Sep 2025',
  '2026-09-15 16:49:01 【整车准入】新增法规:AMR M2 & M3,版本:CY 2026-Sep 2025',
  '2026-09-15 16:49:01 【整车准入】新增法规:IMR EUD,版本:CY 2026-Sep 2025',
  '2026-09-15 16:49:32 【框架法规】修改法规:AMR M2 & M3,版本:CY 2026-Sep 2025,修改内容:动力类型更新为【传统燃料、BEV、HEV、PHEV、FCEV】,车辆类型更新为【整车】',
  '2026-09-15 16:49:32 【框架法规】修改法规:IMR EUD,版本:CY 2026-Sep 2025,修改内容:动力类型更新为【传统燃料、BEV、HEV、PHEV、FCEV】,车辆类型更新为【整车】',
];
// 时间固定为第一段 YYYY-MM-DD HH:mm:ss，其余为更新内容；内容单独成列，换行时从内容列左边界起排。
const updateRows = computed(() => updates.map(line => {
  const match = /^(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2})\s+(.*)$/.exec(line);
  return match ? { time: match[1], content: match[2] } : { time: '', content: line };
}));
const countryMap = ref<Record<string,string[]>>({});
const openRegion = ref('');
const countryQuery = ref('');
const countryMatches = computed(() => (countryMap.value[openRegion.value] ?? []).filter(
  name => name.toLowerCase().includes(countryQuery.value.trim().toLowerCase()),
));
function openCountries(region:string, open:boolean) {
  if (open) { openRegion.value = region; countryQuery.value = ''; }
  else if (openRegion.value === region) openRegion.value = '';
}
const tabs = ['法规清单','认证及配置要求','市场介绍','培训课件','调研报告'];
const certTypes = ['整车认证要求','零部件认证要求','车辆配置要求','随车件等其他要求','排放要求','能耗要求','厂审及证书管理等其他要求'];
const lawTypes = ['框架法规','整车准入','回收利用','无线电','有害物质','碳排放/碳足迹','N-CP新车评估','网络安全和数据保护','税收及补贴'];
const lawColumns = ['法规编号','文件名称','法规类型','国家/组织','版本','发布时间','生效时间','车辆类型','动力类型','适用整车/部件','新车型实施时间','新车辆实施时间','备注'];
const certColumns = ['项目名称','要求类别','国家/组织','车辆类型','认证要求','版本','实施时间','说明'];
const route = useRoute();
const router = useRouter();
const tab = computed(() => tabs.includes(String(route.query.tab)) ? String(route.query.tab) : tabs[0]);
const law = computed(() => tab.value === tabs[0]);
const cert = computed(() => tab.value === tabs[1]);
const certType = ref('');
const columns = computed(() => {
  if (law.value) return lawColumns;
  if (cert.value) return certColumns;
  return ['国家/组织','文件名称','操作'];
});
const settingsOpen = ref(false);
const defaults = computed(() => columns.value.map((key,i) => ({key,label:key,visible:true,disabled:i===0})));
const preferences = ref<Record<string,ColumnSettingsItem[]>>({});
const columnGroup = computed(() => cert.value ? tab.value + certType.value : tab.value);
const settings = computed({
  get: () => preferences.value[columnGroup.value] ?? defaults.value,
  set: items => { preferences.value[columnGroup.value] = items; },
});
watch(columnGroup, () => { settingsOpen.value = false; });
const visible = computed(() => settings.value.filter(i => i.visible).map(i => i.key));
const sort = ref('');
const descending = ref(false);
function changeSort(name:string) {
  descending.value = sort.value === name && !descending.value;
  sort.value = name;
  page.value = 1;
}
watch(visible, cols => { if (!cols.includes(sort.value)) sort.value = ''; }, {flush:'post'});
type ResourceRow = Record<string,string>;
const records = ref<ResourceRow[]>([]);
const loading = ref(false);
const failed = ref(false);
// Local checklist examples reuse identifiable entries from the catalogue export.
// Checklist-only metadata is left blank until the resource service is connected.
const examples: Record<string,string> = {
  'snapshot-2':'回收利用','snapshot-87':'无线电','snapshot-90':'无线电','snapshot-98':'无线电',
  'snapshot-110':'回收利用','snapshot-112':'有害物质','snapshot-154':'回收利用','snapshot-200':'回收利用',
  'snapshot-243':'框架法规','snapshot-260':'有害物质','snapshot-261':'有害物质','snapshot-308':'网络安全和数据保护',
  'snapshot-309':'网络安全和数据保护','snapshot-318':'网络安全和数据保护','snapshot-525':'整车准入',
};
async function load() {
  loading.value = true;
  failed.value = false;
  try {
    const catalogue = await loadRegulations();
    const regions = new Map<string,Set<string>>();
    function add(region:string, name:string) {
      if (!regions.has(region)) regions.set(region,new Set());
      regions.get(region)!.add(name);
    }
    groups.forEach(group => group.items.forEach(item => add(group.zh,item.zh)));
    catalogue.forEach(row => add(row.region,row.jurisdiction));
    countryMap.value = Object.fromEntries([...regions].map(([region,names]) => [region,[...names]]));
    records.value = catalogue.filter(row => examples[row.id]).map((row,index) => ({
      '清单版本':versions[index % versions.length],
      '法规编号':row.number,'文件名称':row.title,'法规类型':examples[row.id],'国家/组织':row.jurisdiction,
      '区域':row.region,'版本':row.versions.join('、'),'发布时间':row.published,'生效时间':row.effective,'车辆类型':row.vehicles,'功能模块':row.modules,
    }));
  } catch { failed.value = true; }
  finally { loading.value = false; }
}
void load();
// 认证及配置要求示例数据：字段与 certColumns 对齐，另附筛选用的「区域」「清单版本」。
const certBase: ResourceRow[] = [
  { '项目名称':'乘用车整车型式认证','要求类别':'整车认证要求','国家/组织':'德国','区域':'欧洲','车辆类型':'M1','认证要求':'欧盟整车型式认证（WVTA）','版本':'2026年9月版','清单版本':'2026年9月版','实施时间':'2026-09-01','说明':'适用于全新车型首次准入' },
  { '项目名称':'重型商用车排放认证','要求类别':'排放要求','国家/组织':'美国','区域':'北美洲','车辆类型':'N3','认证要求':'EPA 重车排放标准','版本':'2026年9月版','清单版本':'2026年9月版','实施时间':'2026-07-01','说明':'覆盖柴油及替代燃料重车' },
  { '项目名称':'动力电池安全认证','要求类别':'零部件认证要求','国家/组织':'日本','区域':'亚洲','车辆类型':'M1','认证要求':'动力电池安全测试','版本':'2026年6月版','清单版本':'2026年6月版','实施时间':'2026-06-15','说明':'依据最新电池安全法规' },
  { '项目名称':'车辆配置符号规范','要求类别':'车辆配置要求','国家/组织':'英国','区域':'欧洲','车辆类型':'M2','认证要求':'配置符号标注要求','版本':'2026年6月版','清单版本':'2026年6月版','实施时间':'2026-05-20','说明':'适用于公告配置申报' },
  { '项目名称':'车载充电器合规要求','要求类别':'随车件等其他要求','国家/组织':'韩国','区域':'亚洲','车辆类型':'M1','认证要求':'车载充电设备合规','版本':'2026年3月版','清单版本':'2026年3月版','实施时间':'2026-03-10','说明':'含电磁兼容要求' },
  { '项目名称':'整车能耗申报要求','要求类别':'能耗要求','国家/组织':'法国','区域':'欧洲','车辆类型':'N1','认证要求':'燃料消耗量申报','版本':'2026年3月版','清单版本':'2026年3月版','实施时间':'2026-02-01','说明':'按 WLTP 工况核算' },
  { '项目名称':'生产企业厂审要求','要求类别':'厂审及证书管理等其他要求','国家/组织':'美国','区域':'北美洲','车辆类型':'N2','认证要求':'生产一致性厂审','版本':'2026年6月版','清单版本':'2026年6月版','实施时间':'2026-06-01','说明':'每三年复审一次' },
  { '项目名称':'商用车制动系统认证','要求类别':'整车认证要求','国家/组织':'德国','区域':'欧洲','车辆类型':'N2','认证要求':'制动系统型式认证','版本':'2026年9月版','清单版本':'2026年9月版','实施时间':'2026-08-15','说明':'含电子稳定程序要求' },
];
const certPlaces = [['德国','欧洲'], ['美国','北美洲'], ['日本','亚洲'], ['英国','欧洲'], ['韩国','亚洲'], ['法国','欧洲'], ['加拿大','北美洲'], ['澳大利亚','大洋洲']];
const certRecords: ResourceRow[] = [
  ...certBase,
  ...Array.from({ length: 16 }, (_, i) => {
    const base = certBase[i % certBase.length];
    const version = versions[i % versions.length];
    const [country, region] = certPlaces[i % certPlaces.length];
    return { ...base, '项目名称': base['项目名称'] + '（补充 ' + (i + 1) + '）', '国家/组织': country, '区域': region,
      '版本': version, '清单版本': version, '实施时间': '2026-' + String((i % 9) + 1).padStart(2,'0') + '-15' };
  }),
];
// 市场介绍／培训课件／调研报告示例数据：文件列关联本地 PDF，供操作列预览与下载。
const docSources = [
  `${import.meta.env.BASE_URL}news/ru-tachograph-2026.pdf`,
  `${import.meta.env.BASE_URL}news/1469751559897088.pdf`,
];
const docBase: ResourceRow[] = [
  { '国家/组织':'德国','区域':'欧洲','文件名称':'德国汽车市场准入概览.pdf','_src':docSources[0] },
  { '国家/组织':'日本','区域':'亚洲','文件名称':'日本乘用车市场监管解读.pdf','_src':docSources[1] },
  { '国家/组织':'美国','区域':'北美洲','文件名称':'美国排放法规培训课件.pdf','_src':docSources[0] },
  { '国家/组织':'英国','区域':'欧洲','文件名称':'英国整车型式认证培训.pdf','_src':docSources[1] },
  { '国家/组织':'韩国','区域':'亚洲','文件名称':'韩国车辆配置调研报告.pdf','_src':docSources[0] },
  { '国家/组织':'法国','区域':'欧洲','文件名称':'欧洲新能源车市场调研.pdf','_src':docSources[1] },
  { '国家/组织':'俄罗斯','区域':'欧洲','文件名称':'俄罗斯认证要求调研.pdf','_src':docSources[0] },
  { '国家/组织':'中国','区域':'亚洲','文件名称':'中国汽车标准体系介绍.pdf','_src':docSources[1] },
];
const docPlaces = [['德国','欧洲'], ['日本','亚洲'], ['美国','北美洲'], ['英国','欧洲'], ['韩国','亚洲'], ['法国','欧洲'], ['俄罗斯','欧洲'], ['中国','亚洲']];
const docRows: ResourceRow[] = [
  ...docBase,
  ...Array.from({ length: 16 }, (_, i) => {
    const base = docBase[i % docBase.length];
    const [country, region] = docPlaces[i % docPlaces.length];
    return { ...base, '国家/组织': country, '区域': region, '文件名称': base['文件名称'].replace(/\.pdf$/, '') + '（补充 ' + (i + 1) + '）.pdf' };
  }),
];
const filters = ref<Record<string,string>>({});
const all = '全部';
const source = computed(() => law.value ? records.value : cert.value ? certRecords : docRows);
const fields = computed(() => [
  ...(law.value ? [{label:'法规类型',key:'法规类型',options:lawTypes}] : []),
  {label:'国家/组织',key:'区域',options:['国际组织','亚洲','大洋洲','非洲','欧洲','北美洲','南美洲']},
  ...(law.value || cert.value ? [{label:'车辆类型',key:'车辆类型',options:vehicleTypes}] : []),
  ...(law.value ? [{label:'动力类型',key:'动力类型',options:['传统燃料','BEV','HEV','PHEV','FCEV']}] : []),
  ...(law.value || cert.value ? [{label:law.value ? '清单版本' : '版本',key:'清单版本',options:versions}] : []),
]);
const filtered = computed(() => source.value.filter(row =>
  (!cert.value || !certType.value || row['要求类别'] === certType.value)
  && Object.entries(filters.value).every(([key,value]) =>
    !value || (key === '车辆类型' ? splitOptions(row[key]).some(v => vehicleKey(v) === vehicleKey(value)) : row[key] === value))));
const page = ref(1);
const size = ref(law.value ? 10 : 20);
const sorted = computed(() => {
  if (!sort.value) return filtered.value;
  return [...filtered.value].sort((a,b) => {
    const left = a[sort.value], right = b[sort.value];
    if (!left || !right) return Number(!left)-Number(!right);
    return left.localeCompare(right) * (descending.value ? -1 : 1);
  });
});
const pageRows = computed(() => sorted.value.slice((page.value-1)*size.value,page.value*size.value));
function select(key: string, value: string) {
  if (key === '区域') delete filters.value['国家/组织'];
  filters.value[key] = value === all ? '' : value;
  page.value = 1;
}
watch([tab,certType], () => {
  filters.value = {}; openRegion.value = ''; sort.value = ''; page.value = 1;
  // 非法规 tab 示例数据需单页足够长，表头才有滚动至导航栏悬浮的空间。
  size.value = law.value ? 10 : 20;
});
const applied = computed(() => {
  const selected = [
    ...(cert.value ? [{ key: '要求类别', label: '要求类别', value: certType.value }] : []),
    ...fields.value.map(field => ({
      key: field.key,
      label: field.label,
      value: field.key === '区域' && filters.value['国家/组织']
        ? filters.value['国家/组织']
        : (filters.value[field.key] ?? ''),
    })),
  ];
  return selected.filter(entry => entry.value);
});
function removeFilter(key: string) {
  if (key === '区域') { delete filters.value['区域']; delete filters.value['国家/组织']; }
  else if (key === '要求类别') certType.value = '';
  else delete filters.value[key];
  page.value = 1;
}
const filterRevision = ref(0);
function clearFilters() {
  filterRevision.value++;
  filters.value = {};
  if (cert.value) certType.value = '';
  page.value = 1;
}
const previewFile = shallowRef<File>();
const previewing = ref(false);
const downloadingRow = ref('');
async function rowFile(row: ResourceRow): Promise<File> {
  const response = await fetch(row['_src']);
  if (!response.ok) throw new Error('file fetch failed');
  const blob = await response.blob();
  return new File([blob], row['文件名称'], { type: 'application/pdf' });
}
async function previewRow(row: ResourceRow) {
  previewing.value = true;
  try { previewFile.value = await rowFile(row); }
  catch { Message.error('文件加载失败，请重试'); }
  finally { previewing.value = false; }
}
async function downloadRow(row: ResourceRow) {
  downloadingRow.value = row['文件名称'];
  try { downloadBlob(await rowFile(row), row['文件名称']); }
  catch { Message.error('文件下载失败，请重试'); }
  finally { downloadingRow.value = ''; }
}
const exporting = ref(false);
async function download() {
  const names = [...visible.value], rows = [...sorted.value], title = tab.value;
  const isChecklist = law.value;
  exporting.value = true;
  try {
    const { Workbook } = await import('exceljs');
    const book = new Workbook();
    if (isChecklist) {
      fillChecklistWorkbook(book, rows);
      await downloadCatalogueWorkbook(book, '法规清单信息');
      return;
    }
    const sheet = book.addWorksheet(title);
    sheet.columns = names.map(name => ({ header:name,key:name,width:name === '文件名称' ? 65 : 22 }));
    for (const row of rows) sheet.addRow(names.map(key => row[key] ?? ''));
    const url = URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()]));
    const a = document.createElement('a');
    a.href = url; a.download = title + '.xlsx'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch { Message.error('导出失败，请重试'); }
  finally { exporting.value = false; }
}
</script>

<template>
  <section class="filter-panel resource-panel">
    <a-tabs :active-key="tab" @change="value => router.push({ query:{...route.query,tab:value} })">
      <template #extra><button type="button" class="updates-trigger" @click="showUpdates=true">更新说明 <span aria-hidden="true">&gt;&gt;</span></button></template>
      <a-tab-pane v-for="name in tabs" :key="name" :title="name" />
    </a-tabs>
    <a-modal v-model:visible="showUpdates" title="更新说明" :footer="false" width="min(720px, 94vw)">
      <div class="updates">
        <div v-for="(row, index) in updateRows" :key="index" class="update-row">
          <time class="update-time">{{ row.time }}</time>
          <span class="update-content">{{ row.content }}</span>
        </div>
      </div>
    </a-modal>
    <div class="filters">
      <FilterOptionsRow v-if="cert" label="要求类别" :options="certTypes" :selected="certType ? [certType] : []" @choose="certType=$event" />
      <template v-for="field in fields" :key="tab+field.key+filterRevision">
        <FilterOptionsRow v-if="field.key === '区域'" :label="field.label" :options="field.options" :selected="filters['区域']?[filters['区域']]:[]" @choose="select('区域','')">
          <template #default="{value}">
            <a-popover trigger="click" position="bl" :popup-visible="openRegion===value" @popup-visible-change="openCountries(value,$event)">
              <button class="choice" :aria-expanded="openRegion===value" :aria-pressed="filters['区域']===value">{{ value }}{{ filters['区域']===value && filters['国家/组织'] ? ' · '+filters['国家/组织'] : '' }} <IconDown /></button>
              <template #content><div class="country-menu">
                <a-input v-model="countryQuery" allow-clear placeholder="搜索国家/组织" aria-label="搜索国家/组织" />
                <button v-if="!countryQuery.trim()" class="choice" @click="select('区域',value); openRegion=''">全部{{ value }}</button>
                <button v-for="name in countryMatches" :key="name" class="choice"
                  :aria-pressed="filters['国家/组织']===name" @click="select('区域',value); select('国家/组织',name); openRegion=''">{{ name }}</button>
                <span v-if="!countryMatches.length">无匹配项</span>
              </div></template>
            </a-popover>
          </template>
        </FilterOptionsRow>
        <FilterOptionsRow v-else :label="field.label" :options="field.options" :selected="filters[field.key]?[filters[field.key]]:[]" :searchable="field.key==='车辆类型'" @choose="select(field.key,$event)" />
      </template>
    </div>
    <div v-if="applied.length" class="applied-filters" aria-label="已选条件">
      <div class="applied-content">
        <span class="filter-note">已选</span>
        <span v-for="entry in applied" :key="entry.key" class="applied-chip" :title="entry.label + '：' + entry.value">
          <span>{{ entry.label }}：{{ entry.value }}</span>
          <button type="button" class="remove-filter" :aria-label="'移除' + entry.label" @click="removeFilter(entry.key)"><IconCloseCircleFill /></button>
        </span>
      </div>
      <a-button type="text" size="mini" class="clear-filters" @click="clearFilters">清空</a-button>
    </div>
  </section>
  <section class="filter-panel results">
    <div class="tools"><div class="result-title"><h2>{{ tab }}列表</h2><span>共 {{ filtered.length }} 条</span></div>
      <template v-if="law || cert">
      <a-button class="app-btn-neutral-outline" :loading="exporting" :disabled="!filtered.length" @click="download"><template #icon><IconDownload /></template>导出</a-button>
      <ColumnSettingsPopover v-model:visible="settingsOpen" :items="settings" :default-items="defaults" title="列设置" list-aria-label="列设置" show-label="显示" restore-label="恢复默认" @change="settings=$event">
        <a-button class="app-btn-neutral settings-button" aria-label="列设置" title="列设置"><IconSettings /></a-button>
      </ColumnSettingsPopover></template>
    </div>
    <div ref="tableWrap" class="table-scroll" @scroll.passive="scheduleHeaderMeasure">
        <div v-if="floatingHeader" class="floating-table-header"
          :style="{ top: floatingHeader.top + 'px', left: floatingHeader.left + 'px', width: floatingHeader.width + 'px' }">
          <div class="floating-table-viewport"
            :style="{ marginLeft: floatingHeader.inset + 'px', width: floatingHeader.viewportWidth + 'px' }">
            <table ref="stickyTable" aria-label="置顶资料列表表头"
              :style="{ width: floatingHeader.tableWidth + 'px', transform: 'translateX(' + -floatingHeader.scrollLeft + 'px)' }">
              <colgroup>
                <col v-for="(width, index) in floatingHeader.columns" :key="index" :style="{ width: width + 'px' }" />
              </colgroup>
              <ResourceTableHeader :columns="visible" :sort="sort" :descending="descending" @sort="changeSort" />
            </table>
          </div>
        </div>
        <table ref="table" aria-label="资料列表">
          <ResourceTableHeader :columns="visible" :sort="sort" :descending="descending" :inactive="Boolean(floatingHeader)" @sort="changeSort" />
      <tbody><tr v-for="(row, index) in pageRows" :key="row['法规编号'] || row['文件名称'] || index">
        <template v-for="name in visible" :key="name"><td v-if="name === '操作'" class="row-actions">
          <button type="button" class="row-action" :disabled="previewing" @click="previewRow(row)">预览</button>
          <button type="button" class="row-action" :disabled="downloadingRow === row['文件名称']" @click="downloadRow(row)">下载</button>
        </td><td v-else>{{ row[name] || '—' }}</td></template>
      </tr></tbody>
    </table></div>
    <QuestionAttachmentPreview v-if="previewFile" :file="previewFile" @close="previewFile = undefined" />
    <div v-if="law && failed" class="state">资料加载失败 <a-button @click="load">重试</a-button></div>
    <div v-else-if="law && loading" class="state"><a-spin /></div>
    <AppEmpty v-else-if="!filtered.length" description="暂无数据" />
    <AppPagination v-if="filtered.length" :current="page" :page-size="size" :page-size-options="[10,20,50]" :total="filtered.length" @change="page = $event" @page-size-change="size = $event; page = 1" />
  </section>
</template>

<style scoped src="./regulationFilters.css"></style>
<style scoped>
.resource-panel :deep(.arco-tabs-nav) { padding-inline:20px; margin:0; }
.resource-panel :deep(.arco-tabs-content) { display:none; }
.results { padding:16px; }
.tools { display:flex; justify-content:flex-end; gap:8px; margin-bottom:12px; }
.floating-table-header { position: fixed; z-index: 19; background: var(--app-table-header); pointer-events: none; }
.floating-table-viewport { overflow: hidden; }
.floating-table-header table { min-width: 0; table-layout: fixed; }
.floating-table-header :deep(button) { pointer-events: auto; }

.result-title { margin-right:auto; align-self:center; display:flex; flex-wrap:wrap; gap:10px; align-items:baseline; }
.result-title h2 { margin:0; font-size:16px; }
.result-title span { color:var(--color-text-2); font-size:12px; }
.settings-button { width:32px; padding:0; }
.country-menu { display:grid; gap:6px; width:210px; max-height:300px; overflow:auto; }
.country-menu .choice { min-height:28px; justify-content:flex-start; }
.updates-trigger { display:inline-flex; align-items:center; gap:4px; height:32px; padding:0 4px; border:0; background:transparent; color:var(--app-accent); font:inherit; cursor:pointer; }
.updates-trigger:hover { color:var(--app-primary-strong); }
.updates-trigger span { font-size:14px; }
.updates { max-height:60vh; overflow:auto; }
.update-row { display:grid; grid-template-columns:max-content minmax(0,1fr); gap:6px 16px; padding-bottom:12px; line-height:1.7; }
.update-row:last-child { padding-bottom:0; }
.update-time { color:var(--color-text-2); white-space:nowrap; font-variant-numeric:tabular-nums; }
.update-content { min-width:0; overflow-wrap:anywhere; }

.table-scroll { overflow-x:auto; }
table { width:100%; border-collapse:collapse; text-align:left; }
th,td { padding:12px; font-weight:400; border-bottom:1px solid var(--app-divider); }
th { white-space:nowrap; background:var(--app-surface-soft); }
td { min-width:95px; max-width:320px; }
td:nth-child(2) { min-width:220px; }
.row-actions { white-space:nowrap; }
.row-actions .row-action { display:inline-block; margin-right:12px; padding:0; border:0; background:transparent; color:var(--app-accent); font:inherit; cursor:pointer; }
.row-actions .row-action:last-child { margin-right:0; }
.row-actions .row-action:hover:not(:disabled) { color:var(--app-primary-strong); }
.row-actions .row-action:disabled { cursor:not-allowed; color:var(--color-text-4); }
.state { padding:32px; text-align:center; }
@media (max-width: 767px) { .row-actions .row-action { min-height:44px; } }
</style>
