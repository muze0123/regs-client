<script setup lang="ts">
import { IconCaretDown, IconCaretUp } from '@arco-design/web-vue/es/icon';

type SortField = 'published' | 'effective';
defineProps<{
  dateFields: readonly { key: SortField; label: string }[];
  sortField?: SortField;
  sortDirection: 'ascending' | 'descending';
  inactive?: boolean;
}>();
defineEmits<{ sort: [field: SortField] }>();
</script>

<template>
  <thead>
    <tr>
      <th scope="col">法规名称</th><th scope="col">国家/组织</th><th scope="col">状态</th>
      <th v-for="field in dateFields" :key="field.key" scope="col" :aria-label="field.label" :aria-sort="sortField === field.key ? sortDirection : undefined">
        <button :inert="inactive" type="button" class="date-sort" :data-sort-field="field.key" :aria-label="'按' + field.label + '排序'" @click="$emit('sort', field.key)">
          {{ field.label }}
          <span class="app-sort-carets" aria-hidden="true">
            <icon-caret-up :class="{ active: sortField === field.key && sortDirection === 'ascending' }" />
            <icon-caret-down :class="{ active: sortField === field.key && sortDirection === 'descending' }" />
          </span>
        </button>
      </th>
      <th scope="col">版本</th><th scope="col">原文语种</th><th scope="col">译文语种</th><th scope="col">操作</th>
    </tr>
  </thead>
</template>

<style scoped>
th { padding: 9px 10px; background: var(--app-table-header); color: var(--color-text-2); white-space: nowrap; font-weight: 400; }
.date-sort { display: inline-flex; align-items: center; gap: 5px; border: 0; padding: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; }
</style>
