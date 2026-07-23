// 领养申请与回访（需求 6.7）；离世上报 6.8 / 退养 6.9 入口
Page({
  data: { dogId: '', myAdoption: null },
  onLoad(query) {
    this.setData({ dogId: query.dogId || '' });
    // TODO(P3): 读当前用户对该狗的申请/领养状态
  },
  onApply() {
    // TODO(P3): 提交申请表（文本 msgSecCheck）→ adoption 云函数；视频家访登记
  },
  onFollowUp() {
    // TODO(P3): 提交第 1/3/6/12 月回访近况
  },
  onReportDeath() {
    // TODO(P3): 离世上报 → statusChange 云函数
  },
  onReturn() {
    // TODO(P3): 退养发起 → statusChange 云函数
  },
});
