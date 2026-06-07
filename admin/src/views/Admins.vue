<template>
  <div class="page-wrap">
    <!-- Page Header -->
    <div class="page-header-row">
      <div>
        <h2 class="page-title">管理员管理</h2>
        <p class="page-desc">仅超级管理员可访问此页面</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="openDialog()">新增管理员</el-button>
    </div>

    <!-- Toolbar -->
    <el-card shadow="never" class="toolbar-card">
      <div class="toolbar">
        <div class="search-group">
          <el-input
            v-model="query.keyword"
            placeholder="搜索用户名 / 昵称"
            clearable
            style="width: 260px;"
            @clear="loadData"
            @keyup.enter="loadData"
          >
            <template #prefix><el-icon style="color:var(--text-placeholder)"><Search /></el-icon></template>
          </el-input>
          <el-button type="primary" :icon="Search" @click="loadData">搜索</el-button>
        </div>
      </div>
    </el-card>

    <!-- Table -->
    <el-card shadow="never">
      <el-table :data="tableData" v-loading="loading" style="width:100%">
        <el-table-column type="index" width="52" align="center">
          <template #default="{ $index }">
            <span class="row-no">{{ (query.page - 1) * query.pageSize + $index + 1 }}</span>
          </template>
        </el-table-column>

        <!-- Admin Info -->
        <el-table-column label="管理员" min-width="200">
          <template #default="{ row }">
            <div class="admin-cell">
              <div class="admin-avatar" :style="avatarStyle(row.nickname || row.username)">
                {{ avatarText(row.nickname || row.username) }}
              </div>
              <div class="admin-meta">
                <span class="admin-name">{{ row.nickname }}</span>
                <span class="admin-un">@{{ row.username }}</span>
              </div>
            </div>
          </template>
        </el-table-column>

        <!-- Role -->
        <el-table-column label="角色" width="130">
          <template #default="{ row }">
            <el-tag
              :type="row.role === 'super' ? 'danger' : 'primary'"
              size="small"
              round
              effect="light"
            >{{ row.role === 'super' ? '超级管理员' : '普通管理员' }}</el-tag>
          </template>
        </el-table-column>

        <!-- Status -->
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag
              :type="row.status === 'active' ? 'success' : 'info'"
              size="small"
              round
              effect="light"
            >{{ row.status === 'active' ? '正常' : '禁用' }}</el-tag>
          </template>
        </el-table-column>

        <!-- Last Login -->
        <el-table-column label="最后登录" width="158" class-name="hide-on-mobile">
          <template #default="{ row }">
            <span class="time-val">{{ formatTime(row.lastLoginTime) }}</span>
          </template>
        </el-table-column>

        <!-- Create Time -->
        <el-table-column label="创建时间" width="158" class-name="hide-on-mobile">
          <template #default="{ row }">
            <span class="time-val">{{ formatTime(row.createTime) }}</span>
          </template>
        </el-table-column>

        <!-- Actions -->
        <el-table-column label="操作" width="72" fixed="right" align="center">
          <template #default="{ row }">
            <el-dropdown trigger="click" @command="(cmd) => handleCommand(cmd, row)" :disabled="row._id === currentAdminId">
              <el-button
                :icon="MoreFilled"
                text
                circle
                size="small"
                class="action-more-btn"
                :disabled="row._id === currentAdminId"
              />
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="edit" :icon="Edit">编辑</el-dropdown-item>
                  <el-dropdown-item
                    :command="row.status === 'active' ? 'disable' : 'enable'"
                    :icon="row.status === 'active' ? Lock : Unlock"
                  >{{ row.status === 'active' ? '禁用' : '启用' }}</el-dropdown-item>
                  <el-dropdown-item command="delete" :icon="Delete" divided class="danger-item">删除</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.pageSize"
          :total="total"
          layout="total, prev, pager, next"
          @change="loadData"
        />
      </div>
    </el-card>

    <!-- Dialog -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑管理员' : '新增管理员'"
      width="480px"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="admin-form">
        <el-form-item v-if="!editingId" label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="登录账号（创建后不可修改）" />
        </el-form-item>
        <el-form-item label="昵称" prop="nickname">
          <el-input v-model="form.nickname" placeholder="显示名称" />
        </el-form-item>
        <el-form-item v-if="!editingId" label="密码" prop="password">
          <el-input v-model="form.password" type="password" placeholder="至少 6 位" show-password />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="form.role" style="width:100%">
            <el-option label="普通管理员" value="admin" />
            <el-option label="超级管理员" value="super" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio value="active">正常</el-radio>
            <el-radio value="disabled">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">
          {{ editingId ? '保存修改' : '创建管理员' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search, Plus, Edit, Delete, MoreFilled, Lock, Unlock } from '@element-plus/icons-vue';
import { cloudRequest } from '@/utils/cloud';
import { formatTime } from '@/utils/format';
import { useAuthStore } from '@/store/auth';

const authStore = useAuthStore();
const currentAdminId = computed(() => authStore.adminInfo?._id);

const loading = ref(false);
const submitting = ref(false);
const tableData = ref([]);
const total = ref(0);
const dialogVisible = ref(false);
const editingId = ref('');

const query = reactive({ page: 1, pageSize: 20, keyword: '' });
const form = reactive({ username: '', nickname: '', password: '', role: 'admin', status: 'active' });
const formRef = ref(null);

const rules = {
  username: [
    { required: true, message: '用户名不能为空', trigger: 'blur' },
    { min: 2, max: 50, message: '2-50位', trigger: 'blur' },
  ],
  nickname: [{ required: true, message: '昵称不能为空', trigger: 'blur' }],
  password: [{ required: true, message: '密码不能为空', trigger: 'blur' }, { min: 6, message: '至少6位', trigger: 'blur' }],
  role: [{ required: true }],
};

const AVATAR_PALETTES = [
  ['#6366F1', '#818CF8'],
  ['#2563EB', '#60A5FA'],
  ['#0891B2', '#22D3EE'],
  ['#059669', '#34D399'],
  ['#D97706', '#FCD34D'],
  ['#DC2626', '#F87171'],
  ['#7C3AED', '#A78BFA'],
  ['#DB2777', '#F472B6'],
];

const avatarText = (name = '') => {
  const s = name.trim();
  if (!s) return '?';
  if (/[一-龥]/.test(s)) return s.slice(-2);
  return s.slice(0, 2).toUpperCase();
};

const avatarStyle = (name = '') => {
  const idx = (name.charCodeAt(0) || 0) % AVATAR_PALETTES.length;
  const [from, to] = AVATAR_PALETTES[idx];
  return { background: `linear-gradient(135deg, ${from} 0%, ${to} 100%)` };
};

const loadData = async () => {
  loading.value = true;
  try {
    const res = await cloudRequest('admin-login', { action: 'listAdmins', ...query });
    tableData.value = res.data?.list || [];
    total.value = res.data?.total || 0;
  } catch (err) {
    ElMessage.error(err.message || '加载失败');
  } finally {
    loading.value = false;
  }
};

const openDialog = (row = null) => {
  editingId.value = row?._id || '';
  Object.assign(form, {
    username: row?.username || '', nickname: row?.nickname || '',
    password: '', role: row?.role || 'admin', status: row?.status || 'active',
  });
  dialogVisible.value = true;
};

const handleSubmit = async () => {
  try { await formRef.value?.validate(); } catch { return; }
  submitting.value = true;
  try {
    if (editingId.value) {
      await cloudRequest('admin-login', {
        action: 'updateAdmin',
        adminId: editingId.value,
        updateData: { nickname: form.nickname, role: form.role, status: form.status },
      });
      ElMessage.success('更新成功');
    } else {
      await cloudRequest('admin-login', {
        action: 'createAdmin',
        adminData: { username: form.username, password: form.password, nickname: form.nickname, role: form.role },
      });
      ElMessage.success('创建成功');
    }
    dialogVisible.value = false;
    loadData();
  } catch (err) {
    ElMessage.error(err.message || '操作失败');
  } finally {
    submitting.value = false;
  }
};

const handleCommand = async (cmd, row) => {
  if (cmd === 'edit') { openDialog(row); return; }
  if (cmd === 'disable' || cmd === 'enable') {
    const newStatus = cmd === 'enable' ? 'active' : 'disabled';
    const label = cmd === 'enable' ? '启用' : '禁用';
    try {
      await ElMessageBox.confirm(`确认${label}管理员"${row.nickname}"？`, '提示', { type: 'warning' });
      await cloudRequest('admin-login', { action: 'updateAdmin', adminId: row._id, updateData: { status: newStatus } });
      ElMessage.success(`${label}成功`);
      row.status = newStatus;
    } catch {}
    return;
  }
  if (cmd === 'delete') {
    try {
      await ElMessageBox.confirm(`确认删除管理员"${row.nickname}"？`, '警告', { type: 'error' });
      await cloudRequest('admin-login', { action: 'deleteAdmin', adminId: row._id });
      ElMessage.success('删除成功');
      loadData();
    } catch {}
  }
};

onMounted(loadData);
</script>

<style scoped>
.page-header-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.row-no { font-size: 12px; color: var(--text-tertiary); }

/* Admin cell */
.admin-cell { display: flex; align-items: center; gap: 10px; }

.admin-avatar {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  color: #fff;
  letter-spacing: 0.3px;
  user-select: none;
}

.admin-meta { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.admin-name { font-size: 13px; font-weight: 600; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.admin-un { font-size: 11px; color: var(--text-tertiary); white-space: nowrap; }

.time-val { font-size: 12px; color: var(--text-tertiary); font-variant-numeric: tabular-nums; }

/* More button */
.action-more-btn {
  color: var(--text-tertiary) !important;
  transition: color var(--transition), background var(--transition) !important;
}
.action-more-btn:hover {
  color: var(--primary) !important;
  background: var(--primary-light) !important;
}

/* Danger dropdown item */
:deep(.danger-item) { color: var(--danger) !important; }
:deep(.danger-item:hover) { background: var(--danger-light) !important; }

.admin-form { padding-top: 4px; }
</style>
