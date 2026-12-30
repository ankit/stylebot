import Vue from 'vue';
import type { Route, RouteConfig } from 'vue-router';
import VueRouter from 'vue-router';

import { isIPhone } from '@stylebot/utils';

import TheBasicsTab from './components/TheBasicsTab.vue';
import TheStylesTab from './components/TheStylesTab.vue';
import TheHistoryTab from './components/TheHistoryTab.vue';
import TheBackupTab from './components/TheBackupTab.vue';
import TheStyleEditorPage from './components/styles/TheStyleEditorPage.vue';

export const TABS = ['basics', 'styles', 'history', 'backup'] as const;

export type Tab = (typeof TABS)[number];

/**
 * The tabs this device shows. iPhone has no editor, which leaves Basics with
 * nothing worth a tab, so Options opens on Styles there.
 */
export const visibleTabs = (): Array<Tab> =>
  TABS.filter(tab => tab !== 'basics' || !isIPhone());

const firstTab = (): string => `/${visibleTabs()[0]}`;

const queryString = (value: Route['query'][string]): string =>
  typeof value === 'string' ? value : '';

export const routes: Array<RouteConfig> = [
  { path: '/', redirect: firstTab },
  {
    path: '/basics',
    name: 'basics',
    component: TheBasicsTab,
    meta: { tab: 'basics' },
    beforeEnter: (_to, _from, next) =>
      isIPhone() ? next({ name: 'styles' }) : next(),
  },
  {
    path: '/styles',
    name: 'styles',
    component: TheStylesTab,
    meta: { tab: 'styles' },
  },
  {
    path: '/styles/edit',
    name: 'style-edit',
    component: TheStyleEditorPage,
    meta: { tab: 'styles' },
    // iPhone has no editor, so a style's CSS isn't edited there either.
    beforeEnter: (_to, _from, next) =>
      isIPhone() ? next({ name: 'styles' }) : next(),
    props: route => ({
      initialUrl: queryString(route.query.url),
      justSaved: !!route.params.justSaved,
    }),
  },
  {
    path: '/history',
    name: 'history',
    component: TheHistoryTab,
    meta: { tab: 'history' },
  },
  {
    path: '/backup',
    name: 'backup',
    component: TheBackupTab,
    meta: { tab: 'backup' },
  },
  { path: '*', redirect: firstTab },
];

/**
 * Abstract mode is for Storybook and Jest; it does no initial navigation,
 * so callers start it with `router.replace(...)`.
 */
export const createRouter = (mode: 'hash' | 'abstract' = 'hash'): VueRouter => {
  Vue.use(VueRouter);
  return new VueRouter({ mode, routes });
};
