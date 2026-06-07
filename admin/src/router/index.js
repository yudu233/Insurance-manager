import { createRouter, createWebHashHistory } from 'vue-router';
import { useAuthStore } from '@/store/auth';

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '管理员登录', requiresAuth: false },
  },
  {
    path: '/',
    component: () => import('@/components/Layout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/dashboard',
      },
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: { title: '仪表盘', icon: 'Odometer' },
      },
      {
        path: 'wechat-users',
        name: 'WechatUsers',
        component: () => import('@/views/WechatUsers.vue'),
        meta: { title: '微信用户', icon: 'User' },
      },
      {
        path: 'imported-users',
        name: 'ImportedUsers',
        component: () => import('@/views/ImportedUsers.vue'),
        meta: { title: '导入用户', icon: 'UserFilled' },
      },
      {
        path: 'articles',
        name: 'Articles',
        component: () => import('@/views/Articles.vue'),
        meta: { title: '协议文章', icon: 'Document' },
      },
      {
        path: 'articles/edit/:id?',
        name: 'ArticleEdit',
        component: () => import('@/views/ArticleEdit.vue'),
        meta: { title: '编辑文章', icon: 'Edit', hidden: true },
      },
      {
        path: 'admins',
        name: 'Admins',
        component: () => import('@/views/Admins.vue'),
        meta: { title: '管理员', icon: 'Setting', role: 'super' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

// 全局路由守卫
router.beforeEach(async (to, from, next) => {
  document.title = to.meta.title ? `${to.meta.title} - 用户管理系统` : '用户管理系统';

  if (to.meta.requiresAuth === false) {
    next();
    return;
  }

  const authStore = useAuthStore();

  if (!authStore.token) {
    next({ path: '/login', query: { redirect: to.fullPath } });
    return;
  }

  // 角色权限校验
  if (to.meta.role && authStore.adminInfo?.role !== to.meta.role) {
    next('/dashboard');
    return;
  }

  // 验证token有效性（仅首次）
  if (!authStore.adminInfo) {
    try {
      await authStore.verifyToken();
    } catch (err) {
      console.error('[router] verifyToken failed:', err);
      next({ path: '/login' });
      return;
    }
  }

  next();
});

export default router;
