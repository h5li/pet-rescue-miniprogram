// 救急（需求 6.5）：平摊人数 < 阈值 或 救助人标记"经费紧张"触发，曝光加权
Page({
  data: { dogs: [] },
  onLoad() {
    // TODO(P2): 读 urgent=true 的狗，按曝光加权排序
  },
  goDetail(e) {
    wx.navigateTo({ url: `/pages/dog/detail?id=${e.currentTarget.dataset.id}` });
  },
});
