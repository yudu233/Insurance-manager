// cloudfunctions/admin-login/index.js
const cloud = require('wx-server-sdk');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';
const JWT_EXPIRES_IN = '8h';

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
  // CORS 预检
  if (event.httpMethod === 'OPTIONS') {
    return httpResp({}, 204);
  }

  let params;
  try {
    params = typeof event.body === 'string' ? JSON.parse(event.body) : (event.body || {});
  } catch {
    return httpResp({ code: -1, message: '请求体解析失败' }, 400);
  }

  const { action } = params;

  try {
    let result;
    switch (action) {
      case 'login':
        result = await handleLogin(params);
        break;
      case 'verify':
        result = await handleVerify(params);
        break;
      case 'changePassword':
        result = await handleChangePassword(params);
        break;
      case 'createAdmin':
        result = await handleCreateAdmin(params);
        break;
      case 'updateAdmin':
        result = await handleUpdateAdmin(params);
        break;
      case 'deleteAdmin':
        result = await handleDeleteAdmin(params);
        break;
      case 'listAdmins':
        result = await handleListAdmins(params);
        break;
      default:
        result = { code: -1, message: '未知操作' };
    }
    return httpResp(result);
  } catch (err) {
    console.error('admin-login error:', err);
    return httpResp({ code: -1, message: err.message || '服务器内部错误' });
  }
};

// 管理员登录
async function handleLogin(event) {
  const { username, password } = event;

  if (!username || !password) {
    return { code: -1, message: '用户名或密码不能为空' };
  }

  // 防暴力破解：限制密码长度
  if (password.length > 100) {
    return { code: -1, message: '密码格式错误' };
  }

  const result = await db.collection('admins')
    .where({ username: username.trim() })
    .limit(1)
    .get();

  if (result.data.length === 0) {
    // 不暴露用户名是否存在，统一返回错误信息
    return { code: -1, message: '用户名或密码错误' };
  }

  const admin = result.data[0];

  if (admin.status === 'disabled') {
    return { code: -1, message: '账号已被禁用，请联系超级管理员' };
  }

  // 验证密码
  const isMatch = await bcrypt.compare(password, admin.password);
  if (!isMatch) {
    return { code: -1, message: '用户名或密码错误' };
  }

  // 更新最后登录时间
  await db.collection('admins').doc(admin._id).update({
    data: { lastLoginTime: new Date() }
  });

  // 生成 JWT
  const token = jwt.sign(
    {
      adminId: admin._id,
      username: admin.username,
      role: admin.role,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  return {
    code: 0,
    message: '登录成功',
    data: {
      token,
      adminInfo: {
        _id: admin._id,
        username: admin.username,
        nickname: admin.nickname,
        role: admin.role,
        lastLoginTime: new Date(),
      }
    }
  };
}

// 验证 Token
async function handleVerify(event) {
  const { token } = event;
  if (!token) return { code: -1, message: 'token不存在' };

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    // 检查管理员是否仍然有效
    const result = await db.collection('admins')
      .doc(decoded.adminId)
      .get();

    if (!result.data || result.data.status === 'disabled') {
      return { code: -1, message: '账号已失效' };
    }

    return {
      code: 0,
      data: {
        adminInfo: {
          _id: result.data._id,
          username: result.data.username,
          nickname: result.data.nickname,
          role: result.data.role,
        }
      }
    };
  } catch (err) {
    return { code: -1, message: 'token已过期或无效，请重新登录' };
  }
}

// 修改密码
async function handleChangePassword(event) {
  const { token, oldPassword, newPassword } = event;
  const decoded = verifyTokenInternal(token);
  if (!decoded) return { code: -1, message: '未授权' };

  if (!oldPassword || !newPassword) {
    return { code: -1, message: '参数错误' };
  }

  if (newPassword.length < 6 || newPassword.length > 50) {
    return { code: -1, message: '新密码长度需在6-50位之间' };
  }

  const result = await db.collection('admins').doc(decoded.adminId).get();
  const admin = result.data;

  const isMatch = await bcrypt.compare(oldPassword, admin.password);
  if (!isMatch) {
    return { code: -1, message: '旧密码错误' };
  }

  const hashedPassword = await bcrypt.hash(newPassword, 12);
  await db.collection('admins').doc(decoded.adminId).update({
    data: { password: hashedPassword, updateTime: new Date() }
  });

  return { code: 0, message: '密码修改成功' };
}

// 创建管理员（仅超级管理员）
async function handleCreateAdmin(event) {
  const { token, adminData } = event;
  const decoded = verifyTokenInternal(token);
  if (!decoded || decoded.role !== 'super') {
    return { code: -1, message: '权限不足' };
  }

  const { username, password, nickname, role } = adminData || {};

  if (!username || !password || !nickname) {
    return { code: -1, message: '参数不完整' };
  }

  if (!['admin', 'super'].includes(role)) {
    return { code: -1, message: '角色参数错误' };
  }

  // 检查用户名是否已存在
  const exist = await db.collection('admins')
    .where({ username: username.trim() })
    .count();

  if (exist.total > 0) {
    return { code: -1, message: '用户名已存在' };
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const result = await db.collection('admins').add({
    data: {
      username: sanitize(username.trim()),
      password: hashedPassword,
      nickname: sanitize(nickname.trim()),
      role,
      status: 'active',
      createTime: new Date(),
      lastLoginTime: null,
    }
  });

  return { code: 0, message: '管理员创建成功', data: { _id: result._id } };
}

// 更新管理员
async function handleUpdateAdmin(event) {
  const { token, adminId, updateData } = event;
  const decoded = verifyTokenInternal(token);
  if (!decoded || decoded.role !== 'super') {
    return { code: -1, message: '权限不足' };
  }

  if (adminId === decoded.adminId && (updateData.status !== undefined || updateData.role !== undefined)) {
    return { code: -1, message: '不能修改自己的角色或状态' };
  }

  const allowedFields = ['nickname', 'status', 'role'];
  const filtered = {};
  for (const key of allowedFields) {
    if (updateData[key] !== undefined) {
      filtered[key] = sanitize(String(updateData[key]));
    }
  }

  filtered.updateTime = new Date();

  await db.collection('admins').doc(adminId).update({ data: filtered });
  return { code: 0, message: '更新成功' };
}

// 删除管理员
async function handleDeleteAdmin(event) {
  const { token, adminId } = event;
  const decoded = verifyTokenInternal(token);
  if (!decoded || decoded.role !== 'super') {
    return { code: -1, message: '权限不足' };
  }

  // 防止删除自己
  if (adminId === decoded.adminId) {
    return { code: -1, message: '不能删除自己的账号' };
  }

  await db.collection('admins').doc(adminId).remove();
  return { code: 0, message: '删除成功' };
}

// 管理员列表
async function handleListAdmins(event) {
  const { token, page = 1, pageSize = 20 } = event;
  const decoded = verifyTokenInternal(token);
  if (!decoded || decoded.role !== 'super') {
    return { code: -1, message: '权限不足' };
  }

  const _page = parseInt(page) || 1;
  const _pageSize = parseInt(pageSize) || 20;
  const skip = (_page - 1) * _pageSize;
  const [list, total] = await Promise.all([
    db.collection('admins')
      .field({ password: false }) // 不返回密码
      .skip(skip)
      .limit(_pageSize)
      .orderBy('createTime', 'desc')
      .get(),
    db.collection('admins').count(),
  ]);

  return {
    code: 0,
    data: {
      list: list.data,
      total: total.total,
      page: _page,
      pageSize: _pageSize,
    }
  };
}

// 内部token验证
function verifyTokenInternal(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

// 基础XSS防护
function sanitize(str) {
  if (!str) return '';
  return String(str).replace(/[<>&"'`]/g, '').substring(0, 100);
}
