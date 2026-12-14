import type { Component } from 'vue';

export interface NavigationChild {
  name: string;
  path: string;
  labelKey: string;
}

export interface NavigationItem {
  name: string;
  path: string;
  labelKey: string;
  icon: Component;
  children?: NavigationChild[];
}

export const navigationItems: NavigationItem[] = [];
export const sidebarNavigationItems: NavigationItem[] = navigationItems;

/** 保留平台级占位路由的直达能力，不再作为本系统菜单入口。 */
export const pendingNavigationItems: NavigationChild[] = [
  { name: 'accounts', path: '/accounts', labelKey: 'nav.accounts' },
  { name: 'grants', path: '/grants', labelKey: 'nav.grants' },
];
