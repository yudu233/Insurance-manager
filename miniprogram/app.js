// app.js
const layout = require('./utils/layout');

App({
  globalData: {
    userInfo: null,
    hasAgreed: false,
    cloudEnvId: 'cloud1-d9gpv8te521c4cf2c', // 替换为你的云开发环境ID
    layout: null, // 屏幕适配信息，由 layout.init() 填充
  },

  onLaunch() {
    // 初始化屏幕适配信息（缓存在 layout 模块，这里同步挂到 globalData 方便页面读取）
    this.globalData.layout = layout.init();

    // 初始化云开发
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        env: this.globalData.cloudEnvId,
        traceUser: true,
      });
    }

    // 检查本地存储的协议同意状态
    const hasAgreed = wx.getStorageSync('hasAgreed');
    const userInfo = wx.getStorageSync('userInfo');

    if (hasAgreed && userInfo) {
      this.globalData.hasAgreed = true;
      this.globalData.userInfo = userInfo;
    }
  },

  // 检查用户是否已同意协议
  checkAgreement() {
    return this.globalData.hasAgreed;
  },

  // 保存用户信息
  setUserInfo(userInfo) {
    this.globalData.userInfo = userInfo;
    wx.setStorageSync('userInfo', userInfo);
  },

  // 设置协议同意状态
  setAgreed(status) {
    this.globalData.hasAgreed = status;
    wx.setStorageSync('hasAgreed', status);
  }
});
