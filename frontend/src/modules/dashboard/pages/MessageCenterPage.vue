<script setup lang="ts">
import { t } from '../../../app/strings';
import AppEmpty from '../../../shared/components/AppEmpty.vue';
import { computed, ref, watch } from 'vue';
import { IconLeft, IconRight } from '@arco-design/web-vue/es/icon';
import { messageBulletinLabel, messageDetailLabel, messageTitleLabel, messageTypeLabel } from '../../messages/labels';
import { MESSAGE_TYPES, type PlatformMessage, useMessagesStore } from '../../messages/store';

const store = useMessagesStore();
const tab = ref<'notifications' | 'announcements'>('notifications');
const onlyUnread = ref(false);
const page = ref(1);
const pageSize = ref(10);
const jumpPage = ref(1);
const search = ref('');
const type = ref('all');
const dates = ref<string[]>([]);
const selected = ref<PlatformMessage | null>(null);
const detailOpen = ref(false);
const types = [...MESSAGE_TYPES];

function searchText(item: PlatformMessage) {
  if (!item.announcement) return `${messageTypeLabel(t, item.type)} ${messageTitleLabel(t, item.type)} ${messageDetailLabel(t, item.type)}`;
  const kind = item.kind === 'release' ? t('mc.release') : t('mc.notice');
  return `${item.platform ?? ''} ${item.version ?? ''} ${kind} ${item.kind === 'release' ? t('mc.releaseSection') : ''} ${item.contentKey ? messageBulletinLabel(t, item.contentKey) : ''}`;
}
function announcementContent(item: PlatformMessage) {
  return item.contentKey ? messageBulletinLabel(t, item.contentKey) : '';
}
const filtered = computed(() => store.records.filter((item) =>
  item.announcement === (tab.value === 'announcements')
  && (!onlyUnread.value || !item.read)
  && (type.value === 'all' || item.type === type.value)
  && (!dates.value?.length || (item.time.slice(0, 10) >= dates.value[0]! && item.time.slice(0, 10) <= dates.value[1]!))
  && searchText(item).toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase()),
));
const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)));
const pageNumbers = computed(() => {
  const windowSize = Math.min(totalPages.value, 5);
  const start = Math.min(Math.max(page.value - Math.floor(windowSize / 2), 1), totalPages.value - windowSize + 1);
  return Array.from({ length: windowSize }, (_, index) => start + index);
});
const visible = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));
const unreadFiltered = computed(() => filtered.value.filter((item) => !item.read));
function count(announcement: boolean) { return store.records.filter((item) => item.announcement === announcement && !item.read).length; }
function openDetail(id: string) {
  const item = store.records.find((record) => record.id === id);
  if (!item) return;
  item.read = true;
  selected.value = item;
  detailOpen.value = true;
}
function markAllRead() { unreadFiltered.value.forEach((item) => { item.read = true; }); }
function setPage(value: number) {
  page.value = Math.min(Math.max(value, 1), totalPages.value);
  jumpPage.value = page.value;
}
function goToJumpPage() { setPage(Number(jumpPage.value)); }
function handlePageSizeChange(value: unknown) {
  const nextSize = Number(value);
  if (!Number.isFinite(nextSize) || nextSize <= 0) return;
  pageSize.value = nextSize;
  setPage(1);
}
function formatTime(value: string) { return `${value.slice(0, 10).replace(/-/g, '/')}${value.slice(10)}`; }
watch(tab, () => { onlyUnread.value = false; search.value = ''; type.value = 'all'; dates.value = []; setPage(1); });
watch([onlyUnread, search, type, dates], () => { setPage(1); });
watch(() => filtered.value.length, () => { setPage(Math.min(page.value, totalPages.value)); });
</script>

<template>
  <main class="message-center" :aria-label="t('mc.title')">
    <div class="message-content">
      <a-tabs v-model:active-key="tab" class="message-tabs">
        <a-tab-pane key="notifications">
          <template #title>{{ t('mc.notifications') }} <a-badge v-if="count(false)" :count="count(false)" /></template>
        </a-tab-pane>
        <a-tab-pane key="announcements">
          <template #title>{{ t('mc.announcements') }} <a-badge v-if="count(true)" :count="count(true)" /></template>
        </a-tab-pane>
      </a-tabs>
      <div v-if="tab === 'notifications'" class="list-toolbar">
        <div class="filters">
          <a-input-search v-model="search" allow-clear :placeholder="t('mc.search')" :aria-label="t('mc.search')" />
          <a-select v-model="type" :aria-label="t('mc.type')">
            <a-option value="all">{{ t('mc.all') }}</a-option>
            <a-option v-for="code in types" :key="code" :value="code">{{ messageTypeLabel(t, code) }}</a-option>
          </a-select>
          <a-range-picker v-model="dates" :aria-label="t('mc.dateRange')" />
        </div>
        <div class="message-actions">
          <a-checkbox v-model="onlyUnread">{{ t('mc.onlyUnread') }}</a-checkbox>
          <a-button :disabled="!unreadFiltered.length" @click="markAllRead">{{ t('mc.markAll', { count: unreadFiltered.length }) }}</a-button>
        </div>
      </div>
      <div class="message-list">
        <button v-for="item in visible" :key="item.id" type="button" class="message-row" :class="{ 'is-read': item.read }" aria-haspopup="dialog" @click="openDetail(item.id)">
          <span class="read-dot" :class="{ hidden: item.read }" aria-hidden="true" />
          <span class="message-body">
            <template v-if="item.announcement">
              <span class="announcement-head">{{ item.platform }}<span class="ann-sep">·</span><em v-if="item.kind === 'release'" class="ann-version">{{ item.version }}</em><span v-else>{{ t('mc.notice') }}</span></span>
              <span v-if="item.kind === 'release'" class="release-section">{{ t('mc.releaseSection') }}</span>
            </template>
            <span v-else>{{ messageTitleLabel(t, item.type) }}</span>
            <span class="message-description">{{ item.announcement ? announcementContent(item) : messageDetailLabel(t, item.type) }}</span>
          </span>
          <time>{{ formatTime(item.time) }}</time>
        </button>
        <AppEmpty v-if="!visible.length" :description="t('mc.empty')" />
      </div>
      <nav class="message-pagination app-pagination" :aria-label="t('mc.pagination.navigation')">
        <span class="pagination-total">{{ t('mc.pagination.total', { count: filtered.length }) }}</span>
        <div class="pagination-pages">
          <a-select class="app-page-size" :model-value="pageSize" :aria-label="t('mc.pagination.pageSize')" @update:model-value="handlePageSizeChange">
            <a-option v-for="size in [10, 20, 50, 100, 200]" :key="size" :value="size">{{ t('mc.pagination.perPage', { count: size }) }}</a-option>
          </a-select>
          <button class="pagination-arrow" type="button" :disabled="page === 1" :aria-label="t('mc.pagination.previous')" @click="setPage(page - 1)"><IconLeft /></button>
          <button v-for="number in pageNumbers" :key="number" class="pagination-number" :class="{ active: page === number }" type="button" :aria-current="page === number ? 'page' : undefined" @click="setPage(number)">{{ number }}</button>
          <button class="pagination-arrow" type="button" :disabled="page === totalPages" :aria-label="t('mc.pagination.next')" @click="setPage(page + 1)"><IconRight /></button>
        </div>
        <span class="pagination-jump-label">{{ t('mc.pagination.jumpTo') }}</span>
        <a-input-number v-model="jumpPage" class="app-page-jump" :min="1" :max="totalPages" hide-button @press-enter="goToJumpPage" />
        <span class="pagination-total-pages">{{ t('mc.pagination.totalPages', { count: totalPages }) }}</span>
      </nav>
    </div>
    <a-modal v-model:visible="detailOpen" :title="t('mc.detail')" :width="640" :footer="false">
      <article v-if="selected" class="message-detail">
        <p class="detail-title"><template v-if="selected.announcement">{{ selected.platform }} · {{ selected.kind === 'release' ? selected.version : t('mc.notice') }}</template><template v-else>{{ messageTitleLabel(t, selected.type) }}</template></p>
        <time>{{ formatTime(selected.time) }}</time>
        <p v-if="selected.announcement && selected.kind === 'release'" class="release-section">{{ t('mc.releaseSection') }}</p>
        <p class="detail-content">{{ selected.announcement ? announcementContent(selected) : messageDetailLabel(t, selected.type) }}</p>
      </article>
      <div class="detail-footer"><a-button @click="detailOpen = false">{{ t('mc.close') }}</a-button></div>
    </a-modal>
  </main>
</template>

<style scoped>
.message-center { min-height: calc(100dvh - 88px); padding: 16px; background: var(--app-surface); }
.message-content { display: flex; flex-direction: column; gap: 12px; width: 100%; max-width: none; margin: 0px; }
.message-tabs { width: 100%; flex: none; }
.message-tabs :deep(.arco-tabs-content) { padding-top: 0; }
.list-toolbar, .filters, .message-actions { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.list-toolbar { color: var(--color-text-2); }
.filters { flex: 1; justify-content: flex-start; }
.filters :deep(.arco-input-wrapper) { width: 220px; }
.filters :deep(.arco-select-view) { width: 160px; }
.filters :deep(.arco-picker-range) { width: 280px; }
.message-row { width: 100%; display: flex; align-items: baseline; gap: 12px; padding: 20px 12px; border: 0; border-bottom: 1px solid var(--app-divider); background: transparent; color: var(--color-text-1); text-align: left; font: inherit; font-weight: 400; cursor: pointer; }
.message-row:hover { background: var(--color-fill-1); }
.message-row:focus-visible { outline: 2px solid var(--app-accent); outline-offset: -2px; }
.read-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--app-accent); flex: none; }
.hidden { visibility: hidden; }
.message-body { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.message-description { display: block; margin-top: 8px; color: var(--color-text-2); line-height: 1.7; white-space: pre-line; }
.announcement-head { display: block; }
.ann-sep { margin: 0 8px; color: var(--color-text-3); }
.ann-version { color: var(--app-accent); font-style: normal; }
.release-section { display: block; margin-top: 8px; color: var(--color-text-3); font-size: 12px; }
.message-row time, .message-detail time { flex: none; color: var(--color-text-3); font-family: monospace; font-size: 12px; }
.message-detail { padding: 8px 0; }
.message-pagination { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; margin: 0px; color: var(--color-text-2); }
.pagination-total { margin-right: 8px; color: var(--color-text-3); font-size: 14px; line-height: 22px; }
.pagination-pages { display: flex; align-items: center; gap: 8px; margin-right: 8px; }
.pagination-jump-label, .pagination-total-pages { color: var(--color-text-3); font-size: 14px; line-height: 22px; }
.detail-title { margin: 0 0 16px; font-size: 18px; }
.detail-content { margin: 24px 0; color: var(--color-text-2); line-height: 1.8; white-space: pre-line; }
.detail-footer { display: flex; justify-content: flex-end; padding-top: 16px; border-top: 1px solid var(--app-divider); }
.is-read { color: var(--color-text-3); }
@media (max-width: 760px) { .list-toolbar { align-items: flex-start; } .filters > * { max-width: 100%; } .message-row { flex-wrap: wrap; } .message-row time { margin-left: 20px; } }
</style>
