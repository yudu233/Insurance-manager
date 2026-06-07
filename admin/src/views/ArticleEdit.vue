<template>
  <div class="edit-page" v-loading="pageLoading">

    <!-- 页头 -->
    <div class="page-header-bar">
      <button class="back-btn" @click="$router.back()">
        <el-icon><ArrowLeft /></el-icon>
        <span>返回</span>
      </button>
      <div class="header-divider" />
      <h1 class="header-title">{{ isEdit ? '编辑文章' : '新建文章' }}</h1>
    </div>

    <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
      <el-row :gutter="20">

        <!-- 左侧：编辑区 -->
        <el-col :xs="24" :md="17">
          <el-card shadow="never" class="main-card">
            <el-form-item prop="title" class="title-item">
              <el-input
                v-model="form.title"
                placeholder="请输入文章标题…"
                maxlength="200"
                show-word-limit
                size="large"
                class="title-input"
              />
            </el-form-item>

            <el-form-item prop="content" class="editor-item">
              <div class="editor-wrapper">
                <Toolbar
                  :editor="editorRef"
                  :defaultConfig="toolbarConfig"
                  mode="default"
                  class="editor-toolbar"
                />
                <Editor
                  v-model="form.content"
                  :defaultConfig="editorConfig"
                  mode="default"
                  @onCreated="handleCreated"
                  class="editor-body"
                />
              </div>
            </el-form-item>
          </el-card>
        </el-col>

        <!-- 右侧：设置 + 操作（合并为一个卡片） -->
        <el-col :xs="24" :md="7">
          <el-card shadow="never" class="side-card">

            <!-- 发布操作区 -->
            <div class="side-section">
              <div class="side-section-title">发布</div>
              <div class="publish-status-group">
                <div
                  v-for="opt in statusOptions"
                  :key="opt.value"
                  class="status-opt"
                  :class="{ active: form.status === opt.value }"
                  @click="form.status = opt.value"
                >
                  <span class="status-opt-dot" :class="opt.dotClass" />
                  <span class="status-opt-label">{{ opt.label }}</span>
                  <span class="status-opt-check" v-if="form.status === opt.value">
                    <el-icon><Check /></el-icon>
                  </span>
                </div>
              </div>
              <el-button
                type="primary"
                :loading="submitting"
                :icon="submitting ? undefined : Check"
                @click="handleSubmit"
                class="save-btn"
              >
                {{ submitting ? '保存中…' : (isEdit ? '保存修改' : '创建文章') }}
              </el-button>
              <el-button :icon="View" @click="handlePreview" class="preview-btn">
                预览文章
              </el-button>
            </div>

            <div class="side-divider" />

            <!-- 文章属性 -->
            <div class="side-section">
              <div class="side-section-title">属性</div>

              <el-form-item label="文章类型" prop="type" class="side-form-item">
                <el-select v-model="form.type" placeholder="选择类型" style="width:100%">
                  <el-option label="用户协议" value="agreement" />
                  <el-option label="隐私政策" value="privacy" />
                  <el-option label="其他协议" value="other" />
                </el-select>
              </el-form-item>

              <el-form-item label="排序序号" class="side-form-item">
                <el-input-number
                  v-model="form.sortOrder"
                  :min="1" :max="999"
                  style="width:100%"
                />
                <div class="field-tip">数值越小越靠前</div>
              </el-form-item>
            </div>

          </el-card>
        </el-col>

      </el-row>
    </el-form>

    <!-- 预览弹窗 -->
    <el-dialog v-model="previewVisible" title="文章预览" width="700px" :close-on-click-modal="true">
      <div class="preview-container">
        <h1 class="preview-title">{{ form.title || '（无标题）' }}</h1>
        <div class="preview-meta" v-if="form.type">
          <el-tag size="small" type="primary" round effect="light">
            {{ { agreement: '用户协议', privacy: '隐私政策', other: '其他协议' }[form.type] }}
          </el-tag>
          <el-tag size="small" :type="form.status === 'published' ? 'success' : 'info'" round effect="light">
            {{ form.status === 'published' ? '已发布' : '草稿' }}
          </el-tag>
        </div>
        <el-divider style="margin: 16px 0;" />
        <div class="preview-content" v-html="form.content" />
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onBeforeUnmount, shallowRef, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { View, Check, ArrowLeft } from '@element-plus/icons-vue';
import { Editor, Toolbar } from '@wangeditor/editor-for-vue';
import '@wangeditor/editor/dist/css/style.css';
import { cloudRequest } from '@/utils/cloud';

const route  = useRoute();
const router = useRouter();

const articleId = route.params.id;
const isEdit    = computed(() => !!articleId);

const formRef        = ref(null);
const pageLoading    = ref(false);
const submitting     = ref(false);
const previewVisible = ref(false);

const editorRef    = shallowRef(null);
const toolbarConfig = {};
const editorConfig  = { placeholder: '请输入协议内容...', MENU_CONF: {} };

const form = reactive({
  title: '', content: '', type: 'agreement', status: 'published', sortOrder: 99,
});

const rules = {
  title:   [{ required: true, message: '请输入文章标题', trigger: 'blur' }],
  content: [{ required: true, message: '请输入文章内容', trigger: 'change' }],
  type:    [{ required: true, message: '请选择文章类型', trigger: 'change' }],
};

const statusOptions = [
  { value: 'published', label: '立即发布', dotClass: 'dot-published' },
  { value: 'draft',     label: '保存草稿', dotClass: 'dot-draft'     },
];

const handleCreated = (editor) => { editorRef.value = editor; };

const loadArticle = async () => {
  if (!articleId) return;
  pageLoading.value = true;
  try {
    const res     = await cloudRequest('article-manage', { action: 'detail', id: articleId });
    const article = res.data?.article;
    if (article) {
      Object.assign(form, {
        title:     article.title,
        content:   article.content,
        type:      article.type,
        status:    article.status,
        sortOrder: article.sortOrder || 99,
      });
    }
  } catch {
    ElMessage.error('加载文章失败');
    router.back();
  } finally {
    pageLoading.value = false;
  }
};

const handleSubmit = async () => {
  try { await formRef.value?.validate(); } catch { return; }
  submitting.value = true;
  try {
    const payload = { action: isEdit.value ? 'update' : 'create', ...form };
    if (isEdit.value) payload.id = articleId;
    await cloudRequest('article-manage', payload);
    ElMessage.success(isEdit.value ? '修改成功' : '创建成功');
    router.push('/articles');
  } catch (err) {
    ElMessage.error(err.message || '操作失败');
  } finally {
    submitting.value = false;
  }
};

const handlePreview = () => { previewVisible.value = true; };

onMounted(loadArticle);
onBeforeUnmount(() => { editorRef.value?.destroy(); });
</script>

<style scoped>
/* ── 页面容器 ── */
.edit-page { max-width: 1280px; }

/* ── 页头 ── */
.page-header-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border-light);
}

.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: none;
  background: transparent;
  padding: 5px 8px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  color: var(--text-tertiary);
  font-size: 13px;
  font-weight: 500;
  transition: background var(--transition), color var(--transition);
  white-space: nowrap;
}

.back-btn:hover {
  background: var(--bg-hover);
  color: var(--text-secondary);
}

.back-btn .el-icon { font-size: 14px; }

.header-divider {
  width: 1px;
  height: 18px;
  background: var(--border);
  flex-shrink: 0;
}

.header-title {
  font-size: 17px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.3px;
  margin: 0;
}

/* ── 主编辑区 ── */
.main-card { margin-bottom: 0; }

.title-item {
  margin-bottom: 16px;
}

.title-item :deep(.el-form-item__content) { display: block; }

.title-input :deep(.el-input__wrapper) {
  border-radius: var(--radius-sm) !important;
  box-shadow: 0 0 0 1px var(--border) !important;
  padding: 0 16px !important;
}

.title-input :deep(.el-input__inner) {
  font-size: 20px !important;
  font-weight: 600 !important;
  color: var(--text-primary) !important;
  height: 52px !important;
  letter-spacing: -0.3px;
}

.title-input :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 2px rgba(37,99,235,0.2) !important;
}

.editor-item { margin-bottom: 0; }
.editor-item :deep(.el-form-item__content) { display: block; line-height: 1; }

/* ── wangEditor ── */
.editor-wrapper {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
  transition: border-color var(--transition), box-shadow var(--transition);
}

.editor-wrapper:focus-within {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(37,99,235,0.1);
}

.editor-toolbar {
  border-bottom: 1px solid var(--border-light) !important;
  background: var(--bg-hover) !important;
}

.editor-toolbar :deep(.w-e-toolbar) {
  background: transparent !important;
  border-bottom: none !important;
  padding: 6px 8px !important;
}

.editor-body { height: 520px; overflow-y: hidden; }
.editor-body :deep(.w-e-text-container) { background: var(--bg-card) !important; }
.editor-body :deep(.w-e-text-placeholder) {
  color: var(--text-placeholder) !important;
  top: 16px !important;
  left: 16px !important;
}

/* ── 右侧卡片 ── */
.side-card { padding: 0; }
.side-card :deep(.el-card__body) { padding: 0 !important; }

.side-section { padding: 20px; }
.side-divider  { height: 1px; background: var(--border-light); }

.side-section-title {
  font-size: 11px;
  font-weight: 700;
  color: var(--text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.8px;
  margin-bottom: 14px;
}

/* 发布状态选项 */
.publish-status-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 14px;
}

.status-opt {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 9px 12px;
  border: 1.5px solid var(--border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: border-color var(--transition), background var(--transition);
  background: var(--bg-hover);
}

.status-opt:hover {
  border-color: #93C5FD;
  background: #F8FBFF;
}

.status-opt.active {
  border-color: var(--primary);
  background: var(--primary-light);
}

.status-opt-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.dot-published {
  background: var(--success);
  box-shadow: 0 0 0 2.5px rgba(16,185,129,0.2);
}

.dot-draft { background: var(--text-placeholder); }

.status-opt-label {
  flex: 1;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
}

.status-opt.active .status-opt-label { color: var(--primary); }

.status-opt-check {
  font-size: 13px;
  color: var(--primary);
  display: flex;
  align-items: center;
}

/* 操作按钮 */
.save-btn {
  width: 100%;
  height: 38px !important;
  font-size: 13.5px !important;
  font-weight: 600 !important;
  letter-spacing: 0.2px;
  margin-bottom: 8px;
}

.preview-btn {
  width: 100%;
  height: 34px !important;
  font-size: 13px !important;
  color: var(--text-secondary) !important;
  border-color: var(--border) !important;
  background: var(--bg-hover) !important;
  margin-left: 0 !important;
}

.preview-btn:hover {
  color: var(--primary) !important;
  border-color: rgba(37,99,235,0.35) !important;
  background: var(--primary-light) !important;
  box-shadow: none !important;
  transform: none !important;
}

/* 属性区表单 */
.side-form-item { margin-bottom: 14px; }
.side-form-item:last-child { margin-bottom: 0; }

.side-form-item :deep(.el-form-item__label) {
  font-size: 12px !important;
  padding-bottom: 5px !important;
  line-height: 1 !important;
}

.field-tip {
  font-size: 11px;
  color: var(--text-tertiary);
  margin-top: 5px;
}

/* ── 预览弹窗 ── */
.preview-container { padding: 4px 0; }

.preview-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.35;
  letter-spacing: -0.4px;
  margin-bottom: 10px;
}

.preview-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.preview-content {
  font-size: 15px;
  line-height: 1.85;
  color: var(--text-secondary);
  max-height: 55vh;
  overflow-y: auto;
  padding-right: 4px;
}

.preview-content :deep(h1),
.preview-content :deep(h2),
.preview-content :deep(h3) { color: var(--text-primary); font-weight: 700; margin: 18px 0 10px; }
.preview-content :deep(p)  { margin-bottom: 10px; }
.preview-content :deep(a)  { color: var(--primary); text-decoration: none; }
.preview-content :deep(ul),
.preview-content :deep(ol) { padding-left: 20px; margin-bottom: 10px; }
</style>
