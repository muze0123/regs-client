<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IconRight } from '@arco-design/web-vue/es/icon';
import LegalLibraryFooter from '../legal-library/LegalLibraryFooter.vue';
import ProductSiteHeader from './ProductSiteHeader.vue';
import { findNews } from './news';

const route = useRoute();
const router = useRouter();
const article = computed(() => findNews(typeof route.query.id === 'string' ? route.query.id : ''));
</script>

<template>
  <div class="product-site">
    <ProductSiteHeader white-bg />
    <main class="site-container page-body">
      <button class="back-link" type="button" @click="router.push({ name: 'website-news-list' })">
        <icon-right :size="18" aria-hidden="true" />返回
      </button>
      <article class="article-card">
        <template v-if="article">
          <h1 class="article-title">{{ article.title }}</h1>
          <p class="article-time">
            发布时间：<time v-if="article.wdate" :datetime="article.wdate">{{ article.wdate }}</time><span v-else>暂无</span>
          </p>
          <!-- 官网文章正文由本地内容快照提供，图片地址已在数据层本地化。 -->
          <div class="article-content" v-html="article.content" />
        </template>
        <p v-else class="article-missing">未找到该法规动态</p>
      </article>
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
.page-body {
  padding-top: 8px;
}
.back-link {
  display: inline-flex;
  height: 56px;
  align-items: center;
  gap: 5px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #333;
  font-size: 16px;
  cursor: pointer;
}
.back-link:hover {
  color: #005bf5;
}
.back-link :deep(.more-arrow),
.back-link svg {
  flex: none;
  transform: rotate(180deg);
}
.article-card {
  min-height: calc(100vh - 299px);
  margin-bottom: 60px;
  padding: 40px;
  border-radius: 12px;
  background: #fff;
}
.article-title {
  color: #333;
  font-size: 32px;
  font-weight: 600;
  line-height: 38px;
  overflow-wrap: anywhere;
}
.article-time {
  padding-top: 10px;
  color: #999;
  font-size: 16px;
}
.article-content {
  padding-top: 30px;
  overflow-wrap: break-word;
}
.article-content :deep(img) {
  max-width: 100% !important;
  height: auto;
}
.article-missing {
  color: #999;
  font-size: 16px;
}
@media (max-width: 720px) {
  .article-title {
    font-size: 24px;
    line-height: 32px;
  }
  .article-card {
    padding: 24px 16px;
  }
}
</style>
