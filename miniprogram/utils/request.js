// utils/request.js - 云函数请求封装

/**
 * 调用云函数的统一封装
 * @param {string} name 云函数名称
 * @param {object} data 请求参数
 * @returns {Promise}
 */
const callCloud = (name, data = {}) => {
  return new Promise((resolve, reject) => {
    wx.showLoading({ title: '加载中...', mask: true });

    wx.cloud.callFunction({
      name,
      data,
      success: (res) => {
        wx.hideLoading();
        if (res.result && res.result.code === 0) {
          resolve(res.result);
        } else {
          const errMsg = (res.result && res.result.message) || '请求失败';
          wx.showToast({ title: errMsg, icon: 'none', duration: 2000 });
          reject(new Error(errMsg));
        }
      },
      fail: (err) => {
        wx.hideLoading();
        console.error(`云函数 ${name} 调用失败:`, err);
        wx.showToast({ title: '网络异常，请重试', icon: 'none', duration: 2000 });
        reject(err);
      }
    });
  });
};

/**
 * 静默调用云函数（不显示loading）
 */
const callCloudSilent = (name, data = {}) => {
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name,
      data,
      success: (res) => {
        if (res.result && res.result.code === 0) {
          resolve(res.result);
        } else {
          reject(new Error((res.result && res.result.message) || '请求失败'));
        }
      },
      fail: (err) => {
        console.error(`云函数 ${name} 调用失败:`, err);
        reject(err);
      }
    });
  });
};

module.exports = { callCloud, callCloudSilent };
