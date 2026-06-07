// cloudfunctions/user-auth/index.js
const cloud = require('wx-server-sdk');
const jwt = require('jsonwebtoken');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';

function verifyToken(token) {
  try { return jwt.verify(token, JWT_SECRET); } catch { return null; }
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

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

// 主入口
exports.main = async (event, context) => {
  // HTTP 触发器（管理后台）：list / count
  if (event.httpMethod) {
    if (event.httpMethod === 'OPTIONS') return httpResp({}, 204);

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
        case 'list':  result = await handleList(params); break;
        case 'count': result = await handleCount(params); break;
        default:      result = { code: -1, message: '未知操作' };
      }
      return httpResp(result);
    } catch (err) {
      console.error('user-auth error:', err);
      return httpResp({ code: -1, message: err.message || '服务器内部错误' });
    }
  }

  // 小程序直调（wx.cloud.callFunction）：login / updatePhone / getUserInfo
  const { action } = event;
  const wxContext = cloud.getWXContext();

  try {
    switch (action) {
      case 'login':         return await handleLogin(event, wxContext);
      case 'updatePhone':   return await handleUpdatePhone(event, wxContext);
      case 'getUserInfo':   return await handleGetUserInfo(wxContext);
      case 'updateProfile': return await handleUpdateProfile(event, wxContext);
      case 'list':        return await handleList(event);
      case 'count':       return await handleCount(event);
      default:            return { code: -1, message: '未知操作' };
    }
  } catch (err) {
    console.error('user-auth error:', err);
    return { code: -1, message: err.message || '服务器内部错误' };
  }
};

// 用户登录/注册
async function handleLogin(event, wxContext) {
  const { userInfo = {}, agreedProtocol } = event;
  const openid = wxContext.OPENID;

  if (!openid) {
    return { code: -1, message: '获取openid失败，请重试' };
  }

  const now = new Date();
  const usersCol = db.collection('users');

  // 查询用户是否存在
  const existResult = await usersCol
    .where({ _openid: openid })
    .limit(1)
    .get();

  let userData;

  if (existResult.data.length === 0) {
    // 新用户：创建记录
    const newUser = {
      _openid: openid,
      avatarUrl: sanitizeUrl(userInfo.avatarUrl) || '',
      nickName: sanitizeText(userInfo.nickName) || '微信用户',
      phoneNumber: '',
      lastLoginTime: now,
      createTime: now,
      userType: 'wechat',
      status: 'active',
      agreedProtocol: !!agreedProtocol,
      agreedTime: agreedProtocol ? now : null,
    };

    const addResult = await usersCol.add({ data: newUser });
    userData = { ...newUser, _id: addResult._id };
  } else {
    // 已有用户：更新登录时间和用户信息
    userData = existResult.data[0];
    const updateData = {
      lastLoginTime: now,
      avatarUrl: sanitizeUrl(userInfo.avatarUrl) || userData.avatarUrl,
      nickName: sanitizeText(userInfo.nickName) || userData.nickName,
    };

    if (agreedProtocol && !userData.agreedProtocol) {
      updateData.agreedProtocol = true;
      updateData.agreedTime = now;
    }

    await usersCol.doc(userData._id).update({ data: updateData });
    userData = { ...userData, ...updateData };
  }

  // 记录协议同意
  if (agreedProtocol) {
    await recordAgreement(openid, userData._id);
  }

  // 返回用户信息（不含敏感字段）
  return {
    code: 0,
    message: '登录成功',
    data: {
      userInfo: {
        _id: userData._id,
        _openid: openid,
        avatarUrl: userData.avatarUrl,
        nickName: userData.nickName,
        phoneNumber: userData.phoneNumber,
        createTime: userData.createTime,
        lastLoginTime: now,
        status: userData.status,
      }
    }
  };
}

// 更新手机号
async function handleUpdatePhone(event, wxContext) {
  const { phoneCode } = event;
  const openid = wxContext.OPENID;

  if (!phoneCode || !openid) {
    return { code: -1, message: '参数错误' };
  }

  try {
    // 使用 getPhoneNumber 解密手机号
    const phoneResult = await cloud.openapi.phonenumber.getPhoneNumber({
      code: phoneCode,
    });

    const phoneNumber = phoneResult.phoneInfo?.purePhoneNumber || '';

    if (!phoneNumber) {
      return { code: -1, message: '获取手机号失败' };
    }

    // 更新用户手机号
    await db.collection('users')
      .where({ _openid: openid })
      .update({
        data: {
          phoneNumber,
          updateTime: new Date(),
        }
      });

    return { code: 0, message: '手机号更新成功', data: { phoneNumber } };
  } catch (err) {
    console.error('获取手机号失败:', err);
    return { code: -1, message: '获取手机号失败，请重试' };
  }
}

// 更新用户昵称 / 头像
async function handleUpdateProfile(event, wxContext) {
  const openid = wxContext.OPENID;
  if (!openid) return { code: -1, message: '未登录' };

  const { nickName, avatarUrl } = event;
  const updateData = { updateTime: new Date() };

  if (nickName !== undefined) {
    const cleaned = sanitizeText(nickName);
    if (!cleaned) return { code: -1, message: '昵称不能为空' };
    updateData.nickName = cleaned;
  }
  if (avatarUrl !== undefined) {
    const cleaned = sanitizeUrl(avatarUrl);
    if (!cleaned) return { code: -1, message: '头像地址无效' };
    updateData.avatarUrl = cleaned;
  }

  await db.collection('users')
    .where({ _openid: openid })
    .update({ data: updateData });

  return { code: 0, message: '更新成功', data: updateData };
}

// 获取当前用户信息
async function handleGetUserInfo(wxContext) {
  const openid = wxContext.OPENID;
  if (!openid) return { code: -1, message: '未登录' };

  const result = await db.collection('users')
    .where({ _openid: openid })
    .limit(1)
    .get();

  if (result.data.length === 0) {
    return { code: -1, message: '用户不存在' };
  }

  const user = result.data[0];
  return {
    code: 0,
    data: {
      userInfo: {
        _id: user._id,
        _openid: openid,
        avatarUrl: user.avatarUrl,
        nickName: user.nickName,
        phoneNumber: user.phoneNumber,
        createTime: user.createTime,
        lastLoginTime: user.lastLoginTime,
        status: user.status,
      }
    }
  };
}

// 管理端：列出微信用户
async function handleList(event) {
  const { token, page = 1, pageSize = 20, keyword, status } = event;

  const adminInfo = verifyToken(token);
  if (!adminInfo) return { code: 401, message: 'token 无效或已过期' };

  const query = { userType: 'wechat' };
  if (status) query.status = status;
  if (keyword) {
    query.nickName = db.RegExp({ regexp: escapeRegex(keyword), options: 'i' });
  }

  const skip = (page - 1) * pageSize;
  const col = db.collection('users');

  const [listResult, countResult] = await Promise.all([
    col.where(query)
      .orderBy('lastLoginTime', 'desc')
      .skip(skip)
      .limit(pageSize)
      .field({
        _id: true,
        _openid: true,
        nickName: true,
        avatarUrl: true,
        phoneNumber: true,
        status: true,
        createTime: true,
        lastLoginTime: true,
        agreedProtocol: true,
      })
      .get(),
    col.where(query).count(),
  ]);

  return {
    code: 0,
    data: {
      list: listResult.data,
      total: countResult.total,
      page,
      pageSize,
    },
  };
}

// 管理端：统计微信用户总数
async function handleCount(event) {
  const { token } = event;

  const adminInfo = verifyToken(token);
  if (!adminInfo) return { code: 401, message: 'token 无效或已过期' };

  const result = await db.collection('users')
    .where({ userType: 'wechat' })
    .count();

  return { code: 0, data: { total: result.total } };
}

// 记录协议同意
async function recordAgreement(openid, userId) {
  try {
    // 获取当前发布的协议文章
    const articles = await db.collection('articles')
      .where({ status: 'published' })
      .field({ _id: true, title: true, type: true })
      .get();

    const records = articles.data.map(article => ({
      userId,
      openid,
      articleId: article._id,
      agreeTime: new Date(),
    }));

    if (records.length > 0) {
      // 批量插入（逐条，云数据库不支持 batch insert）
      for (const record of records) {
        await db.collection('user_agreements').add({ data: record });
      }
    }
  } catch (e) {
    console.warn('记录协议同意失败:', e);
  }
}

// 清理文本，防止 XSS
function sanitizeText(str) {
  if (!str || typeof str !== 'string') return '';
  return str.replace(/[<>&"']/g, '').substring(0, 50);
}

// 验证URL合法性
function sanitizeUrl(url) {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('https://') || url.startsWith('wxfile://') || url.startsWith('cloud://')) {
    return url.substring(0, 500);
  }
  return '';
}
