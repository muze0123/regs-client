<script setup lang="ts">
import { t } from '../app/strings';
import { nextTick, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
  IconCheck, IconList,
  IconMoon, IconNotification, IconSun,
} from '@arco-design/web-vue/es/icon';
import { navigationItems } from '../app/navigation';
import { useTaskCenterStore } from '../modules/task-center/stores/taskCenter';
import { useMessagesStore } from '../modules/messages/store';
import TaskCenterDrawer from '../modules/task-center/components/TaskCenterDrawer.vue';
import { setThemeMode, themeMode } from '../design/theme';
import GlobalAssistant from './GlobalAssistant.vue';
import logoPlaceholder from '../assets/product-logo-placeholder.svg';
import { productHomeHref } from '../app/productSite';

const route = useRoute();
const taskCenterStore = useTaskCenterStore();
const messagesStore = useMessagesStore();
const themeOpen = ref(false);
const taskTooltipVisible = ref(false);
const navRef = ref<HTMLElement | null>(null);

function selectTheme(value: unknown) {
  if (value === 'light' || value === 'dark') setThemeMode(value);
  themeOpen.value = false;
}



function revealActiveNavigation() {
  nextTick(() => {
    const nav = navRef.value;
    const active = nav?.querySelector<HTMLElement>('a.active');
    if (!nav || !active) return;
    nav.scrollLeft = active.offsetLeft - nav.offsetLeft - (nav.clientWidth - active.clientWidth) / 2;
  });
}

/** 嵌套路由由父级记录保持一级导航高亮 */
function isNavigationActive(name: string) {
  return route.matched.some((record) => record.name === name);
}

onMounted(revealActiveNavigation);
watch(() => route.name, revealActiveNavigation);
</script>

<template>
  <a-layout class="default-layout">
    <a-layout-header class="default-layout-header">
      <div class="shell-leading">
        <a class="default-brand" :href="productHomeHref()" target="_blank" rel="noopener noreferrer" :aria-label="t('shell.appName')">
          <span class="default-brand-mark" aria-hidden="true"><img :src="logoPlaceholder" alt="" /></span>
          <strong>{{ t('shell.appName') }}</strong>
        </a>
      </div>

      <nav ref="navRef" class="default-module-nav" :aria-label="t('shell.navigation')">
        <router-link v-for="item in navigationItems" :key="item.name" :to="item.path" :class="{ active: isNavigationActive(item.name) }">
          <component :is="item.icon" :size="18" />
          <span>{{ t(item.labelKey) }}</span>
        </router-link>
      </nav>

      <div class="shell-actions">
        <a-dropdown v-model:popup-visible="themeOpen" trigger="hover" position="br" @select="selectTheme">
          <button class="shell-icon-button" type="button" :aria-label="t('shell.theme')" @click="themeOpen = true">
            <IconMoon v-if="themeMode === 'dark'" :size="19" /><IconSun v-else :size="19" />
          </button>
          <template #content>
            <a-doption value="light" :class="{ 'shell-option-selected': themeMode === 'light' }">
              {{ t('shell.light') }}<IconCheck v-if="themeMode === 'light'" class="shell-option-check" />
            </a-doption>
            <a-doption value="dark" :class="{ 'shell-option-selected': themeMode === 'dark' }">
              {{ t('shell.dark') }}<IconCheck v-if="themeMode === 'dark'" class="shell-option-check" />
            </a-doption>
          </template>
        </a-dropdown>


        <a-tooltip v-model:popup-visible="taskTooltipVisible" :content="t('taskCenter.title')" position="bottom" content-class="app-tooltip-light" arrow-class="app-tooltip-light-arrow">
          <button
            class="shell-icon-button shell-task-trigger"
            type="button"
            :aria-label="t('taskCenter.title')"
            @focus="taskTooltipVisible = true"
            @blur="taskTooltipVisible = false"
            @click="taskTooltipVisible = false; taskCenterStore.open()"
          >
            <IconList :size="19" />
            <span
              v-if="taskCenterStore.processingCount > 0"
              class="shell-task-badge"
              aria-hidden="true"
            >{{ taskCenterStore.processingCount > 99 ? '99+' : taskCenterStore.processingCount }}</span>
          </button>
        </a-tooltip>

        <a-tooltip :content="t('shell.messageCenter')" position="bottom" content-class="app-tooltip-light" arrow-class="app-tooltip-light-arrow">
          <router-link class="shell-icon-button shell-notice-trigger" to="/messages" :aria-label="t('shell.messageCenter')">
            <IconNotification :size="19" /><span v-if="messagesStore.unread" class="shell-unread-dot" aria-hidden="true" />
          </router-link>
        </a-tooltip>
      </div>
    </a-layout-header>
    <a-layout-content class="default-layout-content"><slot /></a-layout-content>
    <GlobalAssistant />
    <TaskCenterDrawer />
  </a-layout>
</template>
