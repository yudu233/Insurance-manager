<template>
  <div class="page-wrap">
    <!-- Page Header -->
    <div class="page-header-row">
      <div>
        <h2 class="page-title">协议文章</h2>
        <p class="page-desc">管理小程序端展示的用户协议、隐私政策及其他协议文档</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="$router.push('/articles/edit')">新建文章</el-button>
    </div>

    <!-- Toolbar -->
    <el-card shadow="never" class="toolbar-card">
      <div class="toolbar">
        <div class="search-group">
          <el-input
            v-model="query.keyword"
            placeholder="搜索文章标题…"
            clearable
            style="width: 240px;"
            @clear="handleSearch"
            @keyup.enter="handleSearch"
          >
            <template #prefix><el-icon style="color:var(--text-placeholder)"><Search /></el-icon></template>
          </el-input>
          <el-select v-model="query.type" placeholder="文章类型" clearable style="width: 130px;">
            <el-option label="用户协议" value="agreement" />
            <el-option label="隐私政策" value="privacy" />
            <el-option label="其他协议" value="other" />
          </el-select>
          <el-select v-model="query.status" placeholder="发布状态" clearable style="width: 110px;">
            <el-option label="已发布" value="published" />
            <el-option label="草稿" value="draft" />
          </el-select>
          <el-button type="primary" :icon="Search" @click="handleSearch">搜索</el-button>
        </div>
      </div>
    </el-card>

    <!-- Table -->
    <el-card shadow="never">
      <el-table :data="tableData" v-loading="loading" row-key="_id" style="width:100%">
        <!-- Sort -->
        <el-table-column prop="sortOrder" label="排序" width="82" align="center">
          <template #default="{ row }">
            <el-input-number
              v-model="row.sortOrder"
              :min="1" :max="999"
              size="small"
              controls-position="right"
              style="width: 64px;"
              @change="(val) => updateSort(row._id, val)"
            />
          </template>
        </el-table-column>

        <!-- Title -->
        <el-table-column prop="title" label="文章标题" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="article-title">{{ row.title }}</span>
          </template>
        </el-table-column>

        <!-- Type -->
        <el-table-column label="类型" width="108" align="center">
          <template #default="{ row }">
            <el-tag
              :type="{ agreement: 'primary', privacy: 'warning', other: 'info' }[row.type] || 'info'"
              size="small"
              round
              effect="light"
            >{{ articleTypeMap[row.type]?.label || row.type }}</el-tag>
          </template>
        </el-table-column>

        <!-- Status -->
        <el-table-column label="状态" width="86" align="center">
          <template #default="{ row }">
            <el-tag
              :type="row.status === 'published' ? 'success' : 'info'"
              size="small"
              round
              effect="light"
            >{{ row.status === 'published' ? '已发布' : '草稿' }}</el-tag>
          </template>
        </el-table-column>

        <!-- Views -->
        <el-table-column label="浏览" width="80" align="center">
          <template #default="{ row }">
            <span class="view-num">{{ row.viewCount || 0 }}</span>
          </template>
        </el-table-column>

        <!-- Author -->
        <el-table-column prop="author" label="创建人" width="90" align="center">
          <template #default="{ row }">
            <span class="muted-text">{{ row.author || '—' }}</span>
          </template>
        </el-table-column>

        <!-- Update Time -->
        <el-table-column label="更新时间" width="156">
          <template #default="{ row }">
            <span class="time-val">{{ formatTime(row.updateTime || row.createTime) }}</span>
          </template>
        </el-table-column>

        <!-- Actions -->
        <el-table-column label="操作" width="80" fixed="right" align="center">
          <template #default="{ row }">
            <el-dropdown trigger="click" @command="(cmd) => handleCommand(cmd, row)">
              <el-button :icon="MoreFilled" text circle size="small" class="action-more-btn" />
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="preview" :icon="View">预览</el-dropdown-item>
                  <el-dropdown-item command="edit" :icon="Edit">编辑</el-dropdown-item>
                  <el-dropdown-item
                    :command="row.status === 'published' ? 'unpublish' : 'publish'"
                    :icon="row.status === 'published' ? CircleClose : CircleCheck"
                  >{{ row.status === 'published' ? '下架' : '发布' }}</el-dropdown-item>
                  <el-dropdown-item
                    v-if="authStore.isSuper"
                    command="delete"
                    :icon="Delete"
                    divided
                    class="danger-item"
                  >删除</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
        </el-table-column>

        <template #empty>
          <div class="empty-state">
            <el-icon class="empty-icon"><Document /></el-icon>
            <p>暂无协议文章</p>
            <el-button type="primary" size="small" :icon="Plus" @click="$router.push('/articles/edit')">新建文章</el-button>
          </div>
        </template>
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

    <!-- Preview Dialog -->
    <el-dialog
      v-model="previewVisible"
      width="700px"
      class="preview-dialog"
      destroy-on-close
    >
      <template #header>
        <div class="preview-header">
          <span class="preview-title">{{ previewArticle?.title }}</span>
          <el-tag
            v-if="previewArticle?.type"
            :type="{ agreement: 'primary', privacy: 'warning', other: 'info' }[previewArticle.type] || 'info'"
            size="small"
            round
            effect="light"
          >{{ articleTypeMap[previewArticle.type]?.label }}</el-tag>
        </div>
      </template>
      <div class="preview-body" v-html="previewArticle?.content" />
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search, Plus, Edit, Delete, View, Document, MoreFilled, CircleCheck, CircleClose } from '@element-plus/icons-vue';
import { cloudRequest } from '@/utils/cloud';
import { formatTime, articleTypeMap } from '@/utils/format';
import { useAuthStore } from '@/store/auth';

const authStore = useAuthStore();
const loading = ref(false);
const tableData = ref([]);
const total = ref(0);
const previewVisible = ref(false);
const previewArticle = ref(null);

const query = reactive({ page: 1, pageSize: 20, keyword: '', type: '', status: '' });

const loadData = async () => {
  loading.value = true;
  try {
    const res = await cloudRequest('article-manage', { action: 'adminList', ...query });
    tableData.value = res.data?.list || [];
    total.value = res.data?.total || 0;
  } catch (err) {
    ElMessage.error(err.message || '加载失败');
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => { query.page = 1; loadData(); };

const handleCommand = async (cmd, row) => {
  if (cmd === 'preview') {
    try {
      const res = await cloudRequest('article-manage', { action: 'detail', id: row._id });
      previewArticle.value = res.data?.article || row;
    } catch {
      previewArticle.value = row;
    }
    previewVisible.value = true;
    return;
  }
  if (cmd === 'edit') {
    return void router.push(`/articles/edit/${row._id}`);
  }
  if (cmd === 'publish' || cmd === 'unpublish') {
    const newStatus = cmd === 'publish' ? 'published' : 'draft';
    const label = cmd === 'publish' ? '发布' : '下架';
    try {
      await ElMessageBox.confirm(`确认${label}文章"${row.title}"？`, '提示', { type: 'warning' });
      await cloudRequest('article-manage', { action: 'update', id: row._id, status: newStatus });
      ElMessage.success(`${label}成功`);
      row.status = newStatus;
    } catch {}
    return;
  }
  if (cmd === 'delete') {
    try {
      await ElMessageBox.confirm(`确认删除"${row.title}"？此操作不可恢复。`, '警告', { type: 'error' });
      await cloudRequest('article-manage', { action: 'delete', id: row._id });
      ElMessage.success('删除成功');
      loadData();
    } catch {}
  }
};

const updateSort = async (id, sortOrder) => {
  try {
    await cloudRequest('article-manage', { action: 'updateSort', sortList: [{ id, sortOrder }] });
  } catch {
    ElMessage.error('排序更新失败');
  }
};

import { useRouter } from 'vue-router';
const router = useRouter();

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

.article-title {
  font-weight: 600;
  font-size: 13px;
  color: var(--text-primary);
}

.view-num {
  font-size: 13px;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.muted-text {
  font-size: 12px;
  color: var(--text-secondary);
}

.time-val {
  font-size: 12px;
  color: var(--text-tertiary);
  font-variant-numeric: tabular-nums;
}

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
:deep(.danger-item) {
  color: var(--danger) !important;
}
:deep(.danger-item:hover) {
  background: var(--danger-light) !important;
}

/* Empty state */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 48px 0;
  color: var(--text-tertiary);
}
.empty-icon { font-size: 40px; color: var(--text-placeholder); }
.empty-state p { font-size: 14px; margin: 0; }

/* Preview dialog */
.preview-header {
  display: flex;
  align-items: center;
  gap: 10px;
}
.preview-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.preview-body {
  line-height: 1.85;
  font-size: 14px;
  color: var(--text-primary);
  max-height: 60vh;
  overflow-y: auto;
}
.preview-body :deep(h1),
.preview-body :deep(h2),
.preview-body :deep(h3) { color: var(--text-primary); font-weight: 700; margin: 16px 0 8px; }
.preview-body :deep(p) { margin-bottom: 10px; color: var(--text-secondary); }
.preview-body :deep(ul),
.preview-body :deep(ol) { padding-left: 20px; margin-bottom: 10px; color: var(--text-secondary); }
.preview-body :deep(a) { color: var(--primary); text-decoration: none; }
</style>
