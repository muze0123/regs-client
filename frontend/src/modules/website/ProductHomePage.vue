<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router';
import { Message } from '@arco-design/web-vue';
import { IconRight } from '@arco-design/web-vue/es/icon';
import { useAuthStore } from '../auth/stores/auth';
import LegalLibraryFooter from '../legal-library/LegalLibraryFooter.vue';
import ProductSiteHeader from './ProductSiteHeader.vue';
import { websiteNews } from './news';
import { overviewFlags, websiteOverview, type WebsiteOverviewItem } from './overview';
import topBackground from '../../assets/website/bannerBg.739151f7.png';
import bannerArtwork from '../../assets/website/banner.bab47aed.png';

const router = useRouter();
const auth = useAuthStore();
const news = websiteNews.slice(0, 4);
const overview = websiteOverview.slice(0, 8);

function goLogin() {
  void router.push({ name: 'login' });
}

function countryImage(item: WebsiteOverviewItem) {
  return item.image ?? (item.flag ? overviewFlags[item.flag] : undefined);
}

function openOverview(item: WebsiteOverviewItem) {
  const target = { path: '/client/legalLibrary', query: { countryId: item.countryId } };
  if (!auth.isAuthenticated) {
    Message.warning('用户未登录');
    void router.push({ name: 'login', query: { redirect: router.resolve(target).fullPath } });
    return;
  }
  void router.push(target);
}
</script>

<template>
  <div class="product-site">
    <div class="top-box" :style="{ backgroundImage: `url(${topBackground})` }">
      <img class="banner-artwork" :src="bannerArtwork" alt="" aria-hidden="true" />
      <ProductSiteHeader class="home-header" />
      <div class="site-container banner">
        <div class="banner-copy">
          <h1 class="banner-title">车合规标准法规库</h1>
          <p class="banner-desc">车合规标准法规库可进行法规检索、合订本查阅、新法规动态查询、原文初步翻译、比对等功能。</p>
          <button class="primary-button banner-button" type="button" @click="goLogin">立即体验</button>
        </div>
      </div>
    </div>

    <section class="site-container news-box" aria-labelledby="news-title">
      <div class="news-head">
        <h2 id="news-title" class="section-title">法规动态</h2>
        <RouterLink class="more-link" :to="{ name: 'website-news-list' }">
          <span>更多</span><icon-right class="more-arrow" :size="18" />
        </RouterLink>
      </div>
      <div class="news-grid">
        <div v-for="item in news" :key="item.id" class="news-item">
          <RouterLink class="news-title" :to="{ name: 'website-article', query: { id: item.id } }">
            {{ item.title }}
          </RouterLink>
          <span class="news-date">{{ item.wdate }}</span>
          <span class="news-tooltip" aria-hidden="true">{{ item.title }}</span>
        </div>
        <span class="news-divider" aria-hidden="true" />
      </div>
    </section>

    <section class="site-container overview-box" aria-labelledby="overview-title">
      <div class="overview-head">
        <h2 id="overview-title" class="overview-title">更新概览</h2>
      </div>
      <div class="overview-grid">
        <button
          v-for="item in overview"
          :key="item.name + item.count"
          class="overview-item"
          type="button"
          :aria-label="`查看${item.name}法规概览`"
          @click="openOverview(item)"
        >
          <img class="overview-flag" :src="countryImage(item)" :alt="item.name" />
          <span class="overview-meta">
            <span class="overview-name">{{ item.name }}</span>
            <span class="overview-count">+{{ item.count }}<small>条</small></span>
          </span>
        </button>
      </div>
    </section>

    <LegalLibraryFooter />
  </div>
</template>

<style scoped>
.product-site {
  --site-background: #f7f8fa;
  --site-primary: #005bf5;
  min-height: 100vh;
  background: var(--site-background);
  color: #333;
  font-family: 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif;
}
.site-container {
  width: min(1200px, calc(100% - 32px));
  margin-inline: auto;
}
.top-box {
  position: relative;
  overflow: hidden;
  background-color: #e9f1ff;
  background-size: cover;
  background-position: center top;
}
.top-box::after {
  position: absolute;
  inset: auto 0 0;
  height: 96px;
  background: linear-gradient(to bottom, transparent, var(--site-background));
  pointer-events: none;
  content: '';
}
.home-header {
  position: relative;
  z-index: 2;
  background: transparent;
}
.banner {
  position: relative;
  z-index: 1;
  height: 400px;
  padding-left: 48px;
}
.banner-copy {
  position: relative;
  z-index: 1;
}
.banner-title {
  margin: 0;
  padding-top: 80px;
  color: #333;
  font-size: 48px;
  font-weight: 700;
  line-height: 1.25;
}
.banner-desc {
  width: min(580px, 100%);
  margin: 9px 0 32px;
  color: #666;
  font-size: 16px;
  line-height: 1.5;
}
.primary-button {
  display: inline-block;
  padding: 0 38px;
  border: 0;
  border-radius: 20px;
  background: var(--site-primary);
  color: #fff;
  font-size: 16px;
  text-align: center;
  cursor: pointer;
}
.primary-button:hover {
  background: #0049cc;
}
.primary-button:focus-visible {
  outline: 2px solid var(--site-primary);
  outline-offset: 2px;
}
.banner-button {
  height: 40px;
  line-height: 40px;
}
.banner-artwork {
  position: absolute;
  top: 0;
  left: 50%;
  height: 100%;
  transform: translateX(-50%);
  pointer-events: none;
}
.news-box {
  position: relative;
  z-index: 2;
  margin-top: -58px;
  padding: 32px 48px;
  border: 1px solid #fff;
  border-radius: 12px;
  background: rgb(255 255 255 / 40%);
  box-shadow: 0 8px 20px 0 rgb(179 185 194 / 10%);
  backdrop-filter: blur(2px);
}
.news-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.section-title {
  color: #333;
  font-size: 20px;
  font-weight: 700;
}
.more-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #333;
  font-size: 16px;
  text-decoration: none;
  cursor: pointer;
}
.more-link:hover,
.more-link:hover .more-arrow {
  color: var(--site-primary);
}
.more-arrow {
  flex: none;
  margin-top: 2px;
}
.news-grid {
  position: relative;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 66px;
  margin-top: 20px;
}
.news-divider {
  position: absolute;
  top: 0;
  left: 50%;
  width: 1px;
  height: 100%;
  background: #d0d9e0;
}
.news-item {
  position: relative;
  min-width: 0;
  display: grid;
  grid-template-columns: 1fr 100px;
  gap: 20px;
  align-items: center;
  color: #333;
  font-size: 16px;
}
.news-title {
  overflow: hidden;
  color: #333;
  text-decoration: none;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.news-tooltip {
  position: absolute;
  z-index: 1;
  bottom: 100%;
  left: 0;
  width: max-content;
  max-width: 100%;
  box-sizing: border-box;
  padding: 8px 12px;
  border-radius: 4px;
  background: #333;
  color: #fff;
  font-size: 14px;
  line-height: 1.5;
  overflow-wrap: anywhere;
  visibility: hidden;
}
.news-item:hover .news-tooltip,
.news-item:focus-within .news-tooltip {
  visibility: visible;
}
.news-title:hover {
  color: var(--site-primary);
}
.news-date {
  color: #999;
  font-size: 14px;
  text-align: right;
}
.overview-box {
  position: relative;
  overflow: hidden;
  margin: 40px auto 60px;
  padding: 24px 48px 36px;
  border-radius: 12px;
  background: #fff url('../../assets/website/legalBg.a553168c.png') no-repeat center -12px / 105% auto;
  box-shadow: 0 8px 20px 0 rgb(179 185 194 / 10%);
}
.overview-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}
.overview-title {
  margin: 0 0 20px;
  color: #333;
  font-size: 20px;
  font-weight: 700;
}
.overview-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 28px;
}
.overview-item {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 16px;
  padding: 20px;
  border: 1px solid #eee;
  border-radius: 8px;
  background: #fff;
  text-align: left;
  cursor: pointer;
}
.overview-item:hover {
  opacity: .8;
}
.overview-item:focus-visible {
  outline: 2px solid var(--site-primary);
  outline-offset: 2px;
}
.overview-flag {
  flex: 0 0 84px;
  width: 84px;
  height: 63px;
  border: 1px solid #f7f7f7;
  border-radius: 8px;
  object-fit: cover;
}
.overview-meta {
  display: flex;
  min-width: 0;
  flex-direction: column;
}
.overview-name {
  overflow: hidden;
  color: #000;
  font-size: 16px;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.overview-count {
  display: flex;
  align-items: baseline;
  gap: 3px;
  margin-top: 8px;
  color: var(--site-primary);
  font-size: 24px;
  font-weight: 600;
  line-height: 28px;
}
.overview-count small {
  color: #999;
  font-size: 14px;
  font-weight: 400;
}
@media (max-width: 1000px) {
  .overview-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .banner-artwork {
    opacity: .5;
  }
}
@media (max-width: 720px) {
  .banner {
    height: 360px;
    padding-left: 24px;
  }
  .banner-title {
    padding-top: 56px;
    font-size: 34px;
  }
  .banner-artwork {
    display: none;
  }
  .news-box,
  .overview-box {
    padding: 24px 20px;
  }
  .news-grid {
    grid-template-columns: 1fr;
  }
  .news-divider {
    display: none;
  }
  .overview-grid {
    grid-template-columns: 1fr;
  }
  .overview-box {
    margin-bottom: 40px;
  }
}
</style>
