// 动态发布 / 浏览（需求 6.2）：图文动态、账单照片，全过 msgSecCheck
Page({
  data: { dogId: '', updates: [], canPost: false }, // canPost: 仅 owners
  onLoad(query) {
    this.setData({ dogId: query.dogId || '' });
    // TODO(P2): 读动态流；判断当前用户是否 owner → canPost
  },
  onPost() {
    // TODO(P2): 走 updatePost 云函数（文本 msgSecCheck、图片 imgSecCheck），
    // 成功后刷新 dogs.lastUpdateAt / 复位 stale（断粮机制 6.6）
  },
});
