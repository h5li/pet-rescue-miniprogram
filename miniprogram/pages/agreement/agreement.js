// 协议静态页：按 query type 渲染用户/隐私/领养/寄养协议
// 用法：wx.navigateTo({ url: '/pages/agreement/agreement?type=user' })
const { getAgreement } = require('../../constants/agreements');

Page({
  data: {
    found: true,
    title: '',
    updatedAt: '',
    sections: [],
  },

  onLoad(query) {
    const a = getAgreement(query && query.type);
    if (!a) {
      this.setData({ found: false });
      wx.setNavigationBarTitle({ title: '协议' });
      return;
    }
    this.setData({ found: true, title: a.title, updatedAt: a.updatedAt, sections: a.sections });
    wx.setNavigationBarTitle({ title: a.title });
  },
});
