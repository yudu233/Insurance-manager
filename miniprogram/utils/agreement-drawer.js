// utils/agreement-drawer.js
// 协议抽屉的共享逻辑 — privacy-popup 和 index 页面都复用这里
const { callCloudSilent } = require('./request');

const drawerInitData = {
  drawerVisible: false,
  drawerTitle: '',
  drawerDate: '',
  drawerContent: '',
  drawerLoading: false,
  drawerError: '',
  articleList: [],
};

const drawerMethods = {
  // 预加载文章列表，取所有 published 文章
  preloadArticles() {
    callCloudSilent('article-manage', {
      action: 'list',
      status: 'published',
      limit: 20,
    }).then(res => {
      if (res.data && res.data.list) {
        this.setData({ articleList: res.data.list });
      }
    }).catch(() => {});
  },

  // 点击协议链接 → 打开抽屉并调 detail 接口
  openDrawer(e) {
    const id = e.currentTarget.dataset.id;
    const title = e.currentTarget.dataset.title;
    this.setData({
      drawerVisible: true,
      drawerTitle: title,
      drawerDate: '',
      drawerContent: '',
      drawerLoading: true,
      drawerError: '',
    });

    callCloudSilent('article-manage', { action: 'detail', id }).then(res => {
      const article = res.data && res.data.article;
      if (article) {
        const d = article.updateTime || article.createTime;
        let dateStr = '';
        if (d) {
          const dt = d instanceof Date ? d : new Date(d);
          dateStr = `${dt.getFullYear()}年${dt.getMonth() + 1}月${dt.getDate()}日生效`;
        }
        this.setData({
          drawerTitle: article.title,
          drawerDate: dateStr,
          drawerContent: article.content || '',
          drawerLoading: false,
        });
      } else {
        this.setData({ drawerLoading: false, drawerError: '内容不存在或已下架' });
      }
    }).catch(() => {
      this.setData({ drawerLoading: false, drawerError: '加载失败，请重试' });
    });
  },

  closeDrawer() {
    this.setData({ drawerVisible: false });
  },
};

module.exports = { drawerInitData, drawerMethods };
