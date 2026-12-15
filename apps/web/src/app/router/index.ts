import {
  createRouter,
  createWebHistory,
  type RouteLocationNormalized,
} from 'vue-router'
import ProductDetailPage from '@/modules/products/presentation/pages/ProductDetailPage.vue'
import StorePage from '@/modules/products/presentation/pages/StorePage.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'store',
      component: StorePage,
    },
    {
      path: '/products/:uid',
      name: 'product-detail',
      component: ProductDetailPage,
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: { name: 'store' },
    },
  ],
  scrollBehavior(to: RouteLocationNormalized) {
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth' }
    }

    return { top: 0 }
  },
})

export default router
