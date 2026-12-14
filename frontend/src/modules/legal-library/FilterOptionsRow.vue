<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, onUpdated, ref, useId } from 'vue';
import { IconDown, IconSearch } from '@arco-design/web-vue/es/icon';

const props = defineProps<{label:string; options:string[]; selected:string[]; searchable?:boolean; omitAll?:boolean}>();
defineEmits<{choose:[value:string]}>();
const expanded = ref(false);
const searching = ref(false);
const keyword = ref('');
const queryInput = ref<{focus:() => void}>();
const trigger = ref<HTMLButtonElement>();
const list = ref<HTMLElement>();
const id = useId();
const overflowing = ref(false);
const filtered = computed(() => props.options.filter(value => value.toLowerCase().includes(keyword.value.trim().toLowerCase())));
async function openSearch() {
  searching.value = true;
  await nextTick();
  queryInput.value?.focus();
}
function reset() {
  keyword.value = '';
  searching.value = false;
  expanded.value = false;
}
async function dismissSearch() {
  keyword.value = '';
  searching.value = false;
  await nextTick();
  trigger.value?.focus();
}
defineExpose({reset});
function measure() {
  const choices = list.value;
  if (!choices) return;
  const children = Array.from(choices.children) as HTMLElement[];
  const row = choices.parentElement!;
  const label = row.querySelector<HTMLElement>('.filter-label')!;
  const search = row.querySelector<HTMLElement>('.country-search');
  const gap = parseFloat(getComputedStyle(row).columnGap);
  const available = window.matchMedia('(max-width: 767px)').matches ? choices.clientWidth
    : row.clientWidth - label.offsetWidth - gap - (search ? search.offsetWidth + gap : 0);
  const chipGap = parseFloat(getComputedStyle(choices).columnGap);
  const needed = children.reduce((width, el) => width + el.getBoundingClientRect().width, 0)
    + Math.max(0,children.length-1)*chipGap;
  overflowing.value = needed > available + 0.5;
  for (const el of children) el.inert = !expanded.value && el.offsetTop !== children[0]?.offsetTop;
}
let observer:ResizeObserver;
onMounted(() => { observer = new ResizeObserver(measure); observer.observe(list.value!); measure(); });
onUpdated(measure);
onUnmounted(() => observer.disconnect());
</script>
<template>
  <div class="filter-row country-row">
    <span class="filter-label">{{ label }}</span>
    <div :id="id" ref="list" class="choices country-choices" :class="{collapsed:!expanded}" role="group" :aria-label="label">
      <button v-if="!omitAll && !keyword.trim()" type="button" class="choice" :aria-pressed="!selected.length" @click="$emit('choose','')">全部</button>
      <template v-for="value in filtered" :key="value"><slot :value="value">
        <button type="button" class="choice country-option" :aria-pressed="selected.includes(value)" :title="value" @click="$emit('choose',value)">{{ value }}</button>
      </slot></template>
      <span v-if="!filtered.length" role="status" class="filter-note">未找到匹配的{{ label }}</span>
    </div>
    <div v-if="searchable || overflowing" class="country-tools">
      <div v-if="searchable" class="country-search" :class="{open:searching}">
        <button v-if="!searching" ref="trigger" type="button" class="country-search-trigger" :aria-label="'搜索'+label" @click="openSearch"><IconSearch /></button>
        <a-input v-else ref="queryInput" v-model="keyword" size="mini" :placeholder="'搜索'+label" :aria-label="'搜索'+label" allow-clear
          @keydown.esc.stop="dismissSearch" @blur="searching=Boolean(keyword.trim())">
          <template #prefix><IconSearch /></template>
        </a-input>
      </div>
      <button v-if="overflowing" type="button" class="country-toggle" :aria-controls="id" :aria-expanded="expanded" @click="expanded=!expanded">
        {{ expanded?'收起':'展开' }}<IconDown class="choice-arrow" :class="{expanded}" />
      </button>
    </div>
  </div>
</template>
<style scoped src="./regulationFilters.css"></style>
<style scoped>
.filter-row.country-row { grid-template-columns: 78px minmax(0, 1fr) auto; }
.country-row:not(:has(.country-tools)) { grid-template-columns:78px minmax(0,1fr); }
.country-choices { position: relative; align-content: flex-start; }
.country-choices.collapsed { max-height: var(--filter-chip-height); overflow: clip; }
.country-choices :deep(.choice) { flex: none; max-width: 100%; }
.country-choices .country-option { padding-inline:10px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; display:block; }
.country-choices .filter-note { line-height: var(--filter-chip-height); }
.country-tools { justify-self:end; display: flex; align-items: center; gap: 12px; }
.country-search { width: 24px; min-width: 0; height: 24px; overflow: hidden; transition: width 200ms linear; }
.country-search.open { width: 150px; }
.country-search .arco-input-wrapper { width: 100%; height: 24px; border-radius: 12px; }
.country-search-trigger { display: grid; place-items: center; width: 24px; height: 24px; margin-left: auto; padding: 0; border: 0; background: transparent; color: var(--color-text-2); font-size: 16px; cursor: pointer; }
.country-search-trigger:hover, .country-search-trigger:focus-visible { color: var(--app-accent); }
@media (prefers-reduced-motion: reduce) {
  .country-search { transition: none; }
}
.country-toggle { display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0; border: 0; background: transparent; color: var(--color-text-2); font: inherit; cursor: pointer; white-space: nowrap; }
.country-toggle:hover, .country-toggle:active { color: var(--app-accent); }
@media (max-width: 767px) {
  .filter-row.country-row { grid-template-columns: auto minmax(0, 1fr); }
  .country-tools { grid-column: 2; grid-row: 1; justify-self: end; max-width: 100%; gap: 6px; }
  .country-tools .arco-input-wrapper { min-width: 0; }
  .country-choices { grid-column: 1 / -1; }
}
</style>
