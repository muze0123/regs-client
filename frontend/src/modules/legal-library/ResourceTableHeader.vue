<script setup lang="ts">
import { IconCaretUp,IconCaretDown } from '@arco-design/web-vue/es/icon';
defineProps<{columns:string[]; sort:string; descending:boolean; inactive?:boolean}>();
defineEmits<{sort:[name:string]}>();
const dates = ['发布时间','生效时间','新车型实施时间','新车辆实施时间'];
</script>
<template>
  <thead><tr><th v-for="name in columns" :key="name" scope="col" :aria-sort="sort === name ? (descending?'descending':'ascending') : undefined">
    <button v-if="dates.includes(name)" :data-sort-field="name" :inert="inactive" :aria-label="'按'+name+'排序'" @click="$emit('sort',name)">
      {{ name }}<span class="app-sort-carets" aria-hidden="true"><IconCaretUp :class="{active:sort===name && !descending}"/><IconCaretDown :class="{active:sort===name && descending}"/></span>
    </button><template v-else>{{ name }}</template>
  </th></tr></thead>
</template>
<style scoped>
th { height:50px; padding:0 12px; font-weight:400; white-space:nowrap; background:var(--app-table-header); }
button { display:inline-flex; align-items:center; gap:5px; border:0; padding:0; background:transparent; color:inherit; font:inherit; cursor:pointer; }
</style>
