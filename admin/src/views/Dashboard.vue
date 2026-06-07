<template>
  <div class="dashboard">

    <!-- 欢迎横幅 -->
    <div class="welcome-banner">
      <div class="banner-bg-deco" />
      <div class="welcome-left">
        <p class="welcome-date">{{ currentDateStr }}</p>
        <h2 class="greeting-text">{{ greeting }}，{{ authStore.adminInfo?.nickname || '管理员' }}</h2>
        <p class="welcome-sub">欢迎回到保险管理后台，今天也是高效的一天</p>
      </div>
      <div class="welcome-actions">
        <el-button type="primary" @click="$router.push('/wechat-users')">
          <el-icon><User /></el-icon>用户管理
        </el-button>
        <el-button plain @click="$router.push('/articles/edit')">
          <el-icon><EditPen /></el-icon>新建文章
        </el-button>
        <el-button circle plain @click="loadStats" :loading="loading" title="刷新数据">
          <el-icon><Refresh /></el-icon>
        </el-button>
      </div>
    </div>

    <!-- 统计卡片 -->
    <el-row :gutter="16" class="stat-row">
      <el-col :xs="12" :sm="12" :md="6" v-for="stat in stats" :key="stat.key">
        <div class="stat-card" :class="{ 'is-clickable': !!stat.path }" @click="stat.path && $router.push(stat.path)">
          <div class="stat-icon-wrap" :style="{ background: stat.gradient }">
            <el-icon><component :is="stat.icon" /></el-icon>
          </div>
          <div class="stat-body">
            <div class="stat-value">
              <span v-if="!loading">{{ stat.value }}</span>
              <el-skeleton-item v-else variant="text" style="width:48px;height:28px;border-radius:4px;" />
            </div>
            <div class="stat-label">{{ stat.label }}</div>
          </div>
          <el-icon v-if="stat.path" class="stat-arrow"><ArrowRight /></el-icon>
        </div>
      </el-col>
    </el-row>

    <!-- 下半部分 -->
    <el-row :gutter="16" class="bottom-row">
      <!-- 快捷入口 -->
      <el-col :xs="24" :sm="24" :md="9">
        <el-card shadow="never" class="h-card">
          <template #header>
            <div class="card-hd">
              <span class="card-hd-title">快捷入口</span>
              <span class="card-hd-sub">常用功能直达</span>
            </div>
          </template>
          <div class="shortcut-list">
            <div
              v-for="item in shortcuts"
              :key="item.path"
              class="shortcut-item"
              @click="$router.push(item.path)"
            >
              <div class="shortcut-icon" :style="{ color: item.color, background: item.bg }">
                <el-icon><component :is="item.icon" /></el-icon>
              </div>
              <span class="shortcut-label">{{ item.label }}</span>
              <el-icon class="shortcut-arrow"><ArrowRight /></el-icon>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 系统信息 -->
      <el-col :xs="24" :sm="24" :md="15">
        <el-card shadow="never" class="h-card">
          <template #header>
            <div class="card-hd">
              <span class="card-hd-title">当前账户</span>
              <el-tag :type="authStore.isSuper ? 'danger' : 'primary'" size="small" round>
                {{ authStore.isSuper ? '超级管理员' : '普通管理员' }}
              </el-tag>
            </div>
          </template>
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">管理员</span>
              <div class="info-val info-admin">
                <span class="admin-chip">{{ (authStore.adminInfo?.nickname || 'A')[0] }}</span>
                <span>{{ authStore.adminInfo?.nickname || '—' }}</span>
              </div>
            </div>
            <div class="info-item">
              <span class="info-label">角色权限</span>
              <el-tag :type="authStore.isSuper ? 'danger' : 'primary'" size="small" round>
                {{ authStore.isSuper ? '超级管理员' : '普通管理员' }}
              </el-tag>
            </div>
            <div class="info-item">
              <span class="info-label">最近登录</span>
              <span class="info-val">{{ loginTime }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">系统版本</span>
              <el-tag type="info" size="small" round>v1.0.0</el-tag>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useAuthStore } from '@/store/auth';
import { cloudRequest } from '@/utils/cloud';
import { formatTime } from '@/utils/format';

const authStore = useAuthStore();
const loading = ref(true);
const counts = ref({ wechatUsers: 0, importedUsers: 0, articles: 0, admins: 0 });

const greeting = computed(() => {
  const h = new Date().getHours();
  if (h < 6)  return '夜深了';
  if (h < 12) return '早上好';
  if (h < 14) return '中午好';
  if (h < 18) return '下午好';
  return '晚上好';
});

const currentDateStr = computed(() => {
  const d = new Date();
  const days = ['周日','周一','周二','周三','周四','周五','周六'];
  return `${d.getFullYear()} 年 ${d.getMonth()+1} 月 ${d.getDate()} 日  ${days[d.getDay()]}`;
});

const stats = computed(() => [
  {
    key: 'wechatUsers',
    label: '微信用户',
    value: counts.value.wechatUsers,
    icon: 'User',
    gradient: 'linear-gradient(135deg, #2563EB 0%, #60A5FA 100%)',
    path: '/wechat-users',
  },
  {
    key: 'importedUsers',
    label: '导入用户',
    value: counts.value.importedUsers,
    icon: 'UserFilled',
    gradient: 'linear-gradient(135deg, #059669 0%, #34D399 100%)',
    path: '/imported-users',
  },
  {
    key: 'articles',
    label: '协议文章',
    value: counts.value.articles,
    icon: 'Document',
    gradient: 'linear-gradient(135deg, #D97706 0%, #FCD34D 100%)',
    path: '/articles',
  },
  {
    key: 'admins',
    label: '管理员',
    value: counts.value.admins,
    icon: 'Setting',
    gradient: 'linear-gradient(135deg, #7C3AED 0%, #A78BFA 100%)',
    path: authStore.isSuper ? '/admins' : null,
  },
]);

const shortcuts = computed(() => {
  const items = [
    { label: '微信用户列表', path: '/wechat-users',   icon: 'User',       color: '#2563EB', bg: '#EFF6FF' },
    { label: '导入用户管理', path: '/imported-users', icon: 'UserFilled', color: '#059669', bg: '#ECFDF5' },
    { label: '新建协议文章', path: '/articles/edit',  icon: 'EditPen',    color: '#D97706', bg: '#FFFBEB' },
    { label: '协议文章列表', path: '/articles',       icon: 'Document',   color: '#6366F1', bg: '#EEF2FF' },
  ];
  if (authStore.isSuper) {
    items.push({ label: '管理员管理', path: '/admins', icon: 'Setting', color: '#7C3AED', bg: '#F5F3FF' });
  }
  return items;
});

const loginTime = computed(() => formatTime(authStore.adminInfo?.lastLoginTime));

const loadStats = async () => {
  loading.value = true;
  try {
    const [wUsers, iUsers, arts, admins] = await Promise.allSettled([
      cloudRequest('user-auth',      { action: 'count' }),
      cloudRequest('import-excel',   { action: 'list', pageSize: 1 }),
      cloudRequest('article-manage', { action: 'adminList', pageSize: 1 }),
      authStore.isSuper
        ? cloudRequest('admin-login', { action: 'listAdmins', pageSize: 1 })
        : Promise.resolve({ data: { total: '—' } }),
    ]);
    counts.value = {
      wechatUsers:   wUsers.value?.data?.total  ?? '—',
      importedUsers: iUsers.value?.data?.total  ?? '—',
      articles:      arts.value?.data?.total    ?? '—',
      admins:        admins.value?.data?.total  ?? '—',
    };
  } catch (e) {
    console.warn('加载统计失败', e);
  } finally {
    loading.value = false;
  }
};

onMounted(loadStats);
</script>

<style scoped>
.dashboard { max-width: 1200px; }

/* ── 欢迎横幅 ── */
.welcome-banner {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  background: linear-gradient(135deg, #1E3A5F 0%, #0F172A 100%);
  border-radius: var(--radius-lg);
  padding: 28px 32px;
  margin-bottom: 20px;
  overflow: hidden;
}

.banner-bg-deco {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 60% 80% at 80% -10%, rgba(37,99,235,0.25) 0%, transparent 60%),
    radial-gradient(ellipse 40% 60% at 10% 110%, rgba(124,58,237,0.18) 0%, transparent 60%);
  pointer-events: none;
}

.welcome-left { position: relative; z-index: 1; }

.welcome-date {
  font-size: 12px;
  color: rgba(255,255,255,0.4);
  margin-bottom: 6px;
  letter-spacing: 0.3px;
}

.greeting-text {
  font-size: 22px;
  font-weight: 700;
  color: #fff;
  letter-spacing: -0.4px;
  margin-bottom: 6px;
}

.welcome-sub {
  font-size: 13px;
  color: rgba(255,255,255,0.45);
}

.welcome-actions {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

/* Override button colors inside dark banner */
.welcome-actions :deep(.el-button--primary) {
  background: rgba(37,99,235,0.9) !important;
  border-color: transparent !important;
}
.welcome-actions :deep(.el-button.is-plain) {
  background: rgba(255,255,255,0.1) !important;
  border-color: rgba(255,255,255,0.2) !important;
  color: rgba(255,255,255,0.85) !important;
}
.welcome-actions :deep(.el-button.is-plain:hover) {
  background: rgba(255,255,255,0.18) !important;
  border-color: rgba(255,255,255,0.3) !important;
  color: #fff !important;
  box-shadow: none !important;
  transform: none !important;
}

/* ── 统计卡片 ── */
.stat-row { margin-bottom: 16px; }

.stat-card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 20px 18px;
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 16px;
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--border-light);
  transition: transform var(--transition), box-shadow var(--transition);
  position: relative;
  overflow: hidden;
}

.stat-card.is-clickable {
  cursor: pointer;
}

.stat-card.is-clickable:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
}

.stat-icon-wrap {
  width: 50px;
  height: 50px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-icon-wrap :deep(.el-icon) {
  font-size: 22px;
  color: #fff;
}

.stat-body { flex: 1; min-width: 0; }

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.15;
  letter-spacing: -0.5px;
  margin-bottom: 3px;
}

.stat-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-tertiary);
}

.stat-arrow {
  font-size: 13px;
  color: var(--text-placeholder);
  flex-shrink: 0;
}

/* ── 下半部分 ── */
.bottom-row { align-items: stretch; }

.h-card { height: 100%; }

/* 卡片头 */
.card-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.card-hd-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-primary);
}

.card-hd-sub {
  font-size: 12px;
  color: var(--text-tertiary);
}

/* ── 快捷入口 ── */
.shortcut-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.shortcut-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: var(--radius);
  border: 1px solid var(--border-light);
  cursor: pointer;
  background: var(--bg-hover);
  transition: background var(--transition), border-color var(--transition), transform var(--transition);
}

.shortcut-item:hover {
  background: var(--primary-light);
  border-color: rgba(37,99,235,0.18);
  transform: translateX(2px);
}

.shortcut-item:hover .shortcut-label { color: var(--primary); }
.shortcut-item:hover .shortcut-arrow { color: var(--primary); opacity: 1; }

.shortcut-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 16px;
}

.shortcut-label {
  flex: 1;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
  transition: color var(--transition);
}

.shortcut-arrow {
  font-size: 12px;
  color: var(--text-placeholder);
  opacity: 0.5;
  transition: color var(--transition), opacity var(--transition);
}

/* ── 系统信息 ── */
.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px 0;
  border-bottom: 1px solid var(--border-light);
}

.info-item:nth-child(odd)  { padding-right: 20px; }
.info-item:nth-child(even) { padding-left: 20px; border-left: 1px solid var(--border-light); }
.info-item:nth-last-child(-n+2) { border-bottom: none; }

.info-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.info-val {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.info-admin {
  display: flex;
  align-items: center;
  gap: 7px;
}

.admin-chip {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--primary), #60A5FA);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

/* ── 响应式 ── */
@media (max-width: 768px) {
  .welcome-banner { padding: 20px 18px; }
  .greeting-text  { font-size: 18px; }
  .stat-value     { font-size: 24px; }
  .stat-card      { padding: 16px 14px; }
  .info-grid      { grid-template-columns: 1fr; }
  .info-item:nth-child(even) { padding-left: 0; border-left: none; }
}
</style>
