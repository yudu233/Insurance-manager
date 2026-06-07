// cloudfunctions/agreement-check/index.js
const cloud = require('wx-server-sdk');
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';
function verifyToken(token) {
  try { return jwt.verify(token, JWT_SECRET); } catch { return null; }
}

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event, context) => {
  const { action } = event;
  const wxContext = cloud.getWXContext();

  try {
    switch (action) {
      case 'check':
        return await handleCheck(wxContext);
      case 'record':
        return await handleRecord(event, wxContext);
      case 'getStats':
        return await handleGetStats(event);
      default:
        return { code: -1, message: '未知操作' };
    }
  } catch (err) {
    console.error('agreement-check error:', err);
    return { code: -1, message: err.message || '服务器内部错误' };
  }
};

// 检查当前用户是否已同意所有协议
async function handleCheck(wxContext) {
  const openid = wxContext.OPENID;
  if (!openid) return { code: -1, message: '未登录' };

  // 获取用户信息
  const userResult = await db.collection('users')
    .where({ _openid: openid })
    .limit(1)
    .get();

  if (userResult.data.length === 0) {
    return { code: 0, data: { agreed: false, reason: 'not_registered' } };
  }

  const user = userResult.data[0];

  if (!user.agreedProtocol) {
    return { code: 0, data: { agreed: false, reason: 'not_agreed' } };
  }

  // 检查是否有新协议需要同意
  const latestArticles = await db.collection('articles')
    .where({ status: 'published' })
    .orderBy('createTime', 'desc')
    .limit(1)
    .get();

  if (latestArticles.data.length > 0) {
    const latestArticle = latestArticles.data[0];
    const agreedTime = user.agreedTime;

    // 如果有协议在用户同意时间之后更新，提示需要重新同意
    if (latestArticle.updateTime > agreedTime) {
      return {
        code: 0,
        data: {
          agreed: false,
          reason: 'protocol_updated',
          message: '协议已更新，请重新阅读并同意',
        }
      };
    }
  }

  return {
    code: 0,
    data: {
      agreed: true,
      agreedTime: user.agreedTime,
    }
  };
}

// 记录用户同意协议
async function handleRecord(event, wxContext) {
  const openid = wxContext.OPENID;
  if (!openid) return { code: -1, message: '未登录' };

  const { articleIds } = event;

  // 更新用户协议同意状态
  await db.collection('users')
    .where({ _openid: openid })
    .update({
      data: {
        agreedProtocol: true,
        agreedTime: new Date(),
      }
    });

  // 记录同意的具体文章
  if (Array.isArray(articleIds) && articleIds.length > 0) {
    const userResult = await db.collection('users')
      .where({ _openid: openid })
      .field({ _id: true })
      .limit(1)
      .get();

    if (userResult.data.length > 0) {
      const userId = userResult.data[0]._id;
      const now = new Date();

      for (const articleId of articleIds.slice(0, 20)) {
        await db.collection('user_agreements').add({
          data: {
            userId,
            openid,
            articleId,
            agreeTime: now,
          }
        }).catch(() => {}); // 忽略重复记录错误
      }
    }
  }

  return { code: 0, message: '记录成功' };
}

// 获取协议同意统计（管理端使用）
async function handleGetStats(event) {
  const decoded = verifyToken(event.token);
  if (!decoded) return { code: -1, message: '未授权' };

  const { articleId } = event;

  const query = articleId ? { articleId } : {};

  const count = await db.collection('user_agreements')
    .where(query)
    .count();

  return {
    code: 0,
    data: { agreeCount: count.total }
  };
}
