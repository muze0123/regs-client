<script setup lang="ts">
import { RouterLink } from 'vue-router';
import { productHomeHref } from '../../app/productSite';
import { useAuthStore } from '../auth/stores/auth';
import logo from '../../assets/logo.svg';

const auth = useAuthStore();

withDefaults(defineProps<{ whiteBg?: boolean }>(), { whiteBg: false });
</script>

<template>
  <header class="site-header" :class="{ 'is-white': whiteBg }">
    <a
      class="site-logo"
      :href="productHomeHref()"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="在新标签页打开车合规标准法规库产品官网"
    >
      <img class="product-brand-image" :src="logo" alt="车合规标准法规库" />
    </a>
    <div class="site-header-actions">
      <RouterLink class="site-login-link" :to="{ name: auth.isAuthenticated ? 'legal-library' : 'login' }">
        {{ auth.isAuthenticated ? '进入工作台' : '注册/登录' }}
      </RouterLink>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  display: flex;
  height: 64px;
  align-items: center;
  justify-content: space-between;
  padding: 0 36px;
  overflow: hidden;
}
.site-header.is-white {
  position: relative;
  z-index: 2;
  background: #fff;
}
.site-logo {
  display: inline-flex;
  align-items: center;
}

.site-header-actions {
  display: flex;
  height: 36px;
  align-items: center;
}
.site-login-link {
  display: inline-flex;
  min-width: 90px;
  height: 32px;
  align-items: center;
  justify-content: center;
  padding: 0 16px;
  border: 0;
  border-radius: 4px;
  background: #005bf5;
  color: #fff;
  font-size: 14px;
  line-height: 32px;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
}
.site-login-link:hover {
  background: #0049cc;
  color: #fff;
}
.site-login-link:focus-visible {
  outline: 2px solid #005bf5;
  outline-offset: 2px;
}
.site-login-link:focus-visible,
.site-logo:focus-visible {
  outline: 2px solid #005bf5;
  outline-offset: 3px;
}
@media (max-width: 720px) {
  .site-header {
    padding: 0 16px;
  }

}
</style>
