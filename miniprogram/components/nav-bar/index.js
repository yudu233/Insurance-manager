const layout = require('../../utils/layout');

Component({
  options: {
    multipleSlots: true,
  },

  properties: {
    title:      { type: String,  value: '' },
    background: { type: String,  value: 'transparent' },
    color:      { type: String,  value: '#1a1a1a' },
    showBack:   { type: Boolean, value: false },
  },

  data: {
    statusBarHeight: 0,
    navContentHeight: 0,
    navBarHeight: 0,
    // 胶囊左边缘到屏幕右边的距离，作为右侧占位宽度
    rightWidth: 0,
    // 左侧区域宽度，与右侧对称保证标题居中
    leftWidth: 0,
  },

  lifetimes: {
    attached() {
      const info = layout.init();
      const { statusBarHeight, navContentHeight, navBarHeight, capsule, screenWidth } = info;

      // 胶囊右边缘距屏幕右边的间距
      const capsuleRightMargin = screenWidth - capsule.right;
      // 右侧占位 = 胶囊宽度 + 右间距（整个胶囊区域留空）
      const rightWidth = capsule.width + capsuleRightMargin;
      // 左侧宽度与右侧对称，确保中间 title 视觉居中
      const leftWidth = rightWidth;

      this.setData({
        statusBarHeight,
        navContentHeight,
        navBarHeight,
        rightWidth,
        leftWidth,
      });
    },
  },

  methods: {
    onLeftTap() {
      if (this.properties.showBack) {
        wx.navigateBack({ delta: 1, fail: () => {} });
      }
      this.triggerEvent('leftTap');
    },
  },
});
