<script setup lang="ts">
import { t } from '../../../app/strings';
import AppEmpty from '../../../shared/components/AppEmpty.vue';

defineProps<{
  /** 菜单项文案 key，由路由 props 传入 */
  labelKey: string;
}>();
</script>

<template>
  <main class="pending-module" :aria-label="t(labelKey)">
    <AppEmpty :description="t('pending.description')" />
  </main>
</template>

<style scoped>
.pending-module { padding: 16px; }
.pending-module :deep(.arco-empty) { padding: 96px 0; }
</style>
