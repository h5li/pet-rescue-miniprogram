// 狗狗档案详情（需求 6.1 + 6.2 动态流 + 平摊/物资/质询入口 + 医院锚点展示）
Page({
  data: {
    dogId: '',
    dog: null,
    feeUnlocked: false, // 医院锚点闸门（需求第 5 节）：控制平摊/物资/救急入口
    updates: [],        // 动态流
    hospitalName: '',   // feeUnlocked 后展示"救助医院：XX（已认证）"
    locked_tip: '',
  },

  onLoad(query) {
    this.setData({ dogId: query.id || '' });
    // TODO(P1/P2): 读取狗档案（公开投影，不含 preciseLoc），读 feeUnlocked、动态流
    // preciseLoc 需经 getRestrictedField 云函数按身份获取
  },

  goCostShare() {
    if (!this.data.feeUnlocked) return; // 读侧 UI 闸门
    wx.navigateTo({ url: `/pages/costshare/costshare?dogId=${this.data.dogId}` });
  },
  goDonation() {
    wx.navigateTo({ url: `/pages/donation/donation?dogId=${this.data.dogId}` });
  },
  goUpdates() {
    wx.navigateTo({ url: `/pages/updates/updates?dogId=${this.data.dogId}` });
  },
  goAdopt() {
    wx.navigateTo({ url: `/pages/adopt/adopt?dogId=${this.data.dogId}` });
  },
});
