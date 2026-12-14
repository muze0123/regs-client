<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
const props = defineProps<{ navigation?: HTMLElement }>();
const toolbarSlot = ref<HTMLElement>();
const toolbar = ref<HTMLElement>();
const floatingToolbar = shallowRef<{ top: number; left: number; width: number; height: number; contentWidth: number }>();
let toolbarFrame = 0;

function measureToolbar() {
  if (toolbarFrame) return;
  toolbarFrame = requestAnimationFrame(() => {
    toolbarFrame = 0;
    const nav = props.navigation?.getBoundingClientRect();
    const slot = toolbarSlot.value?.getBoundingClientRect();
    const formBounds = toolbarSlot.value?.parentElement?.getBoundingClientRect();
    const height = toolbar.value?.offsetHeight;
    if (!nav || !slot || !formBounds || !height || slot.top > nav.bottom || formBounds.bottom <= nav.bottom) {
      floatingToolbar.value = undefined;
      return;
    }
    floatingToolbar.value = {
      top: Math.min(nav.bottom, formBounds.bottom - height),
      left: nav.left,
      width: nav.width,
      height,
      contentWidth: slot.width,
    };
  });
}

watch([toolbarSlot, toolbar, () => props.navigation], (elements, _, cleanup) => {
  const observer = new ResizeObserver(measureToolbar);
  for (const element of elements) if (element) observer.observe(element);
  if (toolbarSlot.value?.parentElement) observer.observe(toolbarSlot.value.parentElement);
  measureToolbar();
  cleanup(() => observer.disconnect());
}, { flush: 'post' });
onMounted(() => {
  window.addEventListener('scroll', measureToolbar, { passive: true });
  window.addEventListener('resize', measureToolbar, { passive: true });
});
onBeforeUnmount(() => {
  window.removeEventListener('scroll', measureToolbar);
  window.removeEventListener('resize', measureToolbar);
  cancelAnimationFrame(toolbarFrame);
});

</script>
<template>
    <div ref="toolbarSlot" :style="floatingToolbar && { height: floatingToolbar.height + 'px' }">
      <header ref="toolbar" class="question-toolbar" :class="{ 'is-floating': floatingToolbar }"
        :style="floatingToolbar && {
          top: floatingToolbar.top + 'px',
          left: floatingToolbar.left + 'px',
          width: floatingToolbar.width + 'px',
          '--toolbar-content-width': floatingToolbar.contentWidth + 'px',
        }">
        <div class="question-toolbar-inner">
          <slot />
        </div>
      </header>
    </div>
</template>
<style scoped>
.question-toolbar-inner { display:flex; align-items:center; gap:8px; }
.question-toolbar { border-radius: 16px; background: var(--app-surface); }
.question-toolbar-inner { justify-content: space-between; flex-wrap: wrap; padding: 16px; }
.question-toolbar.is-floating { position: fixed; z-index: 19; border-radius: 0; box-shadow: var(--app-shadow-4); }
.question-toolbar.is-floating .question-toolbar-inner { box-sizing: border-box; width: var(--toolbar-content-width); margin-inline: auto; }
@media (max-width:767px) { .question-toolbar-inner { padding:8px 12px; } }
</style>
