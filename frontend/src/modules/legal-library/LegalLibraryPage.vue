<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IconDown, IconLock, IconMoon, IconRight, IconSearch, IconSun, IconExport } from '@arco-design/web-vue/es/icon';
import { Message } from '@arco-design/web-vue';
import logo from '../../assets/logo.svg';
import { productHomeHref } from '../../app/productSite';
import avatar from '../../assets/user-avatar-placeholder.svg';
import banner from '../../assets/legal-library/overview-canvas.png';
import { setThemeMode, themeMode } from '../../design/theme';
import { useAuthStore } from '../auth/stores/auth';
import LegalLibraryFooter from './LegalLibraryFooter.vue';
import AppEmpty from '../../shared/components/AppEmpty.vue';
import RegulationSearch from './RegulationSearch.vue';
import RegulationDetail from './RegulationDetail.vue';
import { groups } from './categories';
import { categoryFlags } from './flags';

const NewsDetail = defineAsyncComponent(() => import('./NewsDetail.vue'));
const newsDetail = computed(() => route.name === 'legal-news-detail');
const ResourceLibrary = defineAsyncComponent(() => import('./ResourceLibrary.vue'));
const RegulationNews = defineAsyncComponent(() => import('./RegulationNews.vue'));
const QuestionCenter = defineAsyncComponent(() => import('./QuestionCenter.vue'));
const RegulationQuestionForm = defineAsyncComponent(() => import('./RegulationQuestionForm.vue'));
const QuestionDetail = defineAsyncComponent(() => import('./QuestionDetail.vue'));
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const detail = computed(() => route.name === 'legal-detail');
const newQuestion = computed(() => route.name === 'legal-question-new' || route.name === 'legal-question-edit');
const questionDetail = computed(() => route.name === 'legal-question-detail');
const section = computed(() => newsDetail.value ? 'news' : detail.value || newQuestion.value || questionDetail.value ? (route.query.from === 'qa' ? 'qa' : 'search') : String(route.params.section ?? ''));
const destinations = [
  { id: '', zh: '概览' }, { id: 'search', zh: '检索' },
  { id: 'qa', zh: 'Q&A' }, { id: 'news', zh: '法规资讯' },
  { id: 'resources', zh: '资料' }, { id: 'favorites', zh: '收藏' },
];
const target = (id: string) => ({ name: 'legal-library', params: { section: id } });
const title = '车合规标准法规库';
const selected = computed(() => destinations.find((entry) => entry.id === section.value));
const query = computed(() => typeof route.query.q === 'string' ? route.query.q : '');
const searchType = ref<'title' | 'number'>(route.query.type === 'number' ? 'number' : 'title');
const keyword = ref(query.value);
const searchMenuOpen = ref(false);
const headerElevated = ref(false);
function updateHeaderElevation() {
  headerElevated.value = window.scrollY > 0;
}
onMounted(() => {
  updateHeaderElevation();
  window.addEventListener('scroll', updateHeaderElevation, { passive: true });
});
onUnmounted(() => window.removeEventListener('scroll', updateHeaderElevation));

const invalid = ref(false);
const header = ref<HTMLElement>();
const nav = ref<HTMLElement>();
const images = import.meta.glob<string>('../../assets/legal-library/*', { eager: true, import: 'default', query: '?url' });
const missingImages = ref(new Set<string>());
function imageFor(item: { id: string; image?: string }) {
  if (missingImages.value.has(item.id)) return undefined;
  return item.image ? images['../../assets/legal-library/' + item.image] : categoryFlags[item.id];
}

watch(() => route.fullPath, () => {
  keyword.value = query.value;
  searchType.value = route.query.type === 'number' ? 'number' : 'title';
  invalid.value = false;
});
watch(section, async () => {
  await nextTick();
  nav.value?.querySelector('.router-link-exact-active')?.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' } as ScrollIntoViewOptions);
}, { flush: 'post' });

function search(event: SubmitEvent) {
  const q = keyword.value.trim();
  if (!q) {
    invalid.value = true;
    (event.currentTarget as HTMLFormElement).querySelector('input')?.focus();
    return;
  }
  const filters = route.name === 'legal-library' && section.value === 'search' ? route.query : {};
  void router.push({ ...target('search'), query: { ...filters, q, type: searchType.value, page: undefined } });
}
const accountOpen = ref(false);
const passwordOpen = ref(false);
const savingPassword = ref(false);
const password = reactive({ old: '', next: '', confirm: '' });
const errors = reactive({ old: '', next: '', confirm: '', submit: '' });

function openPasswordDialog() {
  accountOpen.value = false;
  Object.assign(password, { old: '', next: '', confirm: '' });
  Object.assign(errors, { old: '', next: '', confirm: '', submit: '' });
  passwordOpen.value = true;
}

async function savePassword() {
  if (savingPassword.value) return false;
  errors.old = password.old ? '' : '请输入旧密码';
  errors.next = !password.next ? '请输入新密码' : password.next === password.old ? '新密码必须与旧密码不同' : '';
  errors.confirm = !password.confirm ? '请再次输入新密码' : password.confirm !== password.next ? '两次输入的密码不一致' : '';
  errors.submit = '';
  if (errors.old || errors.next || errors.confirm) return false;

  savingPassword.value = true;
  try {
    if (!await auth.changePassword(password.old, password.next)) {
      errors.old = '旧密码不正确';
      return false;
    }
    Object.assign(password, { old: '', next: '', confirm: '' });
    Message.success('密码已修改');
    return true;
  } catch {
    errors.submit = '密码未能保存，请重试';
    return false;
  } finally {
    savingPassword.value = false;
  }
}

function logout() {
  auth.logout();
  void router.replace({ name: 'login' });
}
</script>

<template>
  <div class="library-page">
  <header ref="header" class="library-header" :class="{ elevated: headerElevated }">
    <a class="brand" :href="productHomeHref()" target="_blank" rel="noopener noreferrer" :aria-label="title">
      <img class="product-brand-image" :src="logo" alt="" />
    </a>
    <nav ref="nav" class="library-nav" :aria-label="'主导航'">
      <router-link v-for="entry in destinations" :key="entry.id" :to="target(entry.id)" :data-label="entry.zh" :class="{ 'detail-nav-active': (detail || newsDetail || newQuestion || questionDetail) && entry.id === section }"><span>{{ entry.zh }}</span></router-link>
    </nav>
    <div class="header-actions">
      <form class="search-form" role="search" @submit.prevent="search">
        <a-dropdown v-model:popup-visible="searchMenuOpen" trigger="click" position="bl">
          <button class="search-type" type="button" :aria-expanded="searchMenuOpen" aria-haspopup="menu">
            {{ searchType === 'title' ? '标题搜索' : '编号搜索' }}
            <icon-down class="search-chevron" :class="{ open: searchMenuOpen }" />
          </button>
          <template #content>
            <a-doption class="search-option" :class="{ 'search-option-active': searchType === 'title' }" @click="searchType = 'title'">标题搜索</a-doption>
            <a-doption class="search-option" :class="{ 'search-option-active': searchType === 'number' }" @click="searchType = 'number'">编号搜索</a-doption>
          </template>
        </a-dropdown>
        <a-input v-model="keyword" :error="invalid" :aria-invalid="invalid" :aria-describedby="invalid ? 'global-search-error' : undefined" aria-label="全局搜索" :placeholder="searchType === 'number' ? '输入法规编号' : '输入法规标题'" @input="invalid = false" />
        <a-button html-type="submit" type="text" aria-label="搜索"><icon-search /></a-button>
        <span v-if="invalid" id="global-search-error" class="validation" role="alert">请输入关键词</span>
      </form>
      <button class="utility-button theme-button" type="button" :aria-label="themeMode === 'dark' ? '切换到浅色主题' : '切换到深色主题'" @click="setThemeMode(themeMode === 'dark' ? 'light' : 'dark')">
        <icon-sun v-if="themeMode === 'dark'" /><icon-moon v-else />
      </button>
      <a-popover v-model:popup-visible="accountOpen" trigger="hover" position="br">
        <button class="utility-button" type="button" :aria-expanded="accountOpen" aria-label="账号菜单" @click="accountOpen = true" @keydown.esc="accountOpen = false">
          <img class="avatar" :src="auth.currentUser?.avatarUrl || avatar" alt="" />
        </button>
        <template #content>
          <div class="account-card" @keydown.esc="accountOpen = false">
            <div class="account-profile">
              <img :src="auth.currentUser?.avatarUrl || avatar" alt="" />
              <span>{{ auth.currentUser?.name || auth.currentUser?.username }}</span>
            </div>
            <button class="account-action" type="button" @click="openPasswordDialog">
              <icon-lock /><span>修改密码</span><icon-right />
            </button>
            <button class="account-action account-signout" type="button" @click="logout">
              <icon-export /><span>退出登录</span>
            </button>
          </div>
        </template>
      </a-popover>
    </div>
  </header>
  <div class="library-canvas" :style="detail || newsDetail || newQuestion || questionDetail ? undefined : { backgroundImage: 'url(' + banner + ')' }">
  <main class="library-content">
    <RegulationQuestionForm v-if="newQuestion" :navigation="header" />
    <QuestionDetail v-else-if="questionDetail" :navigation="header" />
    <RegulationDetail v-else-if="detail" :navigation="header" />
    <NewsDetail v-else-if="newsDetail" :navigation="header" />
    <ResourceLibrary :navigation="header" v-else-if="section === 'resources'" />
    <RegulationNews v-else-if="section === 'news'" />
    <QuestionCenter v-else-if="section === 'qa'" />
    <RegulationSearch v-else-if="section === 'search' || section === 'favorites'" :key="section" :favorites-only="section === 'favorites'" :navigation="header" />
    <template v-if="!section">
      <section v-for="group in groups" :key="group.zh" class="library-panel category-panel">
        <h2>{{ group.zh }}</h2>
        <div class="category-grid">
          <router-link v-for="item in group.items" :key="item.id" class="category-card" :to="{ ...target('search'), query: { category: item.id } }">
            <span v-if="imageFor(item)" class="category-image" aria-hidden="true">
              <img :src="imageFor(item)" loading="lazy" alt="" @error="missingImages.add(item.id)" />
            </span>
            <span class="category-info">
              <span>{{ item.zh }}</span>
              <span class="count">{{ item.count }} 条</span>
            </span>
          </router-link>
        </div>
      </section>
    </template>
    <section v-else-if="section !== 'resources' && section !== 'news' && section !== 'qa' && section !== 'search' && section !== 'favorites'" class="library-panel section-state">
      <h1 v-if="selected">{{ selected.zh }}</h1>
      <AppEmpty description="此栏目暂不可用" />
    </section>
  </main>
  </div>
  <LegalLibraryFooter />
  </div>
  <a-modal v-model:visible="passwordOpen" title="修改密码" modal-class="library-password-modal" width="min(760px, calc(100vw - 32px))" :mask-closable="false"
    :closable="!savingPassword" :esc-to-close="!savingPassword" :ok-loading="savingPassword"
    :cancel-button-props="{ disabled: savingPassword }" ok-text="确定" cancel-text="取消"
    @before-ok="savePassword" @close="Object.assign(password, { old: '', next: '', confirm: '' })">
    <a-form :model="password" layout="horizontal" label-align="right" :label-col-props="{ flex: '108px' }" :wrapper-col-props="{ flex: '1' }" aria-label="修改密码">
      <a-form-item field="old" label="旧密码：" required :validate-status="errors.old ? 'error' : undefined" :help="errors.old || undefined">
        <a-input-password class="library-password-input" v-model="password.old" aria-label="旧密码" placeholder="请输入旧密码" autocomplete="current-password" :disabled="savingPassword" @input="errors.old = ''" />
      </a-form-item>
      <a-form-item field="next" label="新密码：" required :validate-status="errors.next ? 'error' : undefined" :help="errors.next || undefined">
        <a-input-password class="library-password-input" v-model="password.next" aria-label="新密码" placeholder="请输入新密码" autocomplete="new-password" :disabled="savingPassword" @input="errors.next = ''" />
      </a-form-item>
      <a-form-item field="confirm" label="确认密码：" required :validate-status="errors.confirm ? 'error' : undefined" :help="errors.confirm || undefined">
        <a-input-password class="library-password-input" v-model="password.confirm" aria-label="确认密码" placeholder="请确认密码" autocomplete="new-password" :disabled="savingPassword" @input="errors.confirm = ''" />
      </a-form-item>
      <div v-if="errors.submit" role="alert" class="password-error">{{ errors.submit }}</div>
    </a-form>
  </a-modal>
</template>

<style scoped>
.library-page { display: flex; flex-direction: column; min-height: 100dvh; }
.library-header { position: sticky; top: 0; z-index: 20; min-height: 70px; display: flex; align-items: center; gap: 44px; padding: 0 24px; background: var(--app-surface); }
.library-header.elevated { box-shadow: var(--app-shadow-4); }
.brand { display: inline-flex; align-items: center; flex: none; }

.library-nav { display: flex; align-items: stretch; gap: 24px; min-width: 0; }
.library-nav a { position: relative; display: grid; align-items: center; min-height: 69px; white-space: nowrap; color: var(--color-text-2); text-decoration: none; }
.library-nav a > span, .library-nav a::before { grid-area: 1 / 1; }
.library-nav a::before { content: attr(data-label); visibility: hidden; font-weight: 600; }
.library-nav a:hover, .library-nav .router-link-exact-active, .library-nav .detail-nav-active { color: var(--app-accent); font-weight: 600; }
.library-nav .router-link-exact-active::after, .library-nav .detail-nav-active::after { position: absolute; bottom: 5px; left: 15%; width: 70%; height: 4px; border-radius: 999px; background: currentColor; content: ''; }
.header-actions { display: flex; align-items: center; gap: 10px; margin-left: auto; min-width: 0; }
.utility-button { display: grid; place-items: center; width: 44px; height: 44px; flex: none; border: 0; border-radius: 50%; background: transparent; color: var(--color-text-2); font-size: 18px; cursor: pointer; }
.utility-button:hover { background: var(--app-surface-soft); color: var(--app-accent); }
:global(body[arco-theme='dark'] .brand img), :global(body[arco-theme='dark'] .avatar) { filter: grayscale(1) brightness(0) invert(.88); }
.avatar { width: 28px; height: 28px; border-radius: 50%; object-fit: cover; }
.account-card { width: 230px; padding: 4px; }
.account-profile { display: flex; align-items: center; gap: 16px; min-height: 80px; padding: 10px; font-size: 16px; }
.account-profile img { width: 46px; height: 46px; border-radius: 50%; object-fit: cover; background: var(--app-surface-soft); }
.account-action { width: 100%; min-height: 44px; display: flex; align-items: center; gap: 10px; padding: 0 10px; border: 0; background: transparent; color: var(--color-text-1); font: inherit; cursor: pointer; text-align: left; }
.account-action span { flex: 1; }
.account-action:hover { background: var(--app-surface-soft); color: var(--app-accent); }
.account-signout { border-top: 1px solid var(--app-divider); }
:global(.library-password-modal .arco-modal-close-btn .arco-icon-hover) { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 6px; }
:global(.library-password-modal .arco-modal-close-btn .arco-icon-hover::before) { width: 26px; height: 26px; border-radius: 6px; }
:global(.library-password-modal .arco-modal-close-btn .arco-icon) { width: 16px; height: 16px; }
:global(.library-password-modal .arco-form-item-label-col) { padding-right: 12px; }
:global(.library-password-modal .arco-form-item-wrapper) { min-width: 0; }
:global(.library-password-modal .library-password-input) { width: 100%; max-width: 400px; }
/* 弹窗内容区域：字段+组件整体水平居中（2026-12-11 用户裁决）
   —— 内容列宽固定 508px（108px 标签 + 400px 输入框 + 12px 间距），在 760px 弹窗内左右留白均分。 */
:global(.library-password-modal .arco-modal-body) { display: flex; justify-content: center; }
:global(.library-password-modal .arco-form) { width: 508px; }
.password-error { color: rgb(var(--danger-6)); }
.search-form { position: relative; display: flex; align-items: center; width: 280px; height: 32px; min-width: 0; border: 1px solid var(--app-divider); border-radius: 999px; background: var(--app-surface); }
.search-form:focus-within { border-color: var(--app-accent); }
.search-type { display: inline-flex; align-items: center; justify-content: center; gap: 4px; flex: none; min-width: 84px; height: 100%; padding: 0 8px; border: 0; border-radius: 999px 0 0 999px; background: transparent; color: var(--color-text-2); font-size: 12px; cursor: pointer; }
.search-chevron { font-size: 10px; color: var(--color-text-3); }
.search-chevron.open { transform: rotate(180deg); }
:global(.arco-dropdown-option.search-option) { min-width: 112px; min-height: 34px; padding-inline: 14px; }
:global(.arco-dropdown-option.search-option-active) { color: var(--app-accent); }
.theme-button::before { content: ''; grid-area: 1 / 1; width: 32px; height: 32px; border: 1px solid var(--app-divider); border-radius: 50%; }
.theme-button > svg { grid-area: 1 / 1; }
.search-type:focus-visible { outline: 2px solid var(--app-accent); outline-offset: -2px; }
.search-form :deep(.arco-input-wrapper) { min-width: 0; height: 100%; padding-inline: 6px; border: 0; border-radius: 0; background: transparent; }
.search-form :deep(.arco-btn) { flex: none; width: 32px; height: 30px; padding: 0; border-radius: 999px; background: transparent; color: var(--color-text-2); }
.search-form :deep(.arco-btn:hover) { color: var(--app-accent); }
.validation { position: absolute; top: calc(100% + 6px); right: 0; padding: 6px 10px; border-radius: 8px; background: var(--app-surface); color: rgb(var(--danger-6)); box-shadow: 0 4px 16px rgb(26 36 52 / 10%); }
.library-canvas { flex: 1; padding: 24px 16px; background-color: #f9f9f9; background-repeat: no-repeat; background-position: top right; background-size: min(100%, 1700px) auto; }
:global(body[arco-theme='dark'] .library-canvas) { background-color: #17191e; background-blend-mode: multiply; }
.library-content { max-width: 1200px; margin-inline: auto; display: grid; gap: 16px; }
.library-panel { min-width: 0; padding: 20px; border-radius: 16px; background: var(--app-surface); box-shadow: 0 8px 28px rgb(26 36 52 / 6%); }
:global(body[arco-theme='dark'] .library-panel) { box-shadow: 0 8px 28px rgb(10 12 17 / 24%); }
h1 { margin: 0 0 12px; font-size: 22px; }
h2 { margin: 0 0 14px; font-size: 16px; font-weight: 600; line-height: 24px; }
.category-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; }
.category-card { display: flex; gap: 10px; align-items: center; min-height: 66px; padding: 10px; border: 1px solid var(--app-divider); border-radius: 10px; color: var(--color-text-1); text-decoration: none; background: var(--app-surface); }
.category-card:hover { border-color: var(--app-accent); color: var(--app-accent); background: var(--app-surface-soft); }
.category-image { width: 40px; height: 34px; display: grid; place-items: center; flex: none; }
.category-image img { width: 100%; height: 100%; object-fit: contain; }
.category-info { display: grid; gap: 4px; min-width: 0; overflow-wrap: anywhere; }
.count { color: var(--color-text-2); font-size: 12px; font-variant-numeric: tabular-nums; }
.section-state { min-height: 180px; }
@media (max-width: 1100px) {
  .library-header { gap: 24px; }
  .library-nav { gap: 16px; }
  .category-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
@media (max-width: 940px) {
  .library-header { display: grid; grid-template-columns: auto minmax(0, 1fr); row-gap: 0; padding: 0 16px; }
  .header-actions { margin-left: 0; justify-content: flex-end; min-height: 54px; }
  .search-form { width: min(100%, 280px); }
  .library-nav { grid-row: 2; grid-column: 1 / -1; overflow-x: auto; padding-inline: 3px; }
  .library-nav a { min-height: 44px; }
}
@media (max-width: 620px) {
  .library-header { column-gap: 8px; }

  .header-actions { gap: 1px; }
  .search-type { min-width: 70px; padding-inline: 4px; }
  .header-actions .utility-button { width: 34px; }
  .library-canvas { padding: 16px 12px; }
  .library-panel { padding: 14px; }
  .category-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
}
</style>
