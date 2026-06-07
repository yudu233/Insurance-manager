// pages/privacy-popup/index.js
const { callCloudSilent } = require('../../utils/request');
const { drawerInitData, drawerMethods } = require('../../utils/agreement-drawer');
const app = getApp();

Page({
  data: {
    sheetReady: false,
    loading: false,
    showSuccess: false,
    successMounted: false,
    redirectUrl: '',
    ...drawerInitData,
  },

  onLoad(options) {
    if (options.redirect) {
      this.setData({ redirectUrl: decodeURIComponent(options.redirect) });
    }
    wx.nextTick(() => {
      this.setData({ sheetReady: true });
    });
    this.preloadArticles();
  },

  ...drawerMethods,

  async handleAgree() {
    this.setData({ loading: true });
    try {
      const loginRes = await new Promise((resolve, reject) => {
        wx.login({ success: resolve, fail: reject });
      });

      const result = await callCloudSilent('user-auth', {
        action: 'login',
        code: loginRes.code,
        agreedProtocol: true,
      });

      if (result.code === 0) {
        app.setUserInfo(result.data.userInfo);
        app.setAgreed(true);

        this.setData({ loading: false, showSuccess: true });
        wx.nextTick(() => {
          this.setData({ successMounted: true });
        });
        setTimeout(() => {
          const redirectUrl = this.data.redirectUrl || '/pages/index/index';
          wx.redirectTo({ url: redirectUrl });
        }, 1200);
      } else {
        this.setData({ loading: false });
        wx.showToast({ title: result.message || '登录失败', icon: 'none' });
      }
    } catch (err) {
      console.error('登录失败:', err);
      this.setData({ loading: false });
      wx.showModal({
        title: '提示',
        content: '登录失败，请重试',
        showCancel: false,
      });
    }
  },

  handleDecline() {
    wx.showModal({
      title: '确认退出小程序?',
      content: '不授权将无法使用老鱼保险的\n投保、保单、理赔等服务',
      confirmText: '确认退出',
      cancelText: '再想想',
      confirmColor: '#ff3b30',
      success: (res) => {
        if (res.confirm) {
          wx.exitMiniProgram({
            fail: () => wx.navigateBack({ delta: 10 }),
          });
        }
      },
    });
  },
});
