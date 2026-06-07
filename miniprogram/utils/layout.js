// 屏幕适配工具：启动时调用一次 init()，结果缓存在模块级变量
// 提供状态栏高度、胶囊按钮区域、导航栏总高度、底部安全区

let _info = null;

function init() {
  if (_info) return _info;

  // wx.getSystemInfoSync 已在基础库 3.0.0 废弃，但兼容性更好
  // 优先用新 API，降级到旧 API
  let sysInfo = {};
  try {
    if (wx.getWindowInfo) {
      const win = wx.getWindowInfo();
      const dev = wx.getDeviceInfo ? wx.getDeviceInfo() : {};
      sysInfo = { ...win, ...dev };
    } else {
      sysInfo = wx.getSystemInfoSync();
    }
  } catch (e) {
    sysInfo = {};
  }

  const statusBarHeight = sysInfo.statusBarHeight || 20;
  const screenWidth = sysInfo.windowWidth || 375;
  const pixelRatio = sysInfo.pixelRatio || 2;

  // 胶囊按钮信息（右上角菜单按钮）
  let capsule = { top: 0, bottom: 0, left: 0, right: 0, width: 87, height: 32 };
  try {
    const rect = wx.getMenuButtonBoundingClientRect();
    if (rect && rect.top) {
      capsule = rect;
    }
  } catch (e) {}

  // 导航栏内容区高度 = 胶囊底部 - 胶囊顶部 + 两侧对称留白
  // 即：(capsule.top - statusBarHeight) * 2 + capsuleHeight
  const capsuleVerticalPadding = capsule.top - statusBarHeight;
  const navContentHeight = capsule.height + capsuleVerticalPadding * 2;
  // 导航栏总高度 = 状态栏 + 内容区
  const navBarHeight = statusBarHeight + navContentHeight;

  // 底部安全区（iPhone X 系列，灵动岛等）
  // CSS 里用 env(safe-area-inset-bottom)，JS 里从 safeArea 获取
  const safeBottomHeight = sysInfo.safeArea
    ? sysInfo.screenHeight - sysInfo.safeArea.bottom
    : 0;

  _info = {
    statusBarHeight,      // 状态栏高度 px
    navContentHeight,     // 导航栏内容区高度 px（不含状态栏）
    navBarHeight,         // 导航栏总高度 px（含状态栏）
    capsule,              // 胶囊按钮 BoundingClientRect
    safeBottomHeight,     // 底部安全区高度 px
    screenWidth,
    pixelRatio,
  };

  return _info;
}

// 重置缓存（横竖屏切换时调用）
function reset() {
  _info = null;
}

// 将 px 转为 rpx（基于 750rpx 设计稿）
function px2rpx(px) {
  const info = init();
  return (px / info.screenWidth) * 750;
}

module.exports = { init, reset, px2rpx };
