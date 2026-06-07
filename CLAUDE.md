# CLAUDE.md

## 项目概述

基于微信云开发的保险用户管理系统。两个前端（微信小程序 + Vue 3 管理后台），后端全部由微信云函数承载。

**文档索引（任务执行前必读相关文档）**

| 文档 | 用途 |
|---|---|
| [doc/PRD.md](doc/PRD.md) | 功能需求与产品定义 |
| [doc/技术方案.md](doc/技术方案.md) | 架构设计、认证流程、安全规范 |
| [doc/数据库设计.md](doc/数据库设计.md) | 集合字段、索引、安全规则 |
| [doc/API文档.md](doc/API文档.md) | 所有云函数 action 的请求/响应规范 |
| [doc/PROGRESS.md](doc/PROGRESS.md) | 切片进度，完成任务后必须更新 |

---

## 开发命令

```bash
# 管理后台
cd admin && npm install
cp .env.example .env.local   # 填入 VITE_CLOUD_ENV、VITE_CLOUD_APP_ID
npm run dev                   # http://localhost:3000
npm run build                 # 产物 → admin/dist/

# 云函数：微信开发者工具 → 右键云函数目录 → "上传并部署：云端安装依赖"
# 小程序：微信开发者工具直接打开，无需本地构建
```

---

## 架构速览

```
miniprogram/     ← 微信原生框架（WXML/WXSS/JS）
cloudfunctions/  ← Node.js 云函数（wx-server-sdk）
admin/           ← Vue 3 + Vite + Element Plus + Pinia
database-rules/  ← 安全规则 JSON（需云控制台手动应用）
doc/             ← 项目文档
```

**数据流**
- 小程序 → 云函数：`wx.cloud.callFunction()`，openid 自动注入
- 管理后台 → 云函数：`@cloudbase/js-sdk` `app.callFunction()`，JWT token 注入请求体 `token` 字段

---

## 开发规范

### 任务执行规则

1. **执行任何功能任务前，先阅读 `doc/` 下的相关文档**（API、数据库设计、技术方案），确保实现与文档一致
2. **任务完成后更新 `doc/PROGRESS.md`**，标记对应 Slice 的任务状态
3. UI 开发使用 `/ui-ux-pro-max` skill 进行美化，不得输出粗糙的原型级界面

### 云函数规范

```js
// 统一分发模式
exports.main = async (event, context) => {
  switch (event.action) { ... }
};
// 统一响应格式
{ code: 0, message: string, data: {} }
```

- 所有输入必须经过净化：普通文本用 `sanitizeText`，URL 用 `sanitizeUrl`，富文本用 `sanitizeHtml`
- 管理端 action 必须验证 JWT token；超管专属 action 额外检查 `role === 'super'`
- 响应中永不返回 `password` 字段

### 管理后台前端规范

- Element Plus 组件和 Vue/Router/Pinia composables **自动导入**，无需手动 `import`
- 调用云函数统一用 `cloudRequest(functionName, { action, ...params })` （`src/utils/cloud.js`）
- 路由守卫已配置，新增需鉴权页面无需额外处理
- 状态管理：管理员会话在 `src/store/auth.js`，勿在组件中直接操作 `localStorage`

### 小程序规范

- 页面跳转：需登录的页面在 `onLoad` 检查 `app.globalData.hasAgreed && app.globalData.userInfo`，否则 `redirectTo` 授权页
- 云调用用 `utils/request.js` 的 `callCloud` / `callCloudSilent`，不直接调用 `wx.cloud.callFunction`

---

## 代码质量检查（每次任务完成后执行）

### 管理后台（Vue 3 + Vite）

```bash
cd admin
npm run build   # 构建无报错是最低要求
```

自检清单：
- [ ] 无 `console.error` 未处理的 Promise rejection
- [ ] `<template>` 中无裸露的 `undefined` / `null` 渲染（用 `?.` 或 `|| '默认值'`）
- [ ] 表单提交有 loading 状态防重复点击
- [ ] 列表页有空状态和加载中状态
- [ ] 危险操作（删除）有二次确认

### 云函数（Node.js）

自检清单：
- [ ] 所有 action 有 token 校验（管理端）
- [ ] 用户输入全部经过 `sanitize*` 净化
- [ ] 查询使用字段投影（`field()`），不返回多余字段
- [ ] 批量操作有数量上限（batchDelete ≤ 100，import ≤ 1000）
- [ ] `try/catch` 包裹主逻辑，统一返回 `{ code: -1, message }` 不抛出异常

### 小程序（WXML/JS）

自检清单：
- [ ] 敏感数据（openid、手机号）展示时已脱敏
- [ ] 网络请求有错误处理（`catch` 或 `callCloudSilent`）
- [ ] 页面跳转前检查登录态

---

## 重要约束

- **管理后台不持有微信 API 密钥**，特权操作必须通过云函数
- **`import-excel` 云函数接收前端预解析的 JSON**，不处理二进制文件
- **`updatePhone` 需企业主体小程序**，个人主体不支持
- **`init-admin` 云函数用完必须删除**（无鉴权保护）
- **生产环境必须替换所有云函数中的默认 `JWT_SECRET`**

---

## 编码行为准则

### 编码前先思考

不做假设，不掩饰困惑，明确权衡：

- 存在多种实现方案时，呈现出来，不默默选择
- 有更简单的方法时，说明并提出异议
- 有不清楚的地方时，暂停并指出困惑点再提问

### 简洁优先

写最少的代码解决问题：

- 不实现超出要求的功能，不为单次使用的代码做抽象
- 不做未被要求的「灵活性」或「可配置性」
- 不为不可能发生的边界情况做错误处理
- 每次改动后问自己：「一位资深工程师会觉得这太复杂了吗？」如果是，简化

### 精准改动

只改必要的部分：

- 不「顺手改进」相邻代码、注释或格式
- 不重构没有问题的代码；保持现有风格
- 发现无关死代码：指出说明，不擅自删除
- 因自己的修改产生的孤立 import / 变量 / 函数：必须一并删除

### 目标驱动执行

多步骤任务先列简要计划，格式：

```
1. [步骤] → 验证：[检查点]
2. [步骤] → 验证：[检查点]
```

单文件修改、明确的 bug fix 等简单任务跳过计划步骤，直接执行。

---
