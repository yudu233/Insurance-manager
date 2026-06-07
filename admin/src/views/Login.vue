<template>
  <div class="login-page">
    <!-- 左侧品牌区域 -->
    <div class="brand-panel">
      <div class="brand-content">
        <!-- 品牌 Logo -->
        <div class="brand-logo">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M24 4L8 10V24C8 33.4 15.2 42.2 24 44C32.8 42.2 40 33.4 40 24V10L24 4Z" fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/>
            <path d="M24 10L14 14.5V24C14 29.9 18.4 35.4 24 37C29.6 35.4 34 29.9 34 24V14.5L24 10Z" fill="rgba(255,255,255,0.2)"/>
            <path d="M20 23.5L22.5 26L28 20.5" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span class="brand-logo-text">保险管理云平台</span>
        </div>

        <!-- 主标语 -->
        <div class="brand-headline">
          <h1 class="brand-title">专业保险<br/>管理解决方案</h1>
          <p class="brand-desc">为保险从业人员提供高效、安全的客户与合同全生命周期管理</p>
        </div>

        <!-- 功能特性 -->
        <ul class="feature-list">
          <li class="feature-item">
            <div class="feature-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <circle cx="9" cy="7" r="4" stroke="currentColor" stroke-width="2"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </div>
            <div class="feature-text">
              <span class="feature-title">客户用户管理</span>
              <span class="feature-desc">统一管理客户档案与账户权限</span>
            </div>
          </li>
          <li class="feature-item">
            <div class="feature-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" stroke-width="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <circle cx="12" cy="16" r="1" fill="currentColor"/>
              </svg>
            </div>
            <div class="feature-text">
              <span class="feature-title">数据安全保障</span>
              <span class="feature-desc">JWT 鉴权与云端加密双重防护</span>
            </div>
          </li>
          <li class="feature-item">
            <div class="feature-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                <polyline points="14,2 14,8 20,8" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                <line x1="9" y1="13" x2="15" y2="13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <line x1="9" y1="17" x2="13" y2="17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </div>
            <div class="feature-text">
              <span class="feature-title">保单协议管理</span>
              <span class="feature-desc">保单全生命周期追踪与归档</span>
            </div>
          </li>
        </ul>
      </div>

      <!-- 底部版权 -->
      <div class="brand-footer">
        <p>© 2025 保险管理云平台 · 版权所有</p>
      </div>

      <!-- 装饰圆 -->
      <div class="brand-deco brand-deco-1"></div>
      <div class="brand-deco brand-deco-2"></div>
    </div>

    <!-- 右侧表单区域 -->
    <div class="form-panel">
      <div class="form-wrapper">
        <!-- 右侧顶部 Logo -->
        <div class="form-logo">
          <div class="form-logo-icon">
            <svg width="28" height="28" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M24 4L8 10V24C8 33.4 15.2 42.2 24 44C32.8 42.2 40 33.4 40 24V10L24 4Z" fill="var(--primary)" opacity="0.15"/>
              <path d="M24 4L8 10V24C8 33.4 15.2 42.2 24 44C32.8 42.2 40 33.4 40 24V10L24 4Z" stroke="var(--primary)" stroke-width="2"/>
              <path d="M20 23.5L22.5 26L28 20.5" stroke="var(--primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <span class="form-logo-text">保险管理平台</span>
        </div>

        <!-- 标题 -->
        <div class="form-header">
          <h2 class="form-title">管理员登录</h2>
          <p class="form-subtitle">请使用您的管理员账号登录后台系统</p>
        </div>

        <!-- 登录表单 -->
        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          class="login-form"
          @keyup.enter="handleLogin"
        >
          <el-form-item prop="username" class="form-item">
            <label class="field-label">用户名</label>
            <el-input
              v-model="form.username"
              placeholder="请输入管理员用户名"
              size="large"
              :prefix-icon="User"
              clearable
              autocomplete="username"
              class="custom-input"
            />
          </el-form-item>

          <el-form-item prop="password" class="form-item">
            <label class="field-label">密码</label>
            <el-input
              v-model="form.password"
              type="password"
              placeholder="请输入登录密码"
              size="large"
              :prefix-icon="Lock"
              show-password
              autocomplete="current-password"
              class="custom-input"
            />
          </el-form-item>

          <el-form-item class="form-item submit-item">
            <button
              type="button"
              class="login-btn"
              :class="{ 'is-loading': loading }"
              :disabled="loading"
              @click="handleLogin"
            >
              <span v-if="!loading" class="btn-text">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" class="btn-icon">
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                立即登录
              </span>
              <span v-else class="btn-text">
                <svg class="btn-spinner" width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="rgba(255,255,255,0.3)" stroke-width="3"/>
                  <path d="M12 2a10 10 0 0 1 10 10" stroke="white" stroke-width="3" stroke-linecap="round"/>
                </svg>
                登录中...
              </span>
            </button>
          </el-form-item>
        </el-form>

        <!-- 提示信息 -->
        <div class="login-hint">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" class="hint-icon">
            <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/>
            <path d="M12 8v4M12 16h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
          <span>默认超级管理员：<code>admin</code> / <code>admin123</code></span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { User, Lock } from '@element-plus/icons-vue';
import { useAuthStore } from '@/store/auth';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();

const formRef = ref(null);
const loading = ref(false);

const form = reactive({
  username: '',
  password: '',
});

const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 2, max: 50, message: '用户名长度在2-50位之间', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 100, message: '密码长度至少6位', trigger: 'blur' },
  ],
};

const handleLogin = async () => {
  if (!formRef.value) return;

  try {
    await formRef.value.validate();
  } catch {
    return;
  }

  loading.value = true;
  try {
    await authStore.login(form.username, form.password);
    ElMessage.success('登录成功');

    const redirect = route.query.redirect || '/dashboard';
    router.push(redirect);
  } catch (err) {
    ElMessage.error(err.message || '登录失败，请检查用户名和密码');
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
/* CSS Custom Properties */
:root {
  --primary: #2563EB;
  --primary-hover: #1D4ED8;
  --primary-light: #EFF6FF;
  --brand-bg-start: #0F172A;
  --brand-bg-end: #1E3A5F;
  --text-primary: #0F172A;
  --text-secondary: #64748B;
  --text-muted: #94A3B8;
  --border-color: #E2E8F0;
  --input-focus-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}

/* ── Layout ── */
.login-page {
  min-height: 100vh;
  display: flex;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Helvetica Neue', sans-serif;
}

/* ── Left brand panel ── */
.brand-panel {
  flex: 0 0 40%;
  background: linear-gradient(160deg, #0F172A 0%, #1E3A5F 100%);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 48px 52px;
  position: relative;
  overflow: hidden;
}

.brand-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 48px;
  margin-top: 16px;
}

.brand-logo {
  display: flex;
  align-items: center;
  gap: 14px;
}

.brand-logo-text {
  font-size: 20px;
  font-weight: 700;
  color: #fff;
  letter-spacing: 0.02em;
}

.brand-headline {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.brand-title {
  font-size: 36px;
  font-weight: 800;
  color: #fff;
  line-height: 1.25;
  letter-spacing: -0.02em;
  margin: 0;
}

.brand-desc {
  font-size: 15px;
  color: rgba(255, 255, 255, 0.55);
  line-height: 1.7;
  margin: 0;
  max-width: 300px;
}

/* Feature list */
.feature-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.feature-item {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.feature-icon {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.75);
  margin-top: 2px;
}

.feature-text {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.feature-title {
  font-size: 15px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.92);
}

.feature-desc {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.45);
  line-height: 1.5;
}

/* Brand footer */
.brand-footer {
  position: relative;
  z-index: 1;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.25);
}

/* Decorative circles */
.brand-deco {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}

.brand-deco-1 {
  width: 340px;
  height: 340px;
  top: -80px;
  right: -120px;
  background: radial-gradient(circle, rgba(37, 99, 235, 0.18) 0%, transparent 70%);
}

.brand-deco-2 {
  width: 280px;
  height: 280px;
  bottom: -60px;
  left: -80px;
  background: radial-gradient(circle, rgba(30, 58, 95, 0.6) 0%, transparent 70%);
}

/* ── Right form panel ── */
.form-panel {
  flex: 1;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px 32px;
}

.form-wrapper {
  width: 100%;
  max-width: 400px;
  display: flex;
  flex-direction: column;
  gap: 0;
}

/* Form logo */
.form-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 40px;
}

.form-logo-icon {
  display: flex;
  align-items: center;
  justify-content: center;
}

.form-logo-text {
  font-size: 17px;
  font-weight: 700;
  color: #0F172A;
  letter-spacing: 0.01em;
}

/* Form header */
.form-header {
  margin-bottom: 32px;
}

.form-title {
  font-size: 28px;
  font-weight: 800;
  color: #0F172A;
  letter-spacing: -0.03em;
  margin: 0 0 8px;
}

.form-subtitle {
  font-size: 14px;
  color: #64748B;
  margin: 0;
}

/* Form items */
.login-form {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.form-item {
  margin-bottom: 20px;
}

.form-item :deep(.el-form-item__content) {
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
}

.form-item :deep(.el-form-item__error) {
  position: static !important;
  font-size: 12px;
  color: #EF4444;
  margin-top: 5px;
  line-height: 1.4;
}

.field-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #374151;
  margin-bottom: 6px;
}

/* Custom input styles */
.custom-input :deep(.el-input__wrapper) {
  border-radius: 8px;
  border: 1.5px solid #E2E8F0;
  box-shadow: none !important;
  padding: 0 14px;
  height: 44px;
  transition: border-color 0.18s, box-shadow 0.18s;
}

.custom-input :deep(.el-input__wrapper:hover) {
  border-color: #93C5FD;
  box-shadow: none !important;
}

.custom-input :deep(.el-input__wrapper.is-focus) {
  border-color: #2563EB;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1) !important;
}

.custom-input :deep(.el-input__inner) {
  font-size: 14px;
  color: #0F172A;
}

.custom-input :deep(.el-input__inner::placeholder) {
  color: #CBD5E1;
}

.custom-input :deep(.el-input__prefix-inner .el-icon) {
  color: #94A3B8;
  font-size: 16px;
}

/* Submit button */
.submit-item {
  margin-top: 8px;
}

.login-btn {
  width: 100%;
  height: 44px;
  border: none;
  border-radius: 8px;
  background: linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%);
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: opacity 0.2s, transform 0.15s, box-shadow 0.2s;
  box-shadow: 0 4px 14px rgba(37, 99, 235, 0.35);
  letter-spacing: 0.02em;
}

.login-btn:hover:not(:disabled) {
  opacity: 0.92;
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(37, 99, 235, 0.45);
}

.login-btn:active:not(:disabled) {
  transform: translateY(0);
  box-shadow: 0 2px 8px rgba(37, 99, 235, 0.3);
}

.login-btn:disabled {
  cursor: not-allowed;
  opacity: 0.75;
}

.btn-text {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-icon {
  flex-shrink: 0;
}

.btn-spinner {
  animation: spin 0.8s linear infinite;
  flex-shrink: 0;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* Hint */
.login-hint {
  margin-top: 28px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: #94A3B8;
  background: #F8FAFC;
  border: 1px solid #E2E8F0;
  border-radius: 8px;
  padding: 10px 14px;
}

.hint-icon {
  flex-shrink: 0;
  color: #94A3B8;
}

.login-hint code {
  font-family: 'SF Mono', 'Fira Code', monospace;
  font-size: 12px;
  color: #2563EB;
  background: #EFF6FF;
  padding: 1px 5px;
  border-radius: 4px;
}

/* ── Mobile responsive ── */
@media (max-width: 768px) {
  .login-page {
    flex-direction: column;
  }

  .brand-panel {
    display: none;
  }

  .form-panel {
    min-height: 100vh;
    padding: 40px 24px;
    background: linear-gradient(160deg, #0F172A 0%, #1E3A5F 100%);
  }

  .form-wrapper {
    background: #fff;
    border-radius: 20px;
    padding: 36px 28px;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.35);
  }

  .form-title {
    font-size: 24px;
  }
}

@media (max-width: 480px) {
  .form-wrapper {
    padding: 28px 20px;
  }
}
</style>
