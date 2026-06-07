# API 文档
**项目名称**：保险用户管理系统  
**协议**：微信云函数调用（非 HTTP REST，通过 `wx.cloud.callFunction` 或 `app.callFunction` 触发）  
**版本**：v1.0  
**日期**：2026-05-14

---

## 约定

### 调用方式

**小程序端**
```js
wx.cloud.callFunction({ name: '<函数名>', data: { action: '<action>', ...params } })
```

**管理后台**（CloudBase Web SDK）
```js
app.callFunction({ name: '<函数名>', data: { action: '<action>', token: '<jwt>', ...params } })
```

### 统一响应格式

```json
{
  "code": 0,          // 0=成功，非0=失败
  "message": "...",   // 提示文本
  "data": {}          // 业务数据，失败时可能为 null
}
```

### 鉴权说明

- **小程序端接口**：通过 `wx-server-sdk` 自动获取 `openid`，无需传 token
- **管理端接口**：请求体必须携带 `token` 字段（登录时获得的 JWT）
- **超管专属接口**：JWT payload 中 `role === 'super'` 才允许执行

### 错误码

| code | 含义 |
|---|---|
| `0` | 成功 |
| `-1` | 通用错误（见 message 详情） |
| `401` | token 无效或已过期 |

---

## 一、`user-auth`（微信用户认证）

### 1.1 用户登录 / 注册

**action**: `login`  
**调用方**: 小程序  
**鉴权**: 无（openid 由平台自动获取）

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `userInfo` | Object | 否 | `{ avatarUrl, nickName }`，由 `wx.getUserProfile` 获取 |
| `agreedProtocol` | Boolean | 否 | 是否已同意协议，`true` 时写入协议同意记录 |

**响应 data**

| 字段 | 类型 | 说明 |
|---|---|---|
| `userInfo._id` | String | 用户文档 ID |
| `userInfo._openid` | String | 微信 openid |
| `userInfo.nickName` | String | 昵称 |
| `userInfo.avatarUrl` | String | 头像 URL |
| `userInfo.phoneNumber` | String | 手机号（可能为空字符串） |
| `userInfo.createTime` | Date | 注册时间 |
| `userInfo.lastLoginTime` | Date | 本次登录时间 |
| `userInfo.status` | String | `active` / `disabled` |

**示例**
```json
// 请求
{ "action": "login", "userInfo": { "avatarUrl": "https://...", "nickName": "张三" }, "agreedProtocol": true }

// 响应
{ "code": 0, "message": "登录成功", "data": { "userInfo": { "_id": "abc", "_openid": "oXxxx", "nickName": "张三", ... } } }
```

---

### 1.2 更新手机号

**action**: `updatePhone`  
**调用方**: 小程序  
**鉴权**: 无（openid 自动获取）  
**注意**: 需要**企业主体**小程序，个人主体不支持

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `phoneCode` | String | 是 | `wx.getPhoneNumber` 返回的 code |

**响应 data**

| 字段 | 类型 | 说明 |
|---|---|---|
| `phoneNumber` | String | 解密后的手机号 |

---

### 1.3 获取当前用户信息

**action**: `getUserInfo`  
**调用方**: 小程序  
**鉴权**: 无（openid 自动获取）

**请求参数**: 无

**响应 data**: 同 1.1 的 `userInfo` 结构

---

### 1.4 用户列表（管理端）

**action**: `list`  
**调用方**: 管理后台  
**鉴权**: 需要 JWT token

**请求参数**

| 参数 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `token` | String | 是 | — | 管理员 JWT |
| `page` | Number | 否 | 1 | 页码 |
| `pageSize` | Number | 否 | 20 | 每页条数，可选 10/20/50 |
| `keyword` | String | 否 | — | 搜索昵称或 openid（模糊匹配） |
| `status` | String | 否 | — | `active` / `disabled` |

**响应 data**

| 字段 | 类型 | 说明 |
|---|---|---|
| `list` | Array | 用户对象数组（不含敏感字段） |
| `total` | Number | 总条数 |
| `page` | Number | 当前页码 |
| `pageSize` | Number | 每页条数 |

---

### 1.5 用户总数统计（管理端）

**action**: `count`  
**调用方**: 管理后台（仪表盘）  
**鉴权**: 需要 JWT token

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `token` | String | 是 | 管理员 JWT |

**响应 data**

| 字段 | 类型 | 说明 |
|---|---|---|
| `total` | Number | 微信用户总数 |

---

## 二、`admin-login`（管理员认证）

### 2.1 管理员登录

**action**: `login`  
**调用方**: 管理后台  
**鉴权**: 无

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `username` | String | 是 | 登录账号 |
| `password` | String | 是 | 登录密码（明文，长度上限 100） |

**响应 data**

| 字段 | 类型 | 说明 |
|---|---|---|
| `token` | String | JWT，有效期 8 小时，存入 localStorage |
| `ticket` | String | CloudBase 自定义登录票据（一次性，用于 signInWithTicket） |
| `adminInfo._id` | String | 管理员文档 ID |
| `adminInfo.username` | String | 用户名 |
| `adminInfo.nickname` | String | 显示名称 |
| `adminInfo.role` | String | `super` / `admin` |
| `adminInfo.lastLoginTime` | Date | 本次登录时间 |

---

### 2.2 验证 Token

**action**: `verify`  
**调用方**: 管理后台（页面刷新时校验）  
**鉴权**: 无（token 为参数）

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `token` | String | 是 | 待验证的 JWT |

**响应 data**: 同 2.1 的 `adminInfo` 结构（不含 token/ticket）

---

### 2.3 修改密码

**action**: `changePassword`  
**调用方**: 管理后台  
**鉴权**: 需要 JWT token（本人操作）

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `token` | String | 是 | 管理员 JWT |
| `oldPassword` | String | 是 | 当前密码 |
| `newPassword` | String | 是 | 新密码，6–50 位 |

---

### 2.4 创建管理员

**action**: `createAdmin`  
**调用方**: 管理后台  
**鉴权**: 超级管理员 JWT

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `token` | String | 是 | 超管 JWT |
| `adminData.username` | String | 是 | 登录账号（唯一，创建后不可改） |
| `adminData.password` | String | 是 | 初始密码，至少 6 位 |
| `adminData.nickname` | String | 是 | 显示名称 |
| `adminData.role` | String | 是 | `admin` / `super` |

**响应 data**

| 字段 | 类型 | 说明 |
|---|---|---|
| `_id` | String | 新管理员文档 ID |

---

### 2.5 更新管理员

**action**: `updateAdmin`  
**调用方**: 管理后台  
**鉴权**: 超级管理员 JWT

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `token` | String | 是 | 超管 JWT |
| `adminId` | String | 是 | 目标管理员文档 ID |
| `updateData.nickname` | String | 否 | 新显示名称 |
| `updateData.role` | String | 否 | `admin` / `super` |
| `updateData.status` | String | 否 | `active` / `disabled` |

**注意**: 不能禁用/删除自己的账号（前端控制，后端未做防护，需补充）

---

### 2.6 删除管理员

**action**: `deleteAdmin`  
**调用方**: 管理后台  
**鉴权**: 超级管理员 JWT

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `token` | String | 是 | 超管 JWT |
| `adminId` | String | 是 | 目标管理员文档 ID（不能与当前管理员相同） |

---

### 2.7 管理员列表

**action**: `listAdmins`  
**调用方**: 管理后台  
**鉴权**: 超级管理员 JWT

**请求参数**

| 参数 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `token` | String | 是 | — | 超管 JWT |
| `page` | Number | 否 | 1 | 页码 |
| `pageSize` | Number | 否 | 20 | 每页条数 |

**响应 data**

| 字段 | 类型 | 说明 |
|---|---|---|
| `list` | Array | 管理员对象数组（`password` 字段已剔除） |
| `total` | Number | 总条数 |
| `page` | Number | 当前页码 |
| `pageSize` | Number | 每页条数 |

---

## 三、`article-manage`（协议文章管理）

### 3.1 文章列表（小程序端，公开）

**action**: `list`  
**调用方**: 小程序  
**鉴权**: 无（自动过滤为 `status=published`）

**请求参数**

| 参数 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `page` | Number | 否 | 1 | 页码 |
| `pageSize` | Number | 否 | 20 | 每页条数 |
| `type` | String | 否 | — | 文章类型，支持逗号分隔多值，如 `agreement,privacy` |
| `limit` | Number | 否 | — | 快速取数上限（不分页），最大 100 |

**响应 data**

| 字段 | 类型 | 说明 |
|---|---|---|
| `list` | Array | 文章对象数组（不含 `content` 字段） |
| `total` | Number | 总条数 |

---

### 3.2 文章列表（管理端）

**action**: `adminList`  
**调用方**: 管理后台  
**鉴权**: 需要 JWT token

**请求参数**

| 参数 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `token` | String | 是 | — | 管理员 JWT |
| `page` | Number | 否 | 1 | 页码 |
| `pageSize` | Number | 否 | 20 | 每页条数，可选 10/20/50 |
| `keyword` | String | 否 | — | 标题模糊搜索 |
| `type` | String | 否 | — | `agreement` / `privacy` / `other` |
| `status` | String | 否 | — | `published` / `draft` |

**响应 data**: 同 3.1，含草稿文章，不含 `content` 字段

---

### 3.3 文章详情

**action**: `detail`  
**调用方**: 小程序 / 管理后台  
**鉴权**: 无（小程序端自动过滤已下架文章）

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `id` | String | 是 | 文章文档 ID |

**响应 data**

| 字段 | 类型 | 说明 |
|---|---|---|
| `article` | Object | 完整文章对象（含 `content` 富文本） |

**副作用**: 每次调用将 `viewCount` 原子 +1（异步，不影响响应时间）

---

### 3.4 创建文章

**action**: `create`  
**调用方**: 管理后台  
**鉴权**: 需要 JWT token

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `token` | String | 是 | 管理员 JWT |
| `title` | String | 是 | 文章标题，最长 200 字符 |
| `content` | String | 是 | 富文本 HTML |
| `type` | String | 是 | `agreement` / `privacy` / `other` |
| `status` | String | 否 | `published` / `draft`，默认 `draft` |
| `sortOrder` | Number | 否 | 排序序号，默认 99 |
| `coverImage` | String | 否 | 封面图 URL |

**响应 data**

| 字段 | 类型 | 说明 |
|---|---|---|
| `_id` | String | 新文章文档 ID |

---

### 3.5 更新文章

**action**: `update`  
**调用方**: 管理后台  
**鉴权**: 需要 JWT token

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `token` | String | 是 | 管理员 JWT |
| `id` | String | 是 | 文章文档 ID |
| `title` | String | 否 | 新标题 |
| `content` | String | 否 | 新富文本内容 |
| `type` | String | 否 | 新文章类型 |
| `status` | String | 否 | `published` / `draft` |
| `sortOrder` | Number | 否 | 新排序序号 |
| `coverImage` | String | 否 | 新封面图 URL |

---

### 3.6 删除文章

**action**: `delete`  
**调用方**: 管理后台  
**鉴权**: 超级管理员 JWT

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `token` | String | 是 | 超管 JWT |
| `id` | String | 是 | 文章文档 ID |

---

### 3.7 更新排序

**action**: `updateSort`  
**调用方**: 管理后台  
**鉴权**: 需要 JWT token

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `token` | String | 是 | 管理员 JWT |
| `sortList` | Array | 是 | `[{ id: string, sortOrder: number }, ...]`，最多 50 条 |

---

## 四、`import-excel`（导入用户管理）

> ⚠️ **勘误**：云函数中 Excel 导入的 action 名为 `import`，前端代码传递的是 `importData`，两者不一致。建议统一为 `importData`，同时修改云函数 switch case。

### 4.1 Excel 批量导入

**action**: `importData`（前端）/ `import`（云函数，待统一）  
**调用方**: 管理后台  
**鉴权**: 需要 JWT token

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `token` | String | 是 | 管理员 JWT |
| `rows` | Array | 是 | 前端用 xlsx 解析后的二维数组，第 0 行为表头，上限 1001 行（含表头） |

**响应 data**

| 字段 | 类型 | 说明 |
|---|---|---|
| `successCount` | Number | 成功写入条数 |
| `errorCount` | Number | 失败条数 |
| `errorList` | Array | `[{ row: number, reason: string }]`，最多 20 条 |
| `message` | String | 如"导入完成：成功 98 条，失败 2 条" |

---

### 4.2 导入用户列表

**action**: `list`  
**调用方**: 管理后台  
**鉴权**: 需要 JWT token

**请求参数**

| 参数 | 类型 | 必填 | 默认 | 说明 |
|---|---|---|---|---|
| `token` | String | 是 | — | 管理员 JWT |
| `page` | Number | 否 | 1 | 页码 |
| `pageSize` | Number | 否 | 20 | 每页条数，可选 20/50/100 |
| `keyword` | String | 否 | — | 姓名模糊搜索 |
| `department` | String | 否 | — | 部门精确筛选 |
| `status` | String | 否 | — | `active` / `disabled` |

**响应 data**

| 字段 | 类型 | 说明 |
|---|---|---|
| `list` | Array | 用户对象数组 |
| `total` | Number | 总条数 |
| `page` | Number | 当前页码 |
| `pageSize` | Number | 每页条数 |

---

### 4.3 新增单条

**action**: `create`  
**调用方**: 管理后台  
**鉴权**: 需要 JWT token

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `token` | String | 是 | 管理员 JWT |
| `name` | String | 是 | 姓名 |
| `customId` | String | 否 | 自定义编号 |
| `department` | String | 否 | 部门或班级 |
| `remark` | String | 否 | 备注 |
| `status` | String | 否 | `active`（默认）/ `disabled` |

**响应 data**

| 字段 | 类型 | 说明 |
|---|---|---|
| `_id` | String | 新文档 ID |

---

### 4.4 更新单条

**action**: `update`  
**调用方**: 管理后台  
**鉴权**: 需要 JWT token

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `token` | String | 是 | 管理员 JWT |
| `id` | String | 是 | 文档 ID |
| `name` / `customId` / `department` / `remark` / `status` | — | 否 | 同 4.3，仅传需要修改的字段 |

---

### 4.5 删除单条

**action**: `delete`  
**调用方**: 管理后台  
**鉴权**: 需要 JWT token

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `token` | String | 是 | 管理员 JWT |
| `id` | String | 是 | 文档 ID |

---

### 4.6 批量删除

**action**: `batchDelete`  
**调用方**: 管理后台  
**鉴权**: 需要 JWT token

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `token` | String | 是 | 管理员 JWT |
| `ids` | Array | 是 | 文档 ID 数组，上限 100 条 |

---

## 五、`agreement-check`（协议同意检查）

### 5.1 检查同意状态

**action**: `check`  
**调用方**: 小程序  
**鉴权**: 无（openid 自动获取）

**请求参数**: 无

**响应 data**

| 字段 | 类型 | 说明 |
|---|---|---|
| `agreed` | Boolean | 是否已同意所有协议 |
| `reason` | String | 未同意原因：`not_registered` / `not_agreed` / `protocol_updated` |
| `agreedTime` | Date | 同意时间（`agreed=true` 时返回） |
| `message` | String | 提示文本（`protocol_updated` 时返回） |

---

### 5.2 记录同意协议

**action**: `record`  
**调用方**: 小程序  
**鉴权**: 无（openid 自动获取）

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `articleIds` | Array | 否 | 本次同意的文章 ID 列表，最多 20 条 |

---

### 5.3 协议同意统计（管理端）

**action**: `getStats`  
**调用方**: 管理后台  
**鉴权**: 无（注意：当前无鉴权，建议补充 token 校验）

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `articleId` | String | 否 | 指定文章 ID；不传则统计全部 |

**响应 data**

| 字段 | 类型 | 说明 |
|---|---|---|
| `agreeCount` | Number | 同意记录总数 |

---

## 附录：已知问题与建议修复

| # | 位置 | 问题 | 建议 |
|---|---|---|---|
| 1 | `import-excel` | 云函数 switch case 为 `import`，前端传 `importData`，调用会落入 `default` 返回"未知操作" | 统一改为 `importData` |
| 2 | `agreement-check.getStats` | 无鉴权，任意调用方均可查询协议同意统计 | 添加 JWT token 校验 |
| 3 | `admin-login.updateAdmin` | 后端未阻止管理员禁用自己，仅前端 `:disabled` 控制 | 在云函数中增加 `if (adminId === decoded.adminId) return { code: -1 }` |
| 4 | `import-excel` | 云函数中存在 `handleGetTemplate` (`action: getTemplate`) 但前端直接在浏览器端生成模板，未使用此接口 | 可删除云函数中该方法，或前端改为调用 |
