import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

/** COMARKUS is a single-view application; the workspace lives in HomeView. */
const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('@/views/HomeView.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

export default router
