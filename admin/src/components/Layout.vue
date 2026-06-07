<template>
  <div class="layout" :class="{ 'sidebar-collapsed': sidebarCollapsed, 'is-mobile': isMobile }">

    <!-- 侧边栏 -->
    <aside class="sidebar" :class="{ 'mobile-open': mobileMenuOpen }">
      <!-- Logo -->
      <div class="sidebar-logo">
        <div class="logo-mark">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L3 7v5c0 5.25 3.75 10.15 9 11.35C17.25 22.15 21 17.25 21 12V7L12 2Z" fill="white" fill-opacity="0.9"/>
          </svg>
        </div>
        <transition name="logo-text">
          <div v-show="!sidebarCollapsed || isMobile" class="logo-info">
            <span class="logo-title">保险管理系统</span>
            <span class="logo-sub">Insurance Manager</span>
          </div>
        </transition>
      </div>

      <!-- 菜单 -->
      <nav class="sidebar-nav">
        <div class="nav-section-label" v-show="!sidebarCollapsed || isMobile">主菜单</div>
        <ul class="nav-list">
          <li v-for="item in menuItems" :key="item.path">
            <router-link
              v-if="!item.hidden"
              :to="item.path"
              class="nav-item"
              :class="{ active: isActive(item.path) }"
              @click="handleNavClick"
            >
              <span class="nav-icon">
                <el-icon><component :is="item.icon" /></el-icon>
              </span>
              <span class="nav-label" v-show="!sidebarCollapsed || isMobile">{{ item.label }}</span>
            </router-link>
          </li>
        </ul>
      </nav>

      <!-- 底部用户信息 -->
      <div class="sidebar-footer" v-show="!sidebarCollapsed || isMobile">
        <div class="footer-user">
          <div class="footer-avatar">{{ adminInitial }}</div>
          <div class="footer-info">
            <div class="footer-name">{{ authStore.adminInfo?.nickname || '管理员' }}</div>
            <div class="footer-role">{{ roleLabel }}</div>
          </div>
          <el-tooltip content="退出登录" placement="top">
            <button class="footer-logout" @click="handleLogout">
              <el-icon><SwitchButton /></el-icon>
            </button>
          </el-tooltip>
        </div>
      </div>
    </aside>

    <!-- 移动端遮罩 -->
    <transition name="fade">
      <div v-if="isMobile && mobileMenuOpen" class="mobile-mask" @click="mobileMenuOpen = false" />
    </transition>

    <!-- 主区域 -->
    <div class="main-area">
      <!-- 顶栏 -->
      <header class="topbar">
        <div class="topbar-left">
          <button class="toggle-btn" @click="toggleSidebar" :title="sidebarCollapsed ? '展开侧边栏' : '收起侧边栏'">
            <el-icon><component :is="sidebarCollapsed ? 'Expand' : 'Fold'" /></el-icon>
          </button>
          <el-breadcrumb separator="/" class="breadcrumb hide-on-mobile">
            <el-breadcrumb-item :to="{ path: '/dashboard' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item v-if="currentTitle">{{ currentTitle }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>

        <div class="topbar-right">
          <el-dropdown @command="handleDropdown" trigger="click" placement="bottom-end">
            <button class="user-btn">
              <div class="topbar-avatar">{{ adminInitial }}</div>
              <div class="user-info hide-on-mobile">
                <span class="user-name">{{ authStore.adminInfo?.nickname }}</span>
                <span class="user-role">{{ roleLabel }}</span>
              </div>
              <el-icon class="user-caret hide-on-mobile"><ArrowDown /></el-icon>
            </button>
            <template #dropdown>
              <el-dropdown-menu class="user-dropdown">
                <div class="dropdown-header">
                  <div class="dh-avatar">{{ adminInitial }}</div>
                  <div>
                    <div class="dh-name">{{ authStore.adminInfo?.nickname }}</div>
                    <div class="dh-role">{{ roleLabel }}</div>
                  </div>
                </div>
                <el-dropdown-item divided command="logout" class="logout-item">
                  <el-icon><SwitchButton /></el-icon>退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <!-- 内容 -->
      <main class="content-area">
        <router-view v-slot="{ Component, route }">
          <transition name="page" mode="out-in">
            <component :is="Component" :key="route.path" />
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessageBox } from 'element-plus';
import { useAuthStore } from '@/store/auth';
import { adminRoleMap } from '@/utils/format';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const sidebarCollapsed = ref(false);
const mobileMenuOpen = ref(false);
const isMobile = ref(false);

const menuItems = computed(() => [
  { path: '/dashboard',      icon: 'Odometer',   label: '仪表盘' },
  { path: '/wechat-users',   icon: 'User',        label: '微信用户' },
  { path: '/imported-users', icon: 'UserFilled',  label: '导入用户' },
  { path: '/articles',       icon: 'Document',    label: '协议文章' },
  { path: '/admins',         icon: 'Setting',     label: '管理员', hidden: !authStore.isSuper },
]);

const isActive = (path) => {
  if (path === '/articles') return route.path.startsWith('/articles');
  return route.path === path;
};

const currentTitle = computed(() => route.meta?.title || '');

const adminInitial = computed(() => {
  const name = authStore.adminInfo?.nickname || authStore.adminInfo?.username || 'A';
  return name.slice(0, 1).toUpperCase();
});

const roleLabel = computed(() => {
  const role = authStore.adminInfo?.role;
  return adminRoleMap[role]?.label || role || '';
});

const checkMobile = () => {
  isMobile.value = window.innerWidth < 768;
  if (!isMobile.value) mobileMenuOpen.value = false;
};

const toggleSidebar = () => {
  if (isMobile.value) mobileMenuOpen.value = !mobileMenuOpen.value;
  else sidebarCollapsed.value = !sidebarCollapsed.value;
};

const handleNavClick = () => {
  if (isMobile.value) mobileMenuOpen.value = false;
};

const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('确认退出当前账号？', '退出登录', {
      confirmButtonText: '确认退出',
      cancelButtonText: '取消',
      type: 'warning',
      confirmButtonClass: 'el-button--danger',
    });
    authStore.logout();
    router.push('/login');
  } catch {}
};

const handleDropdown = async (command) => {
  if (command === 'logout') handleLogout();
};

onMounted(() => { checkMobile(); window.addEventListener('resize', checkMobile); });
onUnmounted(() => window.removeEventListener('resize', checkMobile));
</script>

<style scoped>
/* ============================================================
   Layout Shell
   ============================================================ */
.layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
  background: var(--bg-page);
}

/* ============================================================
   Sidebar
   ============================================================ */
.sidebar {
  width: var(--sidebar-width);
  height: 100%;
  background: #0F172A;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  transition: width var(--transition);
  overflow: hidden;
  z-index: 200;
}

.layout.sidebar-collapsed .sidebar { width: var(--sidebar-collapsed); }

/* Logo */
.sidebar-logo {
  height: 58px;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 0 15px;
  border-bottom: 1px solid rgba(255,255,255,0.06);
  flex-shrink: 0;
  overflow: hidden;
}

.logo-mark {
  width: 34px;
  height: 34px;
  background: linear-gradient(135deg, #2563EB, #7C3AED);
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 3px 10px rgba(37,99,235,0.45);
}

.logo-info { display: flex; flex-direction: column; overflow: hidden; }

.logo-title {
  font-size: 13.5px;
  font-weight: 700;
  color: #fff;
  white-space: nowrap;
  letter-spacing: -0.2px;
}

.logo-sub {
  font-size: 9.5px;
  color: rgba(255,255,255,0.28);
  white-space: nowrap;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  margin-top: 1px;
}

/* Nav */
.sidebar-nav {
  flex: 1;
  padding: 10px 0;
  overflow-y: auto;
  overflow-x: hidden;
}

.nav-section-label {
  font-size: 9.5px;
  font-weight: 600;
  color: rgba(255,255,255,0.22);
  letter-spacing: 1.2px;
  text-transform: uppercase;
  padding: 0 18px;
  margin-bottom: 4px;
}

.nav-list { list-style: none; }

.nav-item {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 40px;
  padding: 0 11px;
  margin: 1px 7px;
  border-radius: 8px;
  color: rgba(255,255,255,0.5);
  text-decoration: none;
  font-size: 13px;
  font-weight: 500;
  transition: all var(--transition);
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  position: relative;
}

.nav-item:hover {
  background: rgba(255,255,255,0.07);
  color: rgba(255,255,255,0.82);
}

.nav-item.active {
  background: rgba(37,99,235,0.22);
  color: #fff;
}

.nav-item.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 18px;
  background: #3B82F6;
  border-radius: 0 3px 3px 0;
}

.nav-icon {
  width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 15px;
}

.nav-label { flex: 1; overflow: hidden; text-overflow: ellipsis; }

/* Footer */
.sidebar-footer {
  padding: 10px;
  border-top: 1px solid rgba(255,255,255,0.06);
  flex-shrink: 0;
}

.footer-user {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 9px;
  border-radius: 8px;
  background: rgba(255,255,255,0.05);
  overflow: hidden;
}

.footer-avatar {
  width: 30px;
  height: 30px;
  border-radius: 7px;
  background: linear-gradient(135deg, #2563EB, #7C3AED);
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.footer-info { flex: 1; overflow: hidden; }

.footer-name {
  font-size: 12.5px;
  font-weight: 600;
  color: rgba(255,255,255,0.85);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.footer-role {
  font-size: 10.5px;
  color: rgba(255,255,255,0.32);
  white-space: nowrap;
}

.footer-logout {
  width: 26px;
  height: 26px;
  border: none;
  background: transparent;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: rgba(255,255,255,0.35);
  font-size: 14px;
  transition: background var(--transition), color var(--transition);
  flex-shrink: 0;
}

.footer-logout:hover {
  background: rgba(239,68,68,0.15);
  color: #F87171;
}

/* ============================================================
   Main Area
   ============================================================ */
.main-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
}

/* ============================================================
   Topbar
   ============================================================ */
.topbar {
  height: var(--header-height);
  background: var(--bg-card);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  border-bottom: 1px solid var(--border-light);
  flex-shrink: 0;
  z-index: 10;
  box-shadow: 0 1px 0 var(--border-light);
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.toggle-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--text-tertiary);
  font-size: 17px;
  transition: all var(--transition);
}

.toggle-btn:hover {
  background: var(--bg-hover);
  color: var(--text-secondary);
}

.breadcrumb :deep(.el-breadcrumb__inner) {
  font-size: 12.5px;
  color: var(--text-tertiary);
}

.breadcrumb :deep(.el-breadcrumb__item:last-child .el-breadcrumb__inner) {
  color: var(--text-primary);
  font-weight: 600;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 4px;
}

/* User button */
.user-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px;
  border: none;
  background: transparent;
  border-radius: var(--radius);
  cursor: pointer;
  transition: background var(--transition);
}

.user-btn:hover { background: var(--bg-hover); }

.topbar-avatar {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: linear-gradient(135deg, #2563EB, #7C3AED);
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.user-info { display: flex; flex-direction: column; align-items: flex-start; }

.user-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.3;
}

.user-role {
  font-size: 10.5px;
  color: var(--text-tertiary);
  line-height: 1.3;
}

.user-caret {
  font-size: 11px;
  color: var(--text-tertiary);
}

/* Dropdown */
.user-dropdown { min-width: 200px; }

.dropdown-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px 10px;
}

.dh-avatar {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: linear-gradient(135deg, #2563EB, #7C3AED);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.dh-name { font-size: 13.5px; font-weight: 600; color: var(--text-primary); }
.dh-role { font-size: 11.5px; color: var(--text-tertiary); margin-top: 1px; }

.logout-item {
  color: var(--danger) !important;
  display: flex;
  gap: 6px;
}

/* ============================================================
   Content
   ============================================================ */
.content-area {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  overflow-x: hidden;
  background: var(--bg-page);
}

/* ============================================================
   Mobile
   ============================================================ */
.mobile-mask {
  position: fixed;
  inset: 0;
  background: rgba(15,23,42,0.5);
  z-index: 199;
  backdrop-filter: blur(2px);
}

@media (max-width: 767px) {
  .sidebar {
    position: fixed;
    top: 0; left: 0; bottom: 0;
    width: var(--sidebar-width) !important;
    transform: translateX(-100%);
    transition: transform var(--transition);
  }
  .sidebar.mobile-open {
    transform: translateX(0);
    box-shadow: 4px 0 24px rgba(15,23,42,0.2);
  }
  .content-area { padding: 14px; }
}

/* Transitions */
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.logo-text-enter-active, .logo-text-leave-active { transition: opacity 0.15s, width 0.25s; }
.logo-text-enter-from, .logo-text-leave-to { opacity: 0; }
</style>
