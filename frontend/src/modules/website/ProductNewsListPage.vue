<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import LegalLibraryFooter from '../legal-library/LegalLibraryFooter.vue';
import ProductSiteHeader from './ProductSiteHeader.vue';
import AppEmpty from '../../shared/components/AppEmpty.vue';
import AppPagination from '../../shared/components/AppPagination.vue';
import { websiteNews } from './news';
import bannerBackground from '../../assets/website/legalBannerBg.7107280d.png';
import bannerArtwork from '../../assets/website/legalBanner.5b4f52fa.png';

const router = useRouter();
const page = ref(1);
const pageSize = ref(10);
const total = computed(() => websiteNews.length);
const visibleNews = computed(() => websiteNews.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));

function openArticle(id: string) {
  void router.push({ name: 'website-article', query: { id } });
}
</script>

<template>
  <div class="product-site">
    <div class="list-banner" :style="{ backgroundImage: `url(${bannerBackground})` }">
      <ProductSiteHeader white-bg />
      <div class="site-container banner-inner">
        <h1 class="banner-title">法规动态</h1>
        <img class="banner-artwork" :src="bannerArtwork" alt="" aria-hidden="true" />
      </div>
    </div>

    <main class="site-container news-panel">
      <template v-if="visibleNews.length">
        <div
          v-for="item in visibleNews"
          :key="item.id"
          class="news-row"
          role="link"
          tabindex="0"
          @click="openArticle(item.id)"
          @keydown.enter="openArticle(item.id)"
        >
          <span class="news-row-title" :title="item.title">{{ item.title }}</span>
          <span class="news-row-time">{{ item.wdate }}</span>
        </div>
        <AppPagination
          class="news-pagination"
          :current="page"
          :page-size="pageSize"
          :page-size-options="[10, 20, 30]"
          :total="total"
          @change="(value) => { page = value; }"
          @page-size-change="(value) => { pageSize = value; page = 1; }"
        />
      </template>
      <AppEmpty v-else description="暂无相关法规" />
    </main>

    <LegalLibraryFooter />
  </div>
</template>

<style scoped>
.product-site {
  min-height: 100vh;
  background: #f7f8fa;
  color: #333;
  font-family: 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif;
}
.site-container {
  width: min(1200px, calc(100% - 32px));
  margin-inline: auto;
}
.list-banner {
  height: 264px;
  background-color: #e9f1ff;
  background-repeat: no-repeat;
  background-position: 100% 0;
  background-size: cover;
}
.banner-inner {
  position: relative;
  height: 200px;
}
.banner-title {
  padding-top: 40px;
  color: #333;
  font-size: 20px;
  font-weight: 600;
}
.banner-artwork {
  position: absolute;
  top: 15px;
  right: 20px;
  height: 70%;
  object-fit: contain;
  pointer-events: none;
}
.news-panel {
  position: relative;
  min-height: calc(100vh - 420px);
  margin-top: -78px;
  margin-bottom: 60px;
  padding: 32px 36px 24px;
  border-radius: 12px;
  background: #fff;
}
.news-row {
  display: flex;
  min-height: 88px;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 26px 0;
  border-bottom: 1px solid #eee;
  cursor: pointer;
}
.news-row:focus-visible {
  outline: 2px solid #005bf5;
  outline-offset: -2px;
}
.news-row-title {
  overflow: hidden;
  color: #333;
  font-size: 16px;
  line-height: 24px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.news-row:hover .news-row-title {
  color: #005bf5;
}
.news-row-time {
  flex: 0 0 auto;
  color: #999;
  font-size: 14px;
}
.news-pagination {
  padding-block: 16px;
}
@media (max-width: 720px) {
  .list-banner {
    height: 244px;
  }
  .banner-artwork {
    opacity: .4;
  }
  .news-panel {
    padding: 16px 16px 12px;
  }
  .news-row {
    min-height: 76px;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    padding: 20px 0;
  }
  .news-row-title {
    white-space: normal;
  }
}
</style>
