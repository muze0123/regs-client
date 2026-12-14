<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { IconLeft, IconRight } from '@arco-design/web-vue/es/icon';

const props = defineProps<{
  current: number;
  pageSize: number;
  pageSizeOptions: number[];
  total: number;
}>();
const emit = defineEmits<{ change: [page: number]; pageSizeChange: [size: number] }>();
const pageCount = computed(() => Math.ceil(props.total / props.pageSize));
const pageOptions = computed(() => props.pageSizeOptions.map((size) => ({ value: size, label: size + ' 条/页' })));
const pageNumbers = computed(() => {
  const count = Math.min(5, pageCount.value);
  const first = Math.max(1, Math.min(props.current - 2, pageCount.value - count + 1));
  return Array.from({ length: count }, (_, index) => first + index);
});
const jump = ref(String(props.current));
watch(() => props.current, (value) => { jump.value = String(value); });

function submitJump() {
  const input = jump.value.trim();
  const requested = /^\d+$/.test(input) ? Number(input) : props.current;
  const target = Math.max(1, Math.min(pageCount.value, requested));
  jump.value = String(target);
  if (target !== props.current && pageCount.value) emit('change', target);
}
</script>

<template>
  <nav class="app-pagination" aria-label="分页">
    <span class="pagination-total">共 {{ total }} 条</span>
    <a-select class="app-page-size" aria-label="每页条数" :model-value="pageSize" :options="pageOptions"
      @change="$emit('pageSizeChange', Number($event))" />
    <div class="pagination-pages">
      <button type="button" class="pagination-arrow" aria-label="上一页" :disabled="current <= 1" @click="$emit('change', current - 1)"><icon-left /></button>
      <button v-for="page in pageNumbers" :key="page" type="button" class="pagination-number" :class="{ active: page === current }"
        :aria-label="'第 ' + page + ' 页'" :aria-current="page === current ? 'page' : undefined"
        @click="page !== current && $emit('change', page)">{{ page }}</button>
      <button type="button" class="pagination-arrow" aria-label="下一页" :disabled="current >= pageCount" @click="$emit('change', current + 1)"><icon-right /></button>
    </div>
    <form class="pagination-jumper" @submit.prevent="submitJump">
      <span>跳至</span>
      <a-input v-model="jump" class="app-page-jump" :input-attrs="{ 'aria-label': '跳至页码', inputmode: 'numeric' }" :disabled="pageCount < 2" />
      <span>/{{ pageCount }} 页</span>
    </form>
  </nav>
</template>

<style scoped>
.app-pagination { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 8px; padding-block: 14px; font-size: 14px; line-height: 22px; color: var(--color-text-2); }
.pagination-total { margin-inline-end: 8px; white-space: nowrap; }
.pagination-pages, .pagination-jumper { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
</style>
