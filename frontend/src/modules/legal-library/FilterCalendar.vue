<script setup lang="ts">
import dayjs from 'dayjs';
import { datePresets, dateRange } from './filterDates';

const props = defineProps<{ field: string; label: string; selection: string[] }>();
const emit = defineEmits<{ close: []; select: [string | string[] | undefined] }>();
// Older links used whole months or years. Highlight their full interval on opening.
const dateDraft = dateRange(props.selection).map((value, index) => {
  if (value.length === 10) return value;
  const unit = value.length === 4 ? 'year' : 'month';
  return (index ? dayjs(value).endOf(unit) : dayjs(value).startOf(unit)).format('YYYY-MM-DD');
});
function applyRange(range: unknown) {
  if (Array.isArray(range) && range.length === 2 && range.every(Boolean)) emit('select', range);
}
</script>
<template>
  <div role="group" :id="'reg-filter-options-' + field" class="date-popup search-date-popup" :aria-label="label + '日期选择'"
    @keydown.esc.stop="emit('close')">
    <div class="date-shortcuts" role="group" aria-label="快捷日期范围">
      <button v-for="preset in datePresets" :key="preset.key" type="button"
        :aria-pressed="selection[0] === preset.key"
        @click="emit('select', selection[0] === preset.key ? undefined : preset.key)">{{ preset.label }}</button>
    </div>
    <div class="calendar-body">
      <a-range-picker :model-value="dateDraft" value-format="YYYY-MM-DD" hide-trigger
        popup-visible @change="applyRange" />
    </div>
  </div>
</template>
<style scoped src="./regulationFilters.css"></style>
<style scoped>
.search-date-popup {
  display: grid;
  grid-template-columns: clamp(76px, 15vw, 124px) minmax(0, 1fr);
  width: min(756px, calc(100vw - 32px));
}
.date-shortcuts {
  display: flex;
  flex-direction: column;
  padding: 6px 0;
  border-right: 1px solid var(--app-divider);
}
.date-shortcuts button {
  min-height: 36px;
  padding: 0 4px;
  border: 0;
  background: transparent;
  color: var(--color-text-2);
  font: inherit;
  cursor: pointer;
}
.date-shortcuts button:hover, .date-shortcuts button[aria-pressed="true"] {
  color: var(--app-accent);
  background: rgb(var(--primary-1));
}
@media (max-width: 740px) {
  .search-date-popup .calendar-body :deep(.arco-picker-range-wrapper) { grid-template-columns: minmax(0, 1fr); }
  .search-date-popup .calendar-body :deep(.arco-picker-range-wrapper > div + div) { border-left: 0; border-top: 1px solid var(--app-divider); }
}
</style>
