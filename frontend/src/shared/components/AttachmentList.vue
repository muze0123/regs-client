<script setup lang="ts">
import { IconDelete, IconDownload, IconEye } from '@arco-design/web-vue/es/icon';
import FileTypeIcon from './FileTypeIcon.vue';
defineProps<{ files: File[]; downloadable?: boolean; removable?: boolean }>();
defineEmits<{ preview: [File]; download: [File]; remove: [File] }>();
</script>
<template>
          <ul v-if="files.length" class="attachment-list" aria-label="已上传附件">
            <li v-for="(file, index) in files" :key="index">
              <FileTypeIcon :name="file.name" />
              <span :title="file.name">{{ file.name }}</span>
              <div class="attachment-actions">
                <a-tooltip content="预览">
                  <a-button type="text" class="attachment-action" :aria-label="'预览 ' + file.name" @click="$emit('preview', file)">
                    <template #icon><IconEye /></template>
                  </a-button>
                </a-tooltip>
                <a-tooltip v-if="downloadable" content="下载">
                  <a-button type="text" class="attachment-action" :aria-label="'下载 ' + file.name" @click="$emit('download', file)">
                    <template #icon><IconDownload /></template>
                  </a-button>
                </a-tooltip>
                <a-tooltip v-if="removable" content="删除">
                  <a-button type="text" class="attachment-action" :aria-label="'删除 ' + file.name" @click="$emit('remove', file)">
                    <template #icon><IconDelete /></template>
                  </a-button>
                </a-tooltip>
              </div>
            </li>
          </ul>
</template>
<style scoped>
.attachment-list { display: grid; justify-self: start; width: min(440px, 100%); gap: 8px; margin: 0; padding: 0; list-style: none; }
.attachment-list li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 8px; min-width: 0; box-sizing: border-box; padding: 4px 8px; border-radius: 6px; background: var(--app-surface-soft); }
.attachment-list li > span { overflow-wrap: anywhere; }
.attachment-actions { display: flex; align-items: center; justify-self: end; }
.attachment-list .attachment-action { color: var(--color-text-2); }
.attachment-list .attachment-action:hover { color: var(--app-accent); }
@media (max-width: 767px) {
  .attachment-list .attachment-action { min-height: 44px; min-width: 44px; }
}
</style>
