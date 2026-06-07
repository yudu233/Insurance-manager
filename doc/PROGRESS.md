# 保险用户管理系统 开发进度

> 维护方式：每次对话完成任务后由 Claude 更新。
> 最后更新：2026-05-15 | 代码规范清理：删除死代码、废弃 API、重复逻辑

---

## 整体切片进度

| 切片 | 功能 | 状态 | 验证标准 |
|------|------|------|---------|
| Slice 0 | 基础设施 & 云环境初始化 | ✅ 已完成 | 云函数可部署，数据库集合已创建，安全规则已配置 |
| Slice 1 | 小程序：授权登录 & 个人中心 | ✅ 已完成 | 隐私弹窗流程、登录写库、个人中心脱敏展示 |
| Slice 2 | 小程序：协议详情页 | ✅ 已完成 | 富文本渲染、浏览量 +1、分享 |
| Slice 3 | 云函数：user-auth | ✅ 已完成 | login / updatePhone / getUserInfo / list / count |
| Slice 4 | 云函数：agreement-check | ✅ 已完成 | check / record / getStats（已补 JWT 鉴权） |
| Slice 5 | 云函数：article-manage | ✅ 已完成 | list / detail / create / update / delete / updateSort |
| Slice 6 | 云函数：import-excel | ✅ 已完成 | importData（接收 rows JSON）/ list（department 模糊匹配）/ create / update / delete / batchDelete |
| Slice 7 | 云函数：admin-login | ✅ 已完成 | login / verify / changePassword / createAdmin / updateAdmin（后端防自禁）/ deleteAdmin / listAdmins（parseInt 修复） |
| Slice 8 | 管理后台：基础设施 & 登录 | ✅ 已完成 | CloudBase Web SDK 初始化、双 Token 登录、路由守卫 |
| Slice 9 | 管理后台：仪表盘 | ✅ 已完成 | 4 项统计卡片、快捷入口、系统信息面板（loginTime 显示真实登录时间） |
| Slice 10 | 管理后台：微信用户管理 | ✅ 已完成 | 只读列表、搜索、分页 |
| Slice 11 | 管理后台：导入用户管理 | ✅ 已完成 | CRUD、Excel 导入（端到端可用）、批量删除、下载模板 |
| Slice 12 | 管理后台：协议文章管理 | ✅ 已完成 | 富文本编辑、发布/下架、排序、预览（无冗余请求）、删除（超管） |
| Slice 13 | 管理后台：管理员管理 | ✅ 已完成 | CRUD（超管专属）、禁用/启用、搜索 |
| Slice 14 | Bug 修复 & 安全加固 | ✅ 已完成 | 所有问题已修复，见下方详情 |

**状态图例：** ⬜ 未开始 · 🔵 进行中 · ✅ 已完成 · ⚠️ 存在问题 · ⏸️ 已推迟 · 🔴 阻塞

---

## 切片依赖关系

```
Slice 0（云环境基础设施）
  ↓
Slice 3（user-auth）─────────── Slice 1（小程序登录/个人中心）
Slice 4（agreement-check）────── Slice 1（小程序登录/个人中心）
Slice 5（article-manage）──┬──── Slice 1（小程序个人中心）
                           └──── Slice 2（小程序协议详情）
Slice 6（import-excel）─────────  Slice 11（管理后台导入用户）
Slice 7（admin-login）──────────  Slice 8（管理后台登录）
                                    ↓
                          Slice 9（仪表盘）
                          Slice 10（微信用户管理）
                          Slice 11（导入用户管理）
                          Slice 12（文章管理）
                          Slice 13（管理员管理）
                                    ↓
                          Slice 14（Bug 修复 & 安全加固）
```

---

## Slice 0：基础设施 & 云环境初始化

| 任务 | 状态 | 备注 |
|------|------|------|
| 微信云开发环境创建 | ✅ | 获取 ENV_ID |
| 小程序 AppID 配置 | ✅ | `miniprogram/project.config.json` |
| 云函数目录结构 | ✅ | 5 个云函数各自独立 Node.js 包 |
| 数据库集合创建 | ✅ | users / admins / imported_users / articles / user_agreements |
| 数据库安全规则配置 | ✅ | 需在云控制台各集合手动粘贴 `database-rules/` 中的规则 |
| 超管账号初始化 | ✅ | 通过 `init-admin` 云函数执行后删除 |
| 管理后台环境变量 | ✅ | `admin/.env.local`，填入 `VITE_CLOUD_ENV`、`VITE_CLOUD_APP_ID` |
| 云函数环境变量 | ✅ | `JWT_SECRET`、`TCB_SECRET_ID`、`TCB_SECRET_KEY`、`TCB_ENV_ID` |

---

## Slice 1：小程序 — 授权登录 & 个人中心

| 任务 | 状态 | 备注 |
|------|------|------|
| `pages/privacy-popup/index` 隐私弹窗页 | ✅ | 动态加载协议列表，同意后调用 `user-auth.login` |
| `wx.login` + `wx.getUserProfile` 流程 | ✅ | 拒绝头像昵称时使用默认值 |
| 协议同意状态写入 `globalData` | ✅ | `app.setAgreed(true)` |
| `pages/index/index` 个人中心页 | ✅ | 用户卡片、信息列表、协议入口、退出登录 |
| OpenID 脱敏展示 | ✅ | 首 6 位 + `****` + 末 4 位 |
| 手机号脱敏展示 | ✅ | `138****5678` 格式，未绑定显示"未绑定" |
| 退出登录逻辑 | ✅ | 清空 `globalData` + `clearStorageSync` + 跳回授权页 |
| 头像点击预览 | ✅ | `wx.previewImage` |
| `onShow` 刷新用户信息 | ✅ | 每次显示时重新 `initPage` |
| 头像编辑（`open-type="chooseAvatar"`） | ✅ | 临时路径上传云存储 → 保存 `cloud://` fileID；展示时 `getTempFileURL` 转 HTTPS |
| 昵称编辑（底部弹层 + `type="nickname"` input） | ✅ | 调用 `user-auth.updateProfile`，本地同步 `globalData` |
| `user-auth` 新增 `updateProfile` action | ✅ | 支持更新 `nickName` / `avatarUrl`，`sanitizeText` / `sanitizeUrl` 净化 |

---

## Slice 2：小程序 — 协议详情页

| 任务 | 状态 | 备注 |
|------|------|------|
| `pages/agreement/detail` 详情页 | ✅ | 根据 `id` 参数加载文章 |
| 富文本内容渲染 | ✅ | 微信原生 `rich-text` 或 `web-view` |
| 导航栏标题动态设置 | ✅ | `wx.setNavigationBarTitle` |
| 文章不存在/已下架处理 | ✅ | 展示错误提示 |
| 微信分享支持 | ✅ | `onShareAppMessage` 返回标题 + 路径 |

---

## Slice 3：云函数 — user-auth

| action | 状态 | 备注 |
|--------|------|------|
| `login` | ✅ | 新用户注册 + 老用户更新，写 `user_agreements` |
| `updatePhone` | ✅ | 企业主体专用，调用 `cloud.openapi.phonenumber.getPhoneNumber` |
| `getUserInfo` | ✅ | 按 openid 查询，不含敏感字段 |
| `list`（管理端） | ✅ | 分页、关键词搜索、状态筛选，需 JWT token |
| `count`（管理端） | ✅ | 返回用户总数，需 JWT token |
| XSS 净化（`sanitizeText` / `sanitizeUrl`） | ✅ | |
| `recordAgreement` 内部函数 | ✅ | 串行写入 `user_agreements` |

---

## Slice 4：云函数 — agreement-check

| action | 状态 | 备注 |
|--------|------|------|
| `check` | ✅ | 检查 `agreedProtocol`，检测协议更新（`updateTime > agreedTime`） |
| `record` | ✅ | 更新 `users.agreedProtocol` + 写 `user_agreements` |
| `getStats` | ⚠️ | 无鉴权，Slice 14 补充 token 校验 |

---

## Slice 5：云函数 — article-manage

| action | 状态 | 备注 |
|--------|------|------|
| `list`（小程序，公开） | ✅ | 仅返回 `published`，不含 `content` 字段，支持逗号分隔 type |
| `detail`（小程序/管理端） | ✅ | 含完整 content，异步 `viewCount +1` |
| `adminList`（管理端） | ✅ | 含草稿，支持关键词/类型/状态筛选，需 JWT |
| `create` | ✅ | 需 JWT，sanitizeHtml 过滤危险标签 |
| `update` | ✅ | 需 JWT，字段白名单更新 |
| `delete` | ✅ | 仅超管（`role === 'super'`） |
| `updateSort` | ✅ | 批量更新最多 50 条，需 JWT |

---

## Slice 6：云函数 — import-excel

| action | 状态 | 备注 |
|--------|------|------|
| `importData`（前端）/ `import`（云函数） | ⚠️ | **action 名不一致，当前调用必然失败**，Slice 14 统一改为 `importData` |
| `list` | ✅ | 分页、姓名模糊搜索、部门/状态筛选，需 JWT |
| `create` | ✅ | 姓名必填，需 JWT |
| `update` | ✅ | 字段白名单，需 JWT |
| `delete` | ✅ | 单条删除，需 JWT |
| `batchDelete` | ✅ | 最多 100 条，并行删除，需 JWT |
| `getTemplate` | ⚠️ | 云函数中存在但前端未调用，Slice 14 决策是否删除 |
| 表头模糊映射（`buildFieldMap`） | ✅ | 支持中英文别名 |
| 单次导入上限 1000 条 | ✅ | |

---

## Slice 7：云函数 — admin-login

| action | 状态 | 备注 |
|--------|------|------|
| `login` | ✅ | bcrypt 验证，签发 JWT（8h）+ CloudBase ticket |
| `verify` | ✅ | JWT 验证 + 管理员状态检查 |
| `changePassword` | ✅ | 旧密码验证，新密码 6–50 位，bcrypt(cost=12) |
| `createAdmin` | ✅ | 仅超管，检查用户名唯一 |
| `updateAdmin` | ⚠️ | 仅超管；**未阻止管理员禁用自己**，Slice 14 修复 |
| `deleteAdmin` | ✅ | 仅超管，阻止删除自己 |
| `listAdmins` | ✅ | 仅超管，`password` 字段投影排除 |
| `genCustomTicket`（TCB Node SDK） | ✅ | 需配置 `TCB_SECRET_ID` / `TCB_SECRET_KEY` 环境变量 |

---

## Slice 8：管理后台 — 基础设施 & 登录

| 任务 | 状态 | 备注 |
|------|------|------|
| Vite + Vue 3 项目结构 | ✅ | `admin/` 目录 |
| `@cloudbase/js-sdk` 初始化（单例） | ✅ | `src/utils/cloud.js`，`cloudbase.init()` |
| `signInWithTicket` 登录流程 | ✅ | 登录时获取 ticket，初始化 CloudBase 身份 |
| `cloudRequest` 封装 | ✅ | 自动注入 JWT token，捕获 401 跳转登录 |
| Pinia `useAuthStore` | ✅ | token / adminInfo / isLoggedIn / isSuper |
| `src/router/index.js` 路由守卫 | ✅ | 未登录跳 `/login` |
| `src/views/Login.vue` 登录页 | ✅ | 用户名/密码表单，调用 `admin-login.login` |
| `src/components/Layout.vue` 侧边栏布局 | ✅ | 含导航菜单，超管显示"管理员管理"入口 |
| Element Plus 自动导入 | ✅ | `unplugin-vue-components` + `unplugin-auto-import` |

---

## Slice 9：管理后台 — 仪表盘

| 任务 | 状态 | 备注 |
|------|------|------|
| `src/views/Dashboard.vue` | ✅ | |
| 4 项统计卡片（骨架屏） | ✅ | 微信用户数 / 导入用户数 / 文章数 / 管理员数 |
| 管理员数仅超管可见 | ✅ | `authStore.isSuper` 条件判断 |
| 快捷入口 Grid | ✅ | 超管额外显示"管理员"入口 |
| 系统信息面板 | ✅ | 管理员昵称、角色 Tag、登录时间、系统版本 |
| 并行加载（`Promise.allSettled`） | ✅ | 任一接口失败不阻断其他卡片 |

---

## Slice 10：管理后台 — 微信用户管理

| 任务 | 状态 | 备注 |
|------|------|------|
| `src/views/WechatUsers.vue` | ✅ | |
| 分页列表（默认每页 20） | ✅ | 可选 10/20/50 |
| 搜索：昵称/openid 关键词 + 状态 | ✅ | |
| 头像 + 昵称展示 | ✅ | `<el-avatar>` |
| OpenID 脱敏 + hover 显示完整值 | ✅ | `el-tooltip` |
| 手机号脱敏 | ✅ | |
| 只读（无编辑/删除操作） | ✅ | |

---

## Slice 11：管理后台 — 导入用户管理

| 任务 | 状态 | 备注 |
|------|------|------|
| `src/views/ImportedUsers.vue` | ✅ | |
| 分页列表 + 搜索（姓名/部门/状态） | ✅ | |
| 新增/编辑弹窗 | ✅ | 姓名必填校验 |
| 单条删除（二次确认） | ✅ | |
| 多选批量删除 | ✅ | 按钮显示选中数量 |
| Excel 导入（前端解析 → 发 JSON） | ⚠️ | UI 已完成；云函数 action 名 Bug 待 Slice 14 修复后才能真正使用 |
| 导入结果弹窗（成功/失败/错误详情） | ✅ | |
| 下载模板（浏览器端生成） | ✅ | `xlsx.writeFile` |
| 文件大小校验（≤ 5MB） | ✅ | |

---

## Slice 12：管理后台 — 协议文章管理

| 任务 | 状态 | 备注 |
|------|------|------|
| `src/views/Articles.vue` 列表页 | ✅ | |
| `src/views/ArticleEdit.vue` 编辑页 | ✅ | wangEditor 富文本 |
| 搜索（标题/类型/状态） | ✅ | |
| 排序序号内联编辑（实时保存） | ✅ | `el-input-number` + `updateSort` |
| 发布/下架切换 | ✅ | 二次确认 |
| 预览弹窗（富文本渲染） | ✅ | `v-html` |
| 删除（仅超管） | ✅ | `authStore.isSuper` 条件显示 |
| 浏览量展示（`viewCount`） | ✅ | |

---

## Slice 13：管理后台 — 管理员管理

| 任务 | 状态 | 备注 |
|------|------|------|
| `src/views/Admins.vue` | ✅ | 仅超管可访问 |
| 分页列表 + 关键词搜索 | ✅ | |
| 新增管理员弹窗 | ✅ | 用户名唯一，密码至少 6 位 |
| 编辑弹窗（用户名不可改） | ✅ | |
| 禁用/启用（不能操作自己） | ✅ | `:disabled="row._id === currentAdminId"` |
| 删除（不能删除自己） | ✅ | 同上 |
| 角色 Tag 区分（超管/普通） | ✅ | |

---

## Slice 14：Bug 修复 & 安全加固

> 最后更新：2026-05-14 | 全部完成

| # | 位置 | 问题 | 状态 |
|---|------|------|------|
| 1（P0） | `cloudfunctions/user-auth/index.js` | 缺少管理端 `list` / `count` action，微信用户列表和仪表盘统计完全失效 | ✅ 已补充实现 |
| 2（P0） | `cloudfunctions/import-excel/index.js` | switch case 为 `import`，前端传 `importData`；函数体接收 `fileID` 而前端传 `rows` JSON | ✅ 改名+重写函数体 |
| 3（P1） | `cloudfunctions/agreement-check/index.js` `getStats` | 无鉴权，任意请求可查询协议同意统计 | ✅ 补 JWT 校验 |
| 4（P1） | `cloudfunctions/admin-login/index.js` `handleUpdateAdmin` | 后端未阻止超管禁用/降级自己（仅前端 `:disabled` 控制） | ✅ 后端加防自操作检查 |
| 5（P2） | `cloudfunctions/import-excel/index.js` `handleList` | `department` 字段为精确匹配，用户期望模糊搜索 | ✅ 改为 RegExp 模糊匹配 |
| 6（P2） | `cloudfunctions/import-excel/index.js` `handleGetTemplate` | 死代码，前端已在浏览器端生成模板 | ✅ 已删除 |
| 7（P2） | `admin/src/views/Articles.vue` `handlePreview` | 预览时发了两次请求，第一次 adminList 结果未使用 | ✅ 删除冗余请求 |
| 8（P2） | `admin/src/views/Dashboard.vue` `loginTime` | 显示当前时间而非实际登录时间 | ✅ 改为 `adminInfo.lastLoginTime` |
| 9（P3） | `cloudfunctions/admin-login/index.js` `handleListAdmins` | page/pageSize 未 parseInt，字符串传入导致 skip 为 NaN | ✅ 已修复 |
| 10（P3） | 所有管理后台 Vue 页面 | `cloudRequest` 已自动注入 token，各页面又手动传 `token: authStore.token` 造成重复 | ✅ 清理冗余传参 |

### 验收结果

- [x] Excel 导入功能端到端可用（前端解析 → 传 rows JSON → 云函数写库 → 结果弹窗）
- [x] `agreement-check.getStats` 传入有效 JWT 才返回数据
- [x] 超管无法通过 API 禁用/降级自己
- [x] `handleGetTemplate` 死代码已删除
- [x] 微信用户列表和仪表盘统计正常工作
- [x] 仪表盘显示真实登录时间

---

## 已知约束（常设）

| 约束 | 说明 |
|---|---|
| 手机号获取 | 需企业主体小程序，个人主体调用 `updatePhone` 将报错 |
| 云数据库无批量 insert | 协议记录、Excel 导入均采用串行 for 循环写入 |
| `init-admin` 必须删除 | 部署后立即删除，否则任何人均可创建超管 |
| JWT 密钥 | 生产环境必须替换所有云函数中的默认 `JWT_SECRET` |
| TCB 密钥 | `admin-login` 依赖 `TCB_SECRET_ID` / `TCB_SECRET_KEY`，需在云函数控制台配置环境变量 |

---

## 子 Agent 协作流程（每切片通用）

**新会话启动方式：** 说「开始 Slice N」，Claude 读取本文件恢复状态后执行。

**执行规则：**
- 每个 Slice 各阶段全自动执行，无需逐步确认
- 破坏性操作（覆盖已有云函数、批量数据库操作）仍会告知后再执行
- 每个 Slice 完成后自动更新本文件

```
Step 1  读取 PRD + API 文档 + 数据库设计，制定该切片具体任务清单
Step 2  并行处理同层无依赖任务（如多个云函数的独立 action）
Step 3  review 产出，修正问题
Step 4  串行完成有依赖任务（前端组件依赖云函数接口）
Step 5  验收检查（功能自测 + 安全规范自检）
Step 6  更新 PROGRESS.md
```
