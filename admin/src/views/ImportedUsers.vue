<template>
  <div class="page-wrap">

    <!-- Page Header -->
    <div class="page-header">
      <div class="page-header-left">
        <h2 class="page-title">导入用户</h2>
        <p class="page-desc">批量导入或手动维护的用户资料</p>
      </div>
      <div class="page-header-right">
        <div class="total-badge">
          <span class="total-label">共</span>
          <span class="total-count">{{ total }}</span>
          <span class="total-label">条记录</span>
        </div>
      </div>
    </div>

    <!-- Toolbar Card -->
    <el-card shadow="never" class="toolbar-card">
      <div class="toolbar">
        <!-- Search Group -->
        <div class="search-group">
          <el-input
            v-model="query.keyword"
            placeholder="搜索姓名"
            clearable
            style="width: 200px;"
            @clear="handleSearch"
            @keyup.enter="handleSearch"
          >
            <template #prefix>
              <el-icon class="input-icon"><Search /></el-icon>
            </template>
          </el-input>

          <el-input
            v-model="query.department"
            placeholder="部门 / 班级"
            clearable
            style="width: 160px;"
            @clear="handleSearch"
            @keyup.enter="handleSearch"
          >
            <template #prefix>
              <el-icon class="input-icon"><OfficeBuilding /></el-icon>
            </template>
          </el-input>

          <el-select
            v-model="query.status"
            placeholder="全部状态"
            clearable
            style="width: 126px;"
          >
            <el-option label="启用" value="active">
              <span class="select-option-dot active-dot"></span>启用
            </el-option>
            <el-option label="禁用" value="disabled">
              <span class="select-option-dot disabled-dot"></span>禁用
            </el-option>
          </el-select>

          <el-button type="primary" :icon="Search" @click="handleSearch">搜索</el-button>
        </div>

        <!-- Action Group -->
        <div class="action-group">
          <el-button type="primary" :icon="Plus" @click="openCreateDialog">新增用户</el-button>

          <el-upload
            :show-file-list="false"
            :before-upload="handleExcelUpload"
            accept=".xlsx,.xls"
          >
            <el-button :icon="Upload">导入 Excel</el-button>
          </el-upload>

          <el-button :icon="Download" @click="downloadTemplate">下载模板</el-button>

          <transition name="fade-slide">
            <el-button
              v-if="selectedIds.length > 0"
              type="danger"
              :icon="Delete"
              @click="handleBatchDelete"
            >
              删除选中
              <el-badge :value="selectedIds.length" class="batch-badge" />
            </el-button>
          </transition>
        </div>
      </div>
    </el-card>

    <!-- Data Table -->
    <el-card shadow="never" class="table-card">
      <el-table
        :data="tableData"
        v-loading="loading"
        stripe
        style="width: 100%;"
        @selection-change="handleSelectionChange"
        :header-cell-style="headerCellStyle"
        row-class-name="table-row"
      >
        <el-table-column type="selection" width="48" />
        <el-table-column type="index" label="#" width="60" align="center">
          <template #default="{ $index }">
            <span class="row-index">{{ (query.page - 1) * query.pageSize + $index + 1 }}</span>
          </template>
        </el-table-column>

        <!-- Name -->
        <el-table-column prop="name" label="姓名" min-width="110">
          <template #default="{ row }">
            <span class="name-cell">{{ row.name }}</span>
          </template>
        </el-table-column>

        <!-- Custom ID -->
        <el-table-column prop="customId" label="编号" width="130">
          <template #default="{ row }">
            <span v-if="row.customId" class="id-cell">{{ row.customId }}</span>
            <span v-else class="empty-text">—</span>
          </template>
        </el-table-column>

        <!-- Department -->
        <el-table-column prop="department" label="部门 / 班级" min-width="130">
          <template #default="{ row }">
            <span v-if="row.department">{{ row.department }}</span>
            <span v-else class="empty-text">—</span>
          </template>
        </el-table-column>

        <!-- Status -->
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag
              :type="row.status === 'active' ? 'success' : 'danger'"
              size="small"
              round
              effect="light"
            >{{ row.status === 'active' ? '启用' : '禁用' }}</el-tag>
          </template>
        </el-table-column>

        <!-- Remark -->
        <el-table-column prop="remark" label="备注" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.remark" class="remark-cell">{{ row.remark }}</span>
            <span v-else class="empty-text">—</span>
          </template>
        </el-table-column>

        <!-- Import Time -->
        <el-table-column label="导入时间" width="164">
          <template #default="{ row }">
            <span class="time-cell">{{ formatTime(row.createTime) }}</span>
          </template>
        </el-table-column>

        <!-- Actions -->
        <el-table-column label="操作" width="110" fixed="right" align="center">
          <template #default="{ row }">
            <div class="op-group">
              <el-button link type="primary" size="small" @click="openEditDialog(row)">编辑</el-button>
              <el-button link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <!-- Pagination -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.pageSize"
          :total="total"
          :page-sizes="[20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @change="loadData"
          background
        />
      </div>
    </el-card>

    <!-- Create / Edit Dialog -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑用户' : '新增用户'"
      width="480px"
      :close-on-click-modal="false"
      class="form-dialog"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        class="dialog-form"
      >
        <el-form-item label="姓名" prop="name">
          <el-input v-model="form.name" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item label="编号">
          <el-input v-model="form.customId" placeholder="自定义编号（可选）" />
        </el-form-item>
        <el-form-item label="部门">
          <el-input v-model="form.department" placeholder="部门或班级（可选）" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status" class="status-radio-group">
            <el-radio value="active" class="radio-active">
              <span class="radio-label-dot active-dot-sm"></span>启用
            </el-radio>
            <el-radio value="disabled" class="radio-disabled">
              <span class="radio-label-dot disabled-dot-sm"></span>禁用
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注">
          <el-input
            v-model="form.remark"
            type="textarea"
            :rows="3"
            placeholder="备注信息（可选）"
            resize="none"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="handleSubmit">
            {{ editingId ? '保存更改' : '确认新增' }}
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- Import Result Dialog -->
    <el-dialog
      v-model="importResultVisible"
      title="导入结果"
      width="500px"
      class="result-dialog"
    >
      <div class="import-result-body">
        <el-result
          :icon="importResult.errorCount > 0 ? 'warning' : 'success'"
          :title="importResult.errorCount > 0 ? '导入完成（含失败项）' : '导入成功'"
          :sub-title="importResult.message"
        >
          <template #extra>
            <div v-if="importResult.errorList?.length > 0" class="error-collapse-wrap">
              <el-collapse class="error-collapse">
                <el-collapse-item name="errors">
                  <template #title>
                    <span class="collapse-title">
                      <el-icon style="color: var(--danger); margin-right: 6px;"><Warning /></el-icon>
                      查看 {{ importResult.errorList.length }} 条失败详情
                    </span>
                  </template>
                  <div class="error-list">
                    <div
                      v-for="err in importResult.errorList"
                      :key="err.row"
                      class="error-item"
                    >
                      <span class="error-row">第 {{ err.row }} 行</span>
                      <span class="error-reason">{{ err.reason }}</span>
                    </div>
                  </div>
                </el-collapse-item>
              </el-collapse>
            </div>
          </template>
        </el-result>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="importResultVisible = false">我知道了</el-button>
        </div>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search, Plus, Upload, Download, Delete, Edit, OfficeBuilding, Warning } from '@element-plus/icons-vue';
import * as XLSX from 'xlsx';
import { cloudRequest } from '@/utils/cloud';
import { formatTime } from '@/utils/format';

const loading = ref(false);
const submitting = ref(false);
const tableData = ref([]);
const total = ref(0);
const selectedIds = ref([]);
const dialogVisible = ref(false);
const editingId = ref('');
const importResultVisible = ref(false);
const importResult = ref({});

const query = reactive({ page: 1, pageSize: 20, keyword: '', department: '', status: '' });

const form = reactive({ name: '', customId: '', department: '', status: 'active', remark: '' });
const formRef = ref(null);
const rules = { name: [{ required: true, message: '姓名不能为空', trigger: 'blur' }] };

const headerCellStyle = {
  background: '#F8FAFC',
  color: '#475569',
  fontWeight: '600',
  fontSize: '12px',
  textTransform: 'uppercase',
  letterSpacing: '0.4px',
  borderBottom: '1px solid #E2E8F0',
};

const loadData = async () => {
  loading.value = true;
  try {
    const res = await cloudRequest('import-excel', { action: 'list', ...query });
    tableData.value = res.data?.list || [];
    total.value = res.data?.total || 0;
  } catch (err) {
    ElMessage.error(err.message || '加载失败');
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => { query.page = 1; loadData(); };

const handleSelectionChange = (rows) => {
  selectedIds.value = rows.map(r => r._id);
};

const openCreateDialog = () => {
  editingId.value = '';
  Object.assign(form, { name: '', customId: '', department: '', status: 'active', remark: '' });
  dialogVisible.value = true;
};

const openEditDialog = (row) => {
  editingId.value = row._id;
  Object.assign(form, {
    name: row.name, customId: row.customId || '', department: row.department || '',
    status: row.status, remark: row.remark || '',
  });
  dialogVisible.value = true;
};

const handleSubmit = async () => {
  try { await formRef.value?.validate(); } catch { return; }

  submitting.value = true;
  try {
    const action = editingId.value ? 'update' : 'create';
    const payload = { action, ...form };
    if (editingId.value) payload.id = editingId.value;

    await cloudRequest('import-excel', payload);
    ElMessage.success(editingId.value ? '更新成功' : '新增成功');
    dialogVisible.value = false;
    loadData();
  } catch (err) {
    ElMessage.error(err.message || '操作失败');
  } finally {
    submitting.value = false;
  }
};

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(`确认删除 "${row.name}"？`, '提示', { type: 'warning' });
    await cloudRequest('import-excel', { action: 'delete', id: row._id });
    ElMessage.success('删除成功');
    loadData();
  } catch {}
};

const handleBatchDelete = async () => {
  try {
    await ElMessageBox.confirm(`确认删除选中的 ${selectedIds.value.length} 条记录？`, '提示', { type: 'warning' });
    await cloudRequest('import-excel', { action: 'batchDelete', ids: selectedIds.value });
    ElMessage.success('批量删除成功');
    selectedIds.value = [];
    loadData();
  } catch {}
};

// Excel导入
const handleExcelUpload = async (file) => {
  if (!file.name.match(/\.(xlsx|xls)$/i)) {
    ElMessage.error('请上传 .xlsx 或 .xls 格式文件');
    return false;
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.error('文件大小不能超过5MB');
    return false;
  }

  // 上传到云存储
  const loading = ElMessage({ message: '正在上传文件...', type: 'info', duration: 0 });
  try {
    // 前端解析Excel并直接发送数据（避免云存储权限问题）
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

    if (rows.length < 2) {
      ElMessage.error('Excel文件为空');
      return false;
    }

    // 发送到云函数处理（传递JSON数据而非文件）
    const res = await cloudRequest('import-excel', {
      action: 'importData',
      rows,
    });

    importResult.value = res.data;
    importResultVisible.value = true;
    loadData();
  } catch (err) {
    ElMessage.error(err.message || '导入失败');
  } finally {
    loading.close();
  }
  return false; // 阻止默认上传
};

// 下载模板
const downloadTemplate = () => {
  const data = [
    ['姓名', '编号', '部门', '备注'],
    ['张三', 'EMP001', '技术部', '示例数据'],
    ['李四', 'EMP002', '产品部', ''],
  ];
  const ws = XLSX.utils.aoa_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '用户模板');
  XLSX.writeFile(wb, '用户导入模板.xlsx');
};

onMounted(loadData);
</script>

<style scoped>
/* ── Page Header ── */
.page-wrap {
  max-width: 1200px;
}

.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 24px;
}

.page-header-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

/* total badge */
.total-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 14px;
  background: var(--primary-light);
  border-radius: 999px;
  border: 1px solid rgba(37, 99, 235, 0.15);
  margin-top: 4px;
}

.total-label {
  font-size: 12px;
  color: var(--primary);
  font-weight: 500;
}

.total-count {
  font-size: 15px;
  font-weight: 700;
  color: var(--primary);
  line-height: 1;
}

/* ── Toolbar ── */
.input-icon {
  color: var(--text-tertiary);
  font-size: 14px;
}

/* Select option dot indicator */
.select-option-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  margin-right: 7px;
  vertical-align: middle;
}

.active-dot { background: #10B981; }
.disabled-dot { background: #EF4444; }

/* Batch delete badge */
.batch-badge {
  margin-left: 6px;
}
.batch-badge :deep(.el-badge__content) {
  background: rgba(255, 255, 255, 0.35) !important;
  border: none !important;
  color: #fff !important;
  font-weight: 700;
  font-size: 11px;
  padding: 0 5px;
  min-width: 18px;
  height: 16px;
  line-height: 16px;
  border-radius: 8px;
}

/* Fade-slide transition for batch delete button */
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateX(8px);
}

/* ── Table Card ── */
.table-card {
  margin-top: 0;
}

.row-index {
  font-size: 12px;
  color: var(--text-tertiary);
  font-weight: 500;
}

/* Name — bold */
.name-cell {
  font-weight: 600;
  color: var(--text-primary);
}

/* Custom ID — monospace grey */
.id-cell {
  font-family: 'JetBrains Mono', 'Fira Code', 'Courier New', monospace;
  font-size: 12px;
  color: var(--text-secondary);
  background: var(--border-light);
  padding: 2px 7px;
  border-radius: 4px;
  letter-spacing: 0.3px;
}

.remark-cell {
  color: var(--text-secondary);
  font-size: 13px;
}

.time-cell {
  font-size: 12px;
  color: var(--text-tertiary);
  font-variant-numeric: tabular-nums;
}

.empty-text {
  color: var(--text-placeholder);
  font-size: 13px;
}

/* Row operation buttons */
.op-group {
  display: flex;
  align-items: center;
  gap: 4px;
  justify-content: center;
}

/* ── Dialogs ── */
.dialog-form {
  padding: 0 4px;
}

.status-radio-group {
  display: flex;
  gap: 20px;
}

.radio-label-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  margin-right: 5px;
  vertical-align: middle;
}
.active-dot-sm  { background: #10B981; }
.disabled-dot-sm { background: #EF4444; }

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

/* Import result dialog */
.import-result-body {
  padding: 0;
}

.error-collapse-wrap {
  width: 100%;
  margin-top: 4px;
}

.error-collapse {
  border: 1px solid var(--border) !important;
  border-radius: var(--radius) !important;
  overflow: hidden;
}

.error-collapse :deep(.el-collapse-item__header) {
  padding: 0 14px;
  font-size: 13px;
  background: var(--bg-hover);
  border-bottom: 1px solid var(--border-light);
}

.error-collapse :deep(.el-collapse-item__content) {
  padding: 0;
}

.collapse-title {
  display: flex;
  align-items: center;
  font-weight: 500;
  color: var(--text-secondary);
}

.error-list {
  max-height: 220px;
  overflow-y: auto;
  padding: 8px 0;
}

.error-item {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 6px 14px;
  font-size: 13px;
  border-bottom: 1px solid var(--border-light);
}

.error-item:last-child {
  border-bottom: none;
}

.error-row {
  font-weight: 600;
  color: var(--danger);
  white-space: nowrap;
  flex-shrink: 0;
  font-size: 12px;
  background: var(--danger-light);
  padding: 1px 7px;
  border-radius: 4px;
}

.error-reason {
  color: var(--text-secondary);
  line-height: 1.5;
}
</style>
