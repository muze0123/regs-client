import { createRouter, createWebHistory } from 'vue-router';
import { pendingNavigationItems } from './navigation';
import { useAuthStore } from '../modules/auth/stores/auth';

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (to, from, savedPosition) => {
    if (savedPosition) return savedPosition;
    if (to.name === 'legal-library' && to.path === from.path
      && (to.query.sort !== from.query.sort || to.query.order !== from.query.order)) return false;
    return { top: 0 };
  },
  routes: [
    {
      path: '/',
      redirect: '/client/legalLibrary',
    },
    {
      path: '/client/legalLibrary/:section(search|qa|news|resources|favorites)?',
      name: 'legal-library',
      component: () => import('../modules/legal-library/LegalLibraryPage.vue'),
      meta: { layout: false, requiresAuth: true },
    },
    {
      path: '/client/newsDraftDetail',
      name: 'legal-news-detail',
      component: () => import('../modules/legal-library/LegalLibraryPage.vue'),
      meta: { layout: false, requiresAuth: true },
    },
    {
      path: '/client/legalDetail',
      name: 'legal-detail',
      component: () => import('../modules/legal-library/LegalLibraryPage.vue'),
      meta: { layout: false, requiresAuth: true },
    },
    {
      path: '/client/legalQuestion/new',
      name: 'legal-question-new',
      component: () => import('../modules/legal-library/LegalLibraryPage.vue'),
      meta: { layout: false, requiresAuth: true },
    },
    {
      path: '/client/legalQuestion/edit',
      name: 'legal-question-edit',
      component: () => import('../modules/legal-library/LegalLibraryPage.vue'),
      meta: { layout: false, requiresAuth: true },
    },
    {
      path: '/client/legalQuestion/detail',
      name: 'legal-question-detail',
      component: () => import('../modules/legal-library/LegalLibraryPage.vue'),
      meta: { layout: false, requiresAuth: true },
    },
    {
      path: '/client/home',
      name: 'website-home',
      component: () => import('../modules/website/ProductHomePage.vue'),
      meta: { layout: false },
    },
    {
      path: '/client/legalList',
      name: 'website-news-list',
      component: () => import('../modules/website/ProductNewsListPage.vue'),
      meta: { layout: false },
    },
    {
      path: '/client/articleDetail',
      name: 'website-article',
      component: () => import('../modules/website/ProductArticleDetailPage.vue'),
      meta: { layout: false },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../modules/auth/pages/LoginPage.vue'),
      meta: { layout: false },
    },
    {
      path: '/messages',
      name: 'messages',
      component: () => import('../modules/dashboard/pages/MessageCenterPage.vue'),
      meta: { layout: 'product', requiresAuth: true },
    },
    ...pendingNavigationItems.map((item) => ({
      path: item.path,
      name: item.name,
      component: () => import('../modules/dashboard/pages/PendingModulePage.vue'),
      props: { labelKey: item.labelKey },
      meta: { layout: 'product', requiresAuth: true },
    })),
    {
      path: '/:pathMatch(.*)*',
      redirect: '/client/legalLibrary',
    },
  ],
});

router.beforeEach((to) => {
  const auth = useAuthStore();
  if (to.name === 'login' && auth.isAuthenticated) return { name: 'legal-library' };
  if (to.meta.requiresAuth && !auth.isAuthenticated) return { name: 'login', query: { redirect: to.fullPath } };
  return true;
});

export default router;
