// cloudfunctions/article-manage/index.js
const cloud = require('wx-server-sdk');
const jwt = require('jsonwebtoken');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';

// 允许的文章类型
const VALID_TYPES = ['agreement', 'privacy', 'other'];
const VALID_STATUSES = ['published', 'draft'];

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function httpResp(body, statusCode = 200) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
    body: JSON.stringify(body),
  };
}

exports.main = async (event, context) => {
  // 小程序端直接调用（无 httpMethod）
  if (!event.httpMethod) {
    return handleDispatch(event);
  }

  // HTTP 触发器（管理后台）
  if (event.httpMethod === 'OPTIONS') {
    return httpResp({}, 204);
  }

  let params;
  try {
    params = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
  } catch {
    return httpResp({ code: -1, message: '请求体解析失败' }, 400);
  }

  const result = await handleDispatch(params);
  return httpResp(result);
};

async function handleDispatch(params) {
  const { action } = params;
  try {
    switch (action) {
      case 'list':
        return await handleList(params, false);
      case 'detail':
        return await handleDetail(params, false);
      case 'adminList':
        return await handleList(params, true);
      case 'create':
        return await handleCreate(params);
      case 'update':
        return await handleUpdate(params);
      case 'delete':
        return await handleDelete(params);
      case 'updateSort':
        return await handleUpdateSort(params);
      default:
        return { code: -1, message: '未知操作' };
    }
  } catch (err) {
    console.error('article-manage error:', err);
    return { code: -1, message: err.message || '服务器内部错误' };
  }
}

// 获取文章列表
async function handleList(event, isAdmin) {
  const {
    page = 1,
    pageSize = 20,
    type,
    status,
    keyword,
    limit,
  } = event;

  // 构建查询条件
  const query = {};

  if (isAdmin) {
    // 管理端需要验证权限
    const decoded = verifyToken(event.token);
    if (!decoded) return { code: -1, message: '未授权' };
  } else {
    // 小程序端只能看已发布的
    query.status = 'published';
  }

  // 状态过滤
  if (status && VALID_STATUSES.includes(status)) {
    query.status = status;
  }
  // 支持逗号分隔的类型过滤
  if (type) {
    const types = type.split(',').filter(t => VALID_TYPES.includes(t.trim()));
    if (types.length === 1) {
      query.type = types[0];
    } else if (types.length > 1) {
      query.type = _.in(types);
    }
  }

  // 关键词搜索
  if (keyword) {
    const safeKeyword = escapeRegex(keyword.substring(0, 50));
    query.title = db.RegExp({ regexp: safeKeyword, options: 'i' });
  }

  const skip = (parseInt(page) - 1) * parseInt(pageSize);
  const actualLimit = limit ? Math.min(parseInt(limit), 100) : parseInt(pageSize);

  const [listResult, countResult] = await Promise.all([
    db.collection('articles')
      .where(query)
      .field({
        content: false, // 列表不返回内容，减小数据量
      })
      .orderBy('sortOrder', 'asc')
      .orderBy('createTime', 'desc')
      .skip(skip)
      .limit(actualLimit)
      .get(),
    db.collection('articles').where(query).count(),
  ]);

  return {
    code: 0,
    data: {
      list: listResult.data,
      total: countResult.total,
      page: parseInt(page),
      pageSize: actualLimit,
    }
  };
}

// 获取文章详情（同时增加浏览次数）
async function handleDetail(event, isAdmin) {
  const { id } = event;
  if (!id) return { code: -1, message: '参数错误' };

  const result = await db.collection('articles').doc(id).get();

  if (!result.data) {
    return { code: -1, message: '文章不存在' };
  }

  const article = result.data;

  // 小程序端只能看已发布的
  if (!isAdmin && article.status !== 'published') {
    return { code: -1, message: '文章不存在或已下架' };
  }

  // 异步增加浏览次数
  db.collection('articles').doc(id).update({
    data: { viewCount: _.inc(1) }
  }).catch(() => {});

  return { code: 0, data: { article } };
}

// 创建文章
async function handleCreate(event) {
  const decoded = verifyToken(event.token);
  if (!decoded) return { code: -1, message: '未授权' };

  const { title, content, type, status, sortOrder, coverImage } = event;

  if (!title || !content || !type) {
    return { code: -1, message: '标题、内容、类型不能为空' };
  }

  if (!VALID_TYPES.includes(type)) {
    return { code: -1, message: '文章类型无效' };
  }

  const articleData = {
    title: sanitizeText(title, 200),
    content: sanitizeHtml(content),
    type,
    status: VALID_STATUSES.includes(status) ? status : 'draft',
    sortOrder: parseInt(sortOrder) || 99,
    coverImage: sanitizeUrl(coverImage),
    viewCount: 0,
    author: decoded.username,
    createTime: new Date(),
    updateTime: new Date(),
  };

  const result = await db.collection('articles').add({ data: articleData });

  return { code: 0, message: '创建成功', data: { _id: result._id } };
}

// 更新文章
async function handleUpdate(event) {
  const decoded = verifyToken(event.token);
  if (!decoded) return { code: -1, message: '未授权' };

  const { id, title, content, type, status, sortOrder, coverImage } = event;
  if (!id) return { code: -1, message: '文章ID不能为空' };

  const updateData = { updateTime: new Date() };

  if (title !== undefined) updateData.title = sanitizeText(title, 200);
  if (content !== undefined) updateData.content = sanitizeHtml(content);
  if (type !== undefined && VALID_TYPES.includes(type)) updateData.type = type;
  if (status !== undefined && VALID_STATUSES.includes(status)) updateData.status = status;
  if (sortOrder !== undefined) updateData.sortOrder = parseInt(sortOrder) || 99;
  if (coverImage !== undefined) updateData.coverImage = sanitizeUrl(coverImage);

  await db.collection('articles').doc(id).update({ data: updateData });

  return { code: 0, message: '更新成功' };
}

// 删除文章
async function handleDelete(event) {
  const decoded = verifyToken(event.token);
  if (!decoded) return { code: -1, message: '未授权' };

  // 仅超级管理员可删除
  if (decoded.role !== 'super') {
    return { code: -1, message: '权限不足，仅超级管理员可删除文章' };
  }

  const { id } = event;
  if (!id) return { code: -1, message: '参数错误' };

  await db.collection('articles').doc(id).remove();
  return { code: 0, message: '删除成功' };
}

// 更新排序
async function handleUpdateSort(event) {
  const decoded = verifyToken(event.token);
  if (!decoded) return { code: -1, message: '未授权' };

  const { sortList } = event; // [{id, sortOrder}]
  if (!Array.isArray(sortList) || sortList.length === 0) {
    return { code: -1, message: '参数错误' };
  }

  // 批量更新排序
  const updates = sortList.slice(0, 50).map(item =>
    db.collection('articles').doc(item.id).update({
      data: { sortOrder: parseInt(item.sortOrder) || 99 }
    })
  );

  await Promise.all(updates);
  return { code: 0, message: '排序更新成功' };
}

// 内部token验证
function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

function sanitizeText(str, maxLen = 100) {
  if (!str) return '';
  return String(str).replace(/[<>&"'`]/g, '').substring(0, maxLen);
}

function sanitizeUrl(url) {
  if (!url) return '';
  if (url.startsWith('https://') || url.startsWith('cloud://') || url.startsWith('wxfile://')) {
    return url.substring(0, 500);
  }
  return '';
}

// 对富文本内容做基础清洗（允许常见HTML标签）
function sanitizeHtml(html) {
  if (!html || typeof html !== 'string') return '';
  // 移除 script/iframe/on* 事件等危险标签
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>/gi, '')
    .replace(/\bon\w+\s*=/gi, '')
    .replace(/javascript:/gi, '')
    .substring(0, 100000); // 限制内容长度
}

// 转义正则特殊字符
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
