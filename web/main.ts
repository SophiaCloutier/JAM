import { createApp } from 'vue';
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import type { PagePath } from '../shared/routes';
import App from './App.vue';
import { copy } from './copy';
import './style.css';

// Keyed by PagePath so adding a page here without adding it to shared/routes.ts (which the server serves) fails to compile.
const pages: Record<PagePath, RouteRecordRaw['component']> = {
  '/': () => import('./HomePage.vue'),
  '/request': () => import('./RequestPage.vue'),
  '/invitations': () => import('./Inbox.vue'),
  '/interests': () => import('./InterestsPage.vue'),
  '/history': () => import('./PastRequestsPage.vue'),
  '/admin': () => import('./AdminPage.vue'),
};
const router = createRouter({
  history: createWebHistory(),
  routes: [
    ...Object.entries(pages).map(([path, component]) => ({ path, component: component! })),
    { path: '/:rest(.*)*', redirect: '/' },
  ],
  scrollBehavior: () => ({ top: 0 }),
});
document.title = copy.common.pageTitle;
createApp(App).use(router).mount('#app');
