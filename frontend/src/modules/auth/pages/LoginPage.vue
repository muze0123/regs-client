<script setup lang="ts">
import { t } from '../../../app/strings';
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Message } from '@arco-design/web-vue';
import { IconEmail, IconLock, IconUser } from '@arco-design/web-vue/es/icon';
import { useAuthStore } from '../stores/auth';
import brandLogo from '../../../assets/logo.svg';
import { productHomeHref } from '../../../app/productSite';
import loginTexture from '../../../assets/login-texture.png';
import loginScene from '../../../assets/登录页背景图.png';
import featureIcon1 from '../../../assets/login-feature-1.svg';
import featureIcon2 from '../../../assets/login-feature-2.svg';
import featureIcon3 from '../../../assets/login-feature-3.svg';
import featureIcon4 from '../../../assets/login-feature-4.svg';

// 图形验证码逻辑保留备用，当前登录页不展示验证码。
// const CAPTCHA_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';
// const captchaInput = ref('');
// const captchaCode = ref('');
// function generateCaptcha() {
//   captchaCode.value = Array.from({ length: 4 }, () => CAPTCHA_CHARS[Math.floor(Math.random() * CAPTCHA_CHARS.length)]).join('');
//   captchaInput.value = '';
// }
// generateCaptcha();

const features = [
  { key: 'focus', icon: featureIcon1, label: t('login.featureFocus') },
  { key: 'library', icon: featureIcon2, label: t('login.featureLibrary') },
  { key: 'global', icon: featureIcon3, label: t('login.featureGlobal') },
  { key: 'experts', icon: featureIcon4, label: t('login.featureExperts') },
];

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const loading = ref(false);
const recoveryLoading = ref(false);
const registerLoading = ref(false);
const view = ref<'login' | 'forgot' | 'register'>('login');
const issuedResetCode = ref('');
const form = reactive({ username: authStore.rememberedUsername, password: '', tenantCode: '', remember: Boolean(authStore.rememberedUsername) });
const recovery = reactive({ email: '', code: '', password: '', confirmPassword: '' });
const registration = reactive({ username: '', company: '', email: '', phone: '', position: '' });

function resetRegistration() {
  registration.username = '';
  registration.company = '';
  registration.email = '';
  registration.phone = '';
  registration.position = '';
}

async function requestResetCode() {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recovery.email.trim())) {
    Message.error(t('loginExtra.emailError'));
    return;
  }
  try {
    issuedResetCode.value = await authStore.sendResetCode(recovery.email);
    recovery.code = '';
    Message.info(t('loginExtra.resetCodeIssued'));
  } catch {
    issuedResetCode.value = '';
    Message.error(t('forgot.emailNotBound'));
  }
}

async function handlePasswordReset() {
  if (recoveryLoading.value) return;
  if (recovery.password.length < 8) {
    Message.error(t('loginExtra.passwordLength'));
    return;
  }
  if (recovery.password !== recovery.confirmPassword) {
    Message.error(t('loginExtra.passwordMismatch'));
    return;
  }
  recoveryLoading.value = true;
  try {
    await authStore.resetPassword(recovery.email, recovery.code.trim(), recovery.password);
    Message.success(t('forgot.success'));
    form.password = '';
    recovery.password = '';
    recovery.confirmPassword = '';
    recovery.code = '';
    issuedResetCode.value = '';
    view.value = 'login';
  } catch {
    Message.error(t('loginExtra.codeError'));
  } finally {
    recoveryLoading.value = false;
  }
}

async function handleSubmit() {
  if (loading.value) return;
  // if (captchaInput.value.trim().toLowerCase() !== captchaCode.value.toLowerCase()) {
  //   Message.error(t('loginExtra.captchaError'));
  //   generateCaptcha();
  //   return;
  // }
  loading.value = true;
  try {
    await authStore.login(form.username, form.password, form.remember);
    Message.success(t('login.success'));
    const requested = typeof route.query.redirect === 'string' ? route.query.redirect : '/client/legalLibrary';
    const safeTarget = requested.startsWith('/') && !requested.startsWith('//')
      && router.resolve(requested).matched.some((record) => record.meta.requiresAuth)
      ? requested : '/client/legalLibrary';
    await router.replace(safeTarget);
  } catch {
    Message.error(t('login.invalid'));
    form.password = '';
    // generateCaptcha();
  } finally {
    loading.value = false;
  }
}

function openRegister() {
  view.value = 'register';
}

function backToLogin() {
  view.value = 'login';
}

async function handleRegister() {
  if (registerLoading.value) return;
  registerLoading.value = true;
  await new Promise((resolve) => window.setTimeout(resolve, 300));
  Message.success(t('login.registerSuccess'));
  resetRegistration();
  registerLoading.value = false;
  view.value = 'login';
}
</script>

<template>
  <main class="login-page">
    <header class="login-brand">
      <a class="login-brand-logo" :href="productHomeHref()" target="_blank" rel="noopener noreferrer" aria-label="在新标签页打开产品官网">
        <img class="product-brand-image" :src="brandLogo" alt="" />
      </a>
    </header>

    <div class="login-content">
      <img class="login-scene" :src="loginScene" alt="" aria-hidden="true" />

      <section class="login-brand-panel">
        <div class="login-left">
          <h2 class="login-left-title">{{ t('login.brandTitlePrefix') }}{{ t('login.brandTitleAccent') }}</h2>
          <ul class="login-feature-list">
            <li v-for="feature in features" :key="feature.key" class="login-feature-item">
              <img :src="feature.icon" alt="" aria-hidden="true" />
              <span>{{ feature.label }}</span>
            </li>
          </ul>
        </div>
      </section>

      <section class="login-form-panel" :aria-label="t('login.accountTab')">
        <div class="login-info">
          <div class="login-mobile-brand"><span class="login-brand-logo"><img class="product-brand-image" :src="brandLogo" alt="" /></span></div>

          <template v-if="view === 'login'">
            <h2 class="login-view-title">{{ t('loginExtra.accountTab') }}</h2>
            <a-form :model="form" layout="vertical" scroll-to-first-error @submit-success="handleSubmit">
              <a-form-item field="username" :hide-asterisk="true" :hide-label="true" :rules="[{ required: true, message: t('login.usernamePlaceholder') }]">
                <a-input v-model="form.username" :placeholder="t('login.usernamePlaceholder')" autocomplete="username" allow-clear>
                  <template #prefix><IconUser /></template>
                </a-input>
              </a-form-item>
              <a-form-item field="password" :hide-asterisk="true" :hide-label="true" :rules="[{ required: true, message: t('login.passwordPlaceholder') }]">
                <a-input-password v-model="form.password" :placeholder="t('login.passwordPlaceholder')" autocomplete="current-password">
                  <template #prefix><IconLock /></template>
                </a-input-password>
              </a-form-item>
              <a-form-item field="tenantCode" :hide-asterisk="true" :hide-label="true" :rules="[{ required: true, message: t('login.tenantCodeRequired') }]">
                <a-input v-model="form.tenantCode" :placeholder="t('login.tenantCodePlaceholder')" autocomplete="off" allow-clear>
                  <template #prefix><IconEmail /></template>
                </a-input>
              </a-form-item>

              <!-- 图形验证码区块保留备用，当前页面不展示
              <div class="login-captcha">
                <div class="login-captcha-row">
                  <a-input v-model="captchaInput" class="login-captcha-input" :placeholder="t('loginExtra.captchaPlaceholder')" :max-length="4" autocomplete="off" />
                  <button type="button" class="login-captcha-code" @click="generateCaptcha">
                    <span class="login-captcha-text"><span v-for="(ch, idx) in captchaCode.split('')" :key="idx" class="login-captcha-char">{{ ch }}</span></span>
                  </button>
                </div>
              </div>
              -->

              <div class="login-options">
                <a-checkbox v-model="form.remember">{{ t('login.remember') }}</a-checkbox>
                <a-button type="text" class="login-forgot" @click="view = 'forgot'">{{ t('login.forgot') }}</a-button>
              </div>
              <a-button class="login-submit" type="primary" html-type="submit" long :loading="loading">{{ t('login.submit') }}</a-button>
              <a-button class="login-register" type="outline" long @click="openRegister">{{ t('login.register') }}</a-button>
            </a-form>
          </template>

          <section v-else-if="view === 'register'" class="register-form">
            <h2 class="register-title">{{ t('login.registerTitle') }}</h2>
            <a-form :model="registration" layout="vertical" scroll-to-first-error @submit-success="handleRegister">
              <a-form-item field="username" :label="t('registration.nameLabel')" :rules="[{ required: true, message: t('registration.nameRequired') }]">
                <a-input v-model="registration.username" :placeholder="t('registration.namePlaceholder')" allow-clear />
              </a-form-item>
              <a-form-item field="company" :label="t('registration.companyLabel')" :rules="[{ required: true, message: t('registration.companyRequired') }]">
                <a-input v-model="registration.company" :placeholder="t('registration.companyPlaceholder')" allow-clear />
              </a-form-item>
              <a-form-item field="email" :label="t('registration.emailLabel')" :rules="[{ required: true, message: t('registration.emailRequired') }, { match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t('registration.emailInvalid') }]">
                <a-input v-model="registration.email" :placeholder="t('registration.emailPlaceholder')" allow-clear />
              </a-form-item>
              <a-form-item field="phone" :label="t('registration.phoneLabel')" :rules="[{ required: true, message: t('registration.phoneRequired') }, { match: /^[0-9+\-\s]{6,20}$/, message: t('registration.phoneInvalid') }]">
                <a-input v-model="registration.phone" :placeholder="t('registration.phonePlaceholder')" allow-clear />
              </a-form-item>
              <a-form-item field="position" :label="t('registration.positionLabel')" :rules="[{ required: true, message: t('registration.positionRequired') }]">
                <a-input v-model="registration.position" :placeholder="t('registration.positionPlaceholder')" allow-clear />
              </a-form-item>
              <a-button class="register-submit" type="primary" html-type="submit" long :loading="registerLoading">{{ t('registration.submit') }}</a-button>
              <button type="button" class="register-back" @click="backToLogin">{{ t('login.registerBack') }}</button>
            </a-form>
          </section>

          <section v-else class="forgot-form">
            <h2 class="login-view-title">{{ t('forgot.title') }}</h2>
            <p class="forgot-description">{{ t('forgot.desc') }}</p>
            <a-form :model="recovery" layout="vertical" scroll-to-first-error @submit-success="handlePasswordReset">
              <a-form-item field="email" :hide-asterisk="true" :hide-label="true" :rules="[{ required: true, message: t('forgot.emailPlaceholder') }]">
                <a-input v-model="recovery.email" :placeholder="t('forgot.emailPlaceholder')" autocomplete="email" allow-clear>
                  <template #prefix><IconEmail /></template>
                </a-input>
              </a-form-item>
              <a-alert v-if="issuedResetCode" class="forgot-code-alert" type="info">{{ t('loginExtra.resetCode', { code: issuedResetCode }) }}</a-alert>
              <a-form-item field="code" :hide-asterisk="true" :hide-label="true" :rules="[{ required: true, message: t('forgot.codePlaceholder') }]">
                <a-input v-model="recovery.code" :placeholder="t('forgot.codePlaceholder')" :max-length="6" inputmode="numeric" autocomplete="one-time-code">
                  <template #suffix>
                    <button type="button" class="forgot-send" @click="requestResetCode">{{ t('forgot.sendCode') }}</button>
                  </template>
                </a-input>
              </a-form-item>
              <a-form-item field="password" :hide-asterisk="true" :hide-label="true" :rules="[{ required: true, message: t('forgot.passwordPlaceholder') }]">
                <a-input-password v-model="recovery.password" :placeholder="t('forgot.passwordPlaceholder')" autocomplete="new-password" />
              </a-form-item>
              <a-form-item field="confirmPassword" :hide-asterisk="true" :hide-label="true" :rules="[{ required: true, message: t('forgot.confirmPasswordPlaceholder') }]">
                <a-input-password v-model="recovery.confirmPassword" :placeholder="t('forgot.confirmPasswordPlaceholder')" autocomplete="new-password" />
              </a-form-item>
              <a-button class="login-submit" type="primary" html-type="submit" long :loading="recoveryLoading">{{ t('forgot.submit') }}</a-button>
            </a-form>
            <button type="button" class="forgot-back" @click="view = 'login'">{{ t('forgot.back') }}</button>
          </section>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.login-page { position: relative; min-height: 100dvh; overflow: hidden; background: #fff url('../../../assets/login-texture.png') center center / 100% 100% no-repeat; }
.login-brand { position: absolute; top: 20px; left: 30px; z-index: 2000; }
.login-brand-logo { display: inline-flex; align-items: center; height: 26px; }

.login-content { position: relative; display: flex; align-items: center; justify-content: center; width: min(100%, 1188px); min-height: 100dvh; margin: 0 auto; padding: 0; }
.login-scene { position: absolute; bottom: 60px; left: -30px; z-index: 0; width: min(66vw, 940px); max-width: none; pointer-events: none; }
.login-brand-panel { position: relative; z-index: 1; flex: 1 1 auto; min-width: 0; margin-bottom: 256px; }
.login-left-title { margin: 0 clamp(16px, 11.1vw, 160px) 20px 0; color: #333; font-size: clamp(26px, 2.5vw, 36px); font-weight: 700; line-height: 1.25; white-space: nowrap; }
.login-feature-list { margin: 0; padding: 0; list-style: none; }
.login-feature-item { display: flex; align-items: center; margin-bottom: 14px; color: #333; font-size: 14px; line-height: 22px; }
.login-feature-item img { width: 22px; height: 22px; margin-right: 10px; object-fit: contain; }
.login-form-panel { position: relative; z-index: 999; flex: 0 0 520px; width: 520px; }
.login-info { width: 100%; padding: 40px; background: #fff; border-radius: 8px; box-shadow: 0 8px 20px 0 rgba(179, 185, 194, .1); }
.login-mobile-brand { display: none; }
.login-view-title { margin: 0 0 28px; color: #2c3e50; font-size: 20px; font-weight: 400; line-height: 1.3; }
.login-form-panel :deep(.arco-form-item) { margin-bottom: 20px; }
.login-form-panel :deep(.arco-input-wrapper) { min-height: 44px; border-radius: 2px; }
.login-form-panel :deep(.arco-input-wrapper input) { color: #333; font-size: 14px; }
.login-form-panel :deep(.arco-form-item-label) { color: #333; font-size: 14px; font-weight: 400; }
.login-form-panel :deep(.arco-form-item-label-required-symbol) { color: #f53f3f; }
.login-options { display: flex; align-items: center; justify-content: flex-start; margin: -6px 0 0; }
.login-forgot { margin-left: auto; padding-right: 0; padding-left: 0; color: var(--color-text-3); }
.login-forgot:hover { color: var(--app-accent); background: transparent; }
.login-submit { height: 44px; margin-top: 24px; border: 0; border-radius: 4px; background: #1b54ed; color: #fff; font-size: 16px; font-weight: 400; }
.login-register { height: 44px; margin-top: 12px; border: 1px solid #d9d9d9; border-radius: 4px; background: transparent !important; color: #333; font-size: 16px; font-weight: 400; }
.login-register:hover { border-color: #bfbfbf; background: transparent !important; color: #333; }
.register-title { margin: 0 0 24px; color: #333; font-size: 20px; font-weight: 400; line-height: 1.4; }
.register-form :deep(.arco-form-item) { margin-bottom: 20px; }
.register-form :deep(.arco-input-wrapper) { min-height: 44px; border-radius: 2px; }
.register-submit { height: 48px; border: 0; border-radius: 2px; background: #1b54ed; color: #fff; font-size: 16px; font-weight: 600; }
.register-back { display: block; width: 100%; margin: 16px auto 0; padding: 4px 0; border: 0; background: transparent; color: var(--color-text-2); font: inherit; font-size: 14px; cursor: pointer; }
.register-back:hover { color: #1b54ed; }
.forgot-form { width: 100%; }
.forgot-back { display: flex; align-items: center; justify-content: center; width: 100%; margin: 16px auto 0; padding: 4px 0; border: 0; color: var(--color-text-2); background: transparent; font: inherit; font-size: 14px; cursor: pointer; }
.forgot-back:hover { color: var(--app-accent); }
.forgot-description { margin: -12px 0 24px; color: var(--color-text-3); font-size: 14px; line-height: 1.6; }
.forgot-send { border: 0; padding: 0 4px; color: var(--app-accent); background: transparent; font: inherit; font-size: 13px; white-space: nowrap; cursor: pointer; }
.forgot-send:hover { color: var(--color-text-1); }
.forgot-code-alert { margin: 0 0 16px; }
@media (max-width: 1200px) { .login-content { padding: 0; } .login-brand-panel { margin-bottom: 240px; } .login-form-panel { flex-basis: 500px; width: 500px; } .login-info { padding: 36px; } .login-left-title { margin-right: 16px; font-size: clamp(24px, 2.5vw, 32px); } }
@media (max-width: 968px) { .login-brand, .login-brand-panel, .login-scene { display: none; } .login-content { padding: 24px; } .login-form-panel { flex: 1 1 auto; width: min(100%, 520px); } .login-info { padding: 32px 24px; } .login-mobile-brand { display: flex; align-items: center; justify-content: center; margin-bottom: 24px; } .login-view-title { margin-bottom: 24px; } }
@media (max-width: 640px) { .login-content { padding: 16px; } .login-info { padding: 24px 20px; } .login-form-panel :deep(.arco-input-wrapper) { min-height: 42px; } .login-submit, .login-register { height: 42px; font-size: 15px; } .login-submit { margin-top: 20px; } }
</style>
