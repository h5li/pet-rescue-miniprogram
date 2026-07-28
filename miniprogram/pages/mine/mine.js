// 我的（登录态、我的捐助近况流、机构入口、管理员入口）
const { mineViewModel } = require('../../utils/roleView');

Page({
  data: {
    loggedIn: false,
    role: 'user',
    nickName: '',
    showOrgEntry: false,
    showAdminEntry: false,
    myDonatedDogs: [], // 曾捐助小狗近况流（需求 6.2）
  },

  onLoad() {
    const app = getApp();
    // 登录可能晚于 onLoad，订阅完成后刷新视图模型
    app.onLogin((session) => this.applySession(session));
    // 首屏若已就绪也先渲染一次
    this.applySession(app.globalData.session);
  },

  applySession(session) {
    this.setData(mineViewModel(session));
    // TODO(P2): 读“我曾捐助的小狗”近况流
  },

  goOrgEntry() {
    // TODO(P1 尾): 机构入驻申请页（调用 orgManage action=apply）
    wx.showToast({ title: '机构入驻（待接页面）', icon: 'none' });
  },
  goAdmin() {
    if (!this.data.showAdminEntry) return;
    // TODO(P1 尾): 最简管理页（医院库/机构审核/config）
    wx.showToast({ title: '管理后台（待接页面）', icon: 'none' });
  },
});
