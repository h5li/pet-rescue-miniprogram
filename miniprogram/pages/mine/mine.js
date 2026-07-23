// 我的（登录、我的捐助近况流、机构入口、管理员入口）
Page({
  data: {
    openid: null,
    role: 'user',
    myDonatedDogs: [], // 曾捐助小狗近况流（需求 6.2）
  },
  onLoad() {
    const app = getApp();
    this.setData({ openid: app.globalData.openid, role: app.globalData.role });
    // TODO(P1): login 云函数静默登录 + 读我的捐助近况流
  },
  goOrgEntry() {
    // TODO(P1): 机构入驻申请页
  },
  goAdmin() {
    // TODO(P1): 仅 role==='admin' 可见的最简管理页（医院库/机构审核/config）
  },
});
