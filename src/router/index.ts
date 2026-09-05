import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // ---- Site público ----------------------------------------------------
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/public/HomeView.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/materiais',
      name: 'materials',
      component: () => import('@/views/public/MaterialsView.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/servicos',
      name: 'services',
      component: () => import('@/views/public/ServicesView.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/agendar',
      name: 'schedule',
      component: () => import('@/views/public/ScheduleView.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/transparencia',
      name: 'transparency',
      component: () => import('@/views/public/TransparencyView.vue'),
      meta: { layout: 'public' },
    },

    // ---- Autenticação (layout em branco) ---------------------------------
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/public/LoginView.vue'),
      meta: { layout: 'blank' },
    },
    {
      path: '/registro',
      name: 'register',
      component: () => import('@/views/public/RegisterView.vue'),
      meta: { layout: 'blank' },
    },

    // ---- Área da operação (guardada, layout com sidebar) ------------------
    {
      path: '/app',
      name: 'dashboard',
      component: () => import('@/views/app/DashboardView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/rotas',
      name: 'routes',
      component: () => import('@/views/app/RoutesView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/rota/:id',
      name: 'route-detail',
      component: () => import('@/views/app/RouteDetailView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/coletas',
      name: 'pickups',
      component: () => import('@/views/app/PickupsView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/balanca',
      name: 'scale',
      component: () => import('@/views/app/ScaleView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/mtr',
      name: 'mtr',
      component: () => import('@/views/app/MtrView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/clientes',
      name: 'clients',
      component: () => import('@/views/app/ClientsView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/materiais',
      name: 'materials-admin',
      component: () => import('@/views/app/MaterialsAdminView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/relatorios',
      name: 'reports',
      component: () => import('@/views/app/ReportsView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/configuracoes',
      name: 'settings',
      component: () => import('@/views/app/SettingsView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },

    // ---- 404 (layout em branco) ------------------------------------------
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/app/NotFoundView.vue'),
      meta: { layout: 'blank' },
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

// Equivalente ao `RequireAuth` do React: manda para /login?redirect=…
router.beforeEach((to, _from, next) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    next({ name: 'login', query: { redirect: to.path } })
  } else {
    next()
  }
})

export default router
