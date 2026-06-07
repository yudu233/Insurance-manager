<template>
  <div class="page-wrap">
    <!-- Page Header -->
    <div class="page-header-row">
      <div>
        <h2 class="page-title">微信用户</h2>
        <p class="page-desc">微信授权登录的用户列表（只读）</p>
      </div>
      <div class="header-stat">
        <span class="stat-num">{{ total }}</span>
        <span class="stat-unit">位用户</span>
      </div>
    </div>

    <!-- Toolbar -->
    <el-card shadow="never" class="toolbar-card">
      <div class="toolbar">
        <div class="search-group">
          <el-input
            v-model="query.keyword"
            placeholder="搜索昵称或 OpenID"
            clearable
            style="width: 260px;"
            @clear="handleSearch"
            @keyup.enter="handleSearch"
          >
            <template #prefix><el-icon style="color:var(--text-placeholder)"><Search /></el-icon></template>
          </el-input>
          <el-select v-model="query.status" placeholder="全部状态" clearable style="width: 120px;">
            <el-option label="正常" value="active" />
            <el-option label="已禁用" value="disabled" />
          </el-select>
          <el-button type="primary" :icon="Search" @click="handleSearch">搜索</el-button>
          <el-button plain @click="handleReset">重置</el-button>
        </div>
      </div>
    </el-card>

    <!-- Table -->
    <el-card shadow="never">
      <el-table :data="tableData" v-loading="loading" style="width:100%" row-key="_openid">
        <el-table-column type="index" width="52" align="center">
          <template #default="{ $index }">
            <span class="row-no">{{ (query.page - 1) * query.pageSize + $index + 1 }}</span>
          </template>
        </el-table-column>

        <el-table-column label="用户" min-width="230">
          <template #default="{ row }">
            <div class="user-cell">
              <el-avatar :size="36" :src="row.avatarUrl" class="user-avatar">
                {{ row.nickName?.slice(0, 1) || '?' }}
              </el-avatar>
              <div class="user-meta">
                <span class="user-name">{{ row.nickName || '未知用户' }}</span>
                <el-tooltip :content="row._openid" placement="top" :show-after="400">
                  <span class="user-id">{{ maskOpenId(row._openid) }}</span>
                </el-tooltip>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="手机号" width="148">
          <template #default="{ row }">
            <span v-if="row.phoneNumber" class="mono-text">{{ maskPhone(row.phoneNumber) }}</span>
            <span v-else class="empty-val">未绑定</span>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag
              :type="row.status === 'active' ? 'success' : 'danger'"
              size="small"
              round
              effect="light"
            >{{ row.status === 'active' ? '正常' : '禁用' }}</el-tag>
          </template>
        </el-table-column>

        <el-table-column label="注册时间" width="162" class-name="hide-on-mobile">
          <template #default="{ row }">
            <span class="time-val">{{ formatTime(row.createTime) }}</span>
          </template>
        </el-table-column>

        <el-table-column label="最后登录" width="162" class-name="hide-on-mobile">
          <template #default="{ row }">
            <span class="time-val">{{ formatTime(row.lastLoginTime) }}</span>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @change="loadData"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { Search } from '@element-plus/icons-vue';
import { cloudRequest } from '@/utils/cloud';
import { formatTime, maskOpenId, maskPhone } from '@/utils/format';

const loading = ref(false);
const tableData = ref([]);
const total = ref(0);

const query = reactive({ page: 1, pageSize: 20, keyword: '', status: '' });

const loadData = async () => {
  loading.value = true;
  try {
    const res = await cloudRequest('user-auth', { action: 'list', ...query });
    tableData.value = res.data?.list || [];
    total.value = res.data?.total || 0;
  } catch (err) {
    ElMessage.error(err.message || '加载失败');
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => { query.page = 1; loadData(); };
const handleReset = () => { query.keyword = ''; query.status = ''; query.page = 1; loadData(); };

onMounted(loadData);
</script>

<style scoped>
.page-header-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 20px;
}

.header-stat {
  display: flex;
  align-items: baseline;
  gap: 4px;
  padding: 6px 16px;
  background: var(--primary-light);
  border: 1px solid rgba(37,99,235,0.12);
  border-radius: 999px;
}

.stat-num { font-size: 20px; font-weight: 700; color: var(--primary); line-height: 1; }
.stat-unit { font-size: 12px; color: var(--primary); opacity: 0.7; font-weight: 500; }

/* User cell */
.user-cell { display: flex; align-items: center; gap: 10px; }

.user-avatar {
  flex-shrink: 0;
  border: 2px solid var(--border-light);
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
}

.user-meta { display: flex; flex-direction: column; gap: 1px; min-width: 0; }

.user-name {
  font-size: 13px; font-weight: 600; color: var(--text-primary);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

.user-id {
  font-family: 'SF Mono', 'Fira Code', monospace;
  font-size: 11px; color: var(--text-tertiary);
  cursor: pointer; transition: color var(--transition);
  white-space: nowrap;
}
.user-id:hover { color: var(--primary); }

/* Values */
.mono-text { font-size: 13px; color: var(--text-primary); font-variant-numeric: tabular-nums; letter-spacing: 0.3px; }
.empty-val { font-size: 12px; color: var(--text-placeholder); }
.time-val { font-size: 12px; color: var(--text-tertiary); font-variant-numeric: tabular-nums; }
.row-no { font-size: 12px; color: var(--text-tertiary); }
</style>
