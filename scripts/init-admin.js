/**
 * 初始化超级管理员脚本
 *
 * 使用方法：
 * 1. 在微信开发者工具中打开云开发控制台
 * 2. 进入「云函数」，将此脚本作为一次性云函数运行
 * 3. 或在本地安装 @cloudbase/cli 后运行
 *
 * 注意：此脚本只需运行一次！运行后请删除或禁用此云函数。
 */

const cloud = require('wx-server-sdk');
const bcrypt = require('bcryptjs');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const {
    username = 'admin',
    password = 'admin123',
    nickname = '超级管理员',
  } = event;

  try {
    // 检查是否已存在管理员
    const existing = await db.collection('admins')
      .where({ username })
      .count();

    if (existing.total > 0) {
      return { code: -1, message: `管理员 "${username}" 已存在，跳过初始化` };
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 12);

    // 创建超级管理员
    const result = await db.collection('admins').add({
      data: {
        username,
        password: hashedPassword,
        nickname,
        role: 'super',
        status: 'active',
        createTime: new Date(),
        lastLoginTime: null,
      }
    });

    // 同时初始化示例协议文章
    await initSampleArticles();

    return {
      code: 0,
      message: '初始化成功',
      data: {
        adminId: result._id,
        username,
        nickname,
        note: '请登录后立即修改密码！',
      }
    };
  } catch (err) {
    return { code: -1, message: err.message };
  }
};

async function initSampleArticles() {
  const articles = [
    {
      title: '用户协议',
      content: `<h2>用户协议</h2>
<p>欢迎使用本小程序。在使用前，请仔细阅读本协议。</p>
<h3>一、服务说明</h3>
<p>本小程序由开发者提供，旨在为用户提供便捷的服务。</p>
<h3>二、用户责任</h3>
<p>用户在使用本服务时，应遵守相关法律法规，不得从事任何违法违规活动。</p>
<h3>三、隐私保护</h3>
<p>我们重视用户的隐私保护，请参阅《隐私政策》了解详细信息。</p>
<h3>四、免责声明</h3>
<p>在法律允许的范围内，本服务不对因不可抗力导致的损失承担责任。</p>`,
      type: 'agreement',
      status: 'published',
      sortOrder: 1,
      viewCount: 0,
      author: 'admin',
      createTime: new Date(),
      updateTime: new Date(),
    },
    {
      title: '隐私政策',
      content: `<h2>隐私政策</h2>
<p>本隐私政策说明我们如何收集、使用和保护您的个人信息。</p>
<h3>一、信息收集</h3>
<p>我们收集以下信息：</p>
<ul>
<li>微信账号信息（头像、昵称）</li>
<li>手机号码（经您授权）</li>
<li>使用记录</li>
</ul>
<h3>二、信息使用</h3>
<p>收集的信息仅用于提供和改善服务，不会出售给第三方。</p>
<h3>三、信息保护</h3>
<p>我们采用行业标准的安全措施保护您的信息安全。</p>
<h3>四、您的权利</h3>
<p>您有权访问、更正或删除您的个人信息。</p>`,
      type: 'privacy',
      status: 'published',
      sortOrder: 2,
      viewCount: 0,
      author: 'admin',
      createTime: new Date(),
      updateTime: new Date(),
    },
  ];

  for (const article of articles) {
    await db.collection('articles').add({ data: article });
  }
}
