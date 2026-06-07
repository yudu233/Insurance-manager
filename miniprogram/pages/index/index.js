// pages/index/index.js
const { maskPhone } = require('../../utils/util');
const { drawerInitData, drawerMethods } = require('../../utils/agreement-drawer');
const { callCloudSilent } = require('../../utils/request');
const layout = require('../../utils/layout');
const app = getApp();

function buildMemberNo(openid) {
  if (!openid) return 'LY··****';
  const suffix = openid.slice(-4).toUpperCase();
  const prefix = openid.slice(0, 2).toUpperCase();
  return `LY${prefix} · ${suffix}`;
}

Page({
  data: {
    userInfo: null,
    maskedPhone: '',
    memberNo: '',
    statusBarHeight: 0,
    topBarContentHeight: 0,
    capsuleAreaWidth: 0,
    editNickname: false,
    nicknameDraft: '',
    savingNickname: false,
    ...drawerInitData,
  },

  onLoad() {
    this._initSafeArea();

    if (!app.globalData.hasAgreed || !app.globalData.userInfo) {
      wx.redirectTo({ url: '/pages/privacy-popup/index' });
      return;
    }
    this._renderUser();
    this.preloadArticles();
  },

  _initSafeArea() {
    const { statusBarHeight, navContentHeight, capsule, screenWidth } = layout.init();
    const capsuleAreaWidth = screenWidth - capsule.left;
    this.setData({ statusBarHeight, topBarContentHeight: navContentHeight, capsuleAreaWidth });
  },

  onShow() {
    if (app.globalData.userInfo) {
      this._renderUser();
    }
  },

  async _renderUser() {
    const userInfo = app.globalData.userInfo;
    if (!userInfo) return;
    const openid = userInfo._openid || userInfo.openid || '';
    let displayUser = { ...userInfo };

    // cloud:// fileID 需要转换成可展示的 HTTPS 临时链接
    if (userInfo.avatarUrl && userInfo.avatarUrl.startsWith('cloud://')) {
      try {
        const res = await wx.cloud.getTempFileURL({ fileList: [userInfo.avatarUrl] });
        if (res.fileList?.[0]?.tempFileURL) {
          displayUser.avatarUrl = res.fileList[0].tempFileURL;
        }
      } catch (e) {}
    }

    this.setData({
      userInfo: displayUser,
      maskedPhone: maskPhone(userInfo.phoneNumber || ''),
      memberNo: buildMemberNo(openid),
    });
  },

  ...drawerMethods,

  // 头像选择回调：先上传到云存储，再保存 cloud:// 地址
  async handleChooseAvatar(e) {
    const tempPath = e.detail.avatarUrl;
    if (!tempPath) return;
    wx.showLoading({ title: '上传中…', mask: true });
    try {
      const openid = this.data.userInfo?._openid || '';
      const ext = tempPath.split('.').pop() || 'jpg';
      const cloudPath = `avatars/${openid}_${Date.now()}.${ext}`;
      const uploadRes = await wx.cloud.uploadFile({ cloudPath, filePath: tempPath });
      const fileID = uploadRes.fileID;
      await callCloudSilent('user-auth', { action: 'updateProfile', avatarUrl: fileID });
      // globalData 存 fileID（持久），页面展示用临时 HTTPS 链接
      app.setUserInfo({ ...this.data.userInfo, avatarUrl: fileID });
      this.setData({ userInfo: { ...this.data.userInfo, avatarUrl: tempPath } });
      wx.showToast({ title: '头像已更新', icon: 'success' });
    } catch (err) {
      wx.showToast({ title: '头像更新失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  // 昵称编辑弹层
  openNicknameEdit() {
    this.setData({
      editNickname: true,
      nicknameDraft: this.data.userInfo?.nickName || '',
    });
  },

  closeNicknameEdit() {
    this.setData({ editNickname: false });
  },

  onNicknameInput(e) {
    this.setData({ nicknameDraft: e.detail.value });
  },

  async saveNickname() {
    const nickName = this.data.nicknameDraft.trim();
    if (!nickName) {
      wx.showToast({ title: '昵称不能为空', icon: 'none' });
      return;
    }
    this.setData({ savingNickname: true });
    try {
      await callCloudSilent('user-auth', { action: 'updateProfile', nickName });
      const userInfo = { ...this.data.userInfo, nickName };
      app.setUserInfo(userInfo);
      this.setData({ userInfo, editNickname: false });
      wx.showToast({ title: '修改成功', icon: 'success' });
    } catch (err) {
      wx.showToast({ title: '修改失败，请重试', icon: 'none' });
    } finally {
      this.setData({ savingNickname: false });
    }
  },

  handleLogout() {
    wx.showModal({
      title: '提示',
      content: '确认退出登录？',
      confirmText: '退出',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          app.setUserInfo(null);
          app.setAgreed(false);
          wx.clearStorageSync();
          wx.redirectTo({ url: '/pages/privacy-popup/index' });
        }
      },
    });
  },
});
