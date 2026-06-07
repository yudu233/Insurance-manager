// pages/agreement/detail.js
const { callCloudSilent } = require('../../utils/request');
const { formatTime } = require('../../utils/util');

Page({
  data: {
    article: null,
    updateTimeStr: '',
    loading: true,
    error: '',
    articleId: '',
  },

  onLoad(options) {
    const { id, title } = options;
    if (!id) {
      this.setData({ error: '文章不存在', loading: false });
      return;
    }

    this.setData({ articleId: id });

    // 设置标题
    if (title) {
      wx.setNavigationBarTitle({ title: decodeURIComponent(title) });
    }

    this.loadArticle();
  },

  async loadArticle() {
    this.setData({ loading: true, error: '' });
    try {
      const res = await callCloudSilent('article-manage', {
        action: 'detail',
        id: this.data.articleId,
      });

      if (res.data && res.data.article) {
        const article = res.data.article;

        // 设置导航栏标题
        wx.setNavigationBarTitle({ title: article.title });

        this.setData({
          article,
          updateTimeStr: formatTime(article.updateTime || article.createTime),
          loading: false,
        });
      } else {
        this.setData({ error: '文章不存在或已下架', loading: false });
      }
    } catch (e) {
      console.error('加载文章失败:', e);
      this.setData({ error: '加载失败，请重试', loading: false });
    }
  },

  // 分享
  onShareAppMessage() {
    const { article } = this.data;
    return {
      title: article ? article.title : '查看协议',
      path: `/pages/agreement/detail?id=${this.data.articleId}`,
    };
  },
});
