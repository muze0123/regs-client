<script setup lang="ts">
import logo from '../../assets/logo.svg';
import registrationBadge from '../../assets/国徽.png';

const company = '麦唐（上海）车辆技术有限公司';
const email = 'admin@metritag.com';
</script>

<template>
  <footer class="library-footer">
    <div class="footer-content">
      <router-link class="footer-brand" :to="{ name: 'legal-library' }" aria-label="车合规标准法规库概览">
        <img :src="logo" alt="" />
      </router-link>
      <dl class="footer-details">
        <div>
          <dt>公司名称</dt>
          <dd>{{ company }}</dd>
        </div>
        <div>
          <dt>联系邮箱</dt>
          <dd><a :href="'mailto:' + email">{{ email }}</a></dd>
        </div>
        <div>
          <dt>联系地址</dt>
          <dd>杭州市滨江区西兴街道联慧街188号9层</dd>
        </div>
      </dl>
      <div class="footer-registration">
        <a class="registration-link" href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">
          <img :src="registrationBadge" alt="" width="14" height="14" />
          <span>沪ICP备20210042883号-1</span>
        </a>
        <span>{{ company }} 版权所有</span>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.library-footer {
  --footer-surface: #f2f2f4;
  --footer-divider: #dedee3;
  background: var(--footer-surface);
  color: var(--color-text-2);
}
:global(body[arco-theme='dark'] .library-footer) {
  --footer-surface: #202227;
  --footer-divider: var(--app-divider);
}
.footer-content { max-width: 1232px; margin-inline: auto; padding: 32px 16px 0; }
.footer-brand { display: inline-flex; }
.footer-brand img { display: block; width: 168px; height: 36px; object-fit: contain; object-position: left; }
:global(body[arco-theme='dark'] .footer-brand img) { filter: grayscale(1) brightness(0) invert(.88); }
.footer-details {
  display: grid;
  grid-template-columns: 1fr 1fr 1.35fr;
  gap: 16px 32px;
  margin: 24px 0 28px;
}
.footer-details dt { margin-bottom: 8px; color: var(--color-text-1); font-size: 14px; font-weight: 600; }
.footer-details dd { margin: 0; font-size: 13px; line-height: 1.6; overflow-wrap: anywhere; }
.footer-registration {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  text-align: center;
  gap: 6px 16px;
  padding: 14px 0 18px;
  border-top: 1px solid var(--footer-divider);
  font-size: 12px;
  line-height: 1.6;
}
.registration-link { display: inline-flex; align-items: center; gap: 5px; }
.registration-link img { display: block; flex: none; object-fit: contain; }
a { color: inherit; text-decoration: none; }
a:hover { color: var(--app-accent); text-decoration: underline; }
@media (max-width: 640px) {
  .footer-content { padding-top: 24px; }
  .footer-details { grid-template-columns: 1fr; }
}
</style>
