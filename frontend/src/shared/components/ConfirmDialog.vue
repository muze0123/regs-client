<script setup lang="ts">
import { computed, useId } from 'vue';
import { IconCheckCircle, IconClose, IconCloseCircle, IconExclamationCircle, IconInfoCircle, IconQuestionCircle } from '@arco-design/web-vue/es/icon';

const icons = {
  question: IconQuestionCircle,
  info: IconInfoCircle,
  warning: IconExclamationCircle,
  success: IconCheckCircle,
  danger: IconCloseCircle,
};

const props = withDefaults(defineProps<{
  visible: boolean;
  title: string;
  description?: string | string[];
  icon?: keyof typeof icons;
  okText?: string;
  cancelText?: string;
  single?: boolean;
  busy?: boolean;
}>(), { icon: 'question', cancelText: '取消' });
const emit = defineEmits<{ 'update:visible': [value: boolean]; confirm: [] }>();
const titleId = useId();
const lines = computed(() => [props.description ?? []].flat().filter(Boolean));

function close() {
  if (!props.busy) emit('update:visible', false);
}
</script>

<template>
  <a-modal :visible="visible" :width="560" :closable="false" :mask-closable="!busy" :esc-to-close="!busy"
    class="app-confirm-dialog" role="dialog" aria-modal="true" :aria-labelledby="titleId" @cancel="close">
    <template #title>
      <a-button v-if="!busy" type="text" class="confirm-close" aria-label="关闭" @click="close">
        <template #icon><IconClose /></template>
      </a-button>
    </template>
    <div class="confirm-content">
      <span aria-hidden="true" class="confirm-icon" :data-kind="icon"><component :is="icons[icon]" /></span>
      <div class="confirm-copy">
        <p :id="titleId" class="confirm-title">{{ title }}</p>
        <p v-for="(line, index) in lines" :key="index" class="confirm-description">{{ line }}</p>
      </div>
    </div>
    <template #footer>
      <a-button v-if="single" type="primary" @click="close">{{ okText || '我知道了' }}</a-button>
      <template v-else>
        <a-button class="app-btn-neutral-outline" :disabled="busy" @click="close">{{ cancelText }}</a-button>
        <a-button type="primary" :loading="busy" @click="!busy && emit('confirm')">{{ okText || '确定' }}</a-button>
      </template>
    </template>
  </a-modal>
</template>

<style scoped>
.confirm-content { display: flex; align-items: flex-start; gap: 20px; min-width: 0; }
.confirm-icon { display: grid; place-items: center; flex: 0 0 20px; height: 24px; color: var(--app-confirm-icon); font-size: 20px; }
.confirm-icon[data-kind='success'] { color: var(--app-color-success); }
.confirm-icon[data-kind='danger'] { color: var(--app-color-danger); }
.confirm-copy { min-width: 0; overflow-wrap: anywhere; }
.confirm-title { margin: 0; color: var(--color-text-1); font-size: 16px; font-weight: 600; line-height: 24px; }
.confirm-description { margin: 8px 0 0; color: var(--app-confirm-desc); font-size: 14px; line-height: 22px; }
.confirm-description + .confirm-description { margin-top: 4px; }
.confirm-close { position: absolute; top: 8px; right: 20px; color: var(--color-text-1); }
</style>

<style>
.app-confirm-dialog .arco-modal {
  display: inline-flex;
  flex-direction: column;
  height: 250px;
  max-height: calc(100dvh - 32px);
  max-width: calc(100vw - 32px);
  border-radius: 4px;
  box-shadow: var(--app-notice-shadow);
}
.app-confirm-dialog .arco-modal-header { flex: none; height: 48px; border-bottom: 0; }
.app-confirm-dialog .arco-modal-header .arco-modal-title { justify-content: flex-end; padding-right: 0; }
.app-confirm-dialog .arco-modal-body { flex: 1; min-height: 0; overflow-y: auto; display: grid; align-content: safe center; padding: 24px 20px; }
.app-confirm-dialog .arco-modal-footer {
  display: flex;
  flex: none;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 20px 20px;
  border-top: 0;
}
.app-confirm-dialog .arco-modal-footer .arco-btn { margin-inline: 0; }
@media (prefers-reduced-motion: reduce) {
  .app-confirm-dialog .arco-modal, .app-confirm-dialog .arco-modal-mask { animation: none; transition: none; }
}
</style>
