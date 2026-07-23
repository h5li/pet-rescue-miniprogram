// 物资捐赠（需求 6.4）：发布需求→认领→认领后可见收件信息→确认满足
Page({
  data: { dogId: '', items: [] },
  onLoad(query) {
    this.setData({ dogId: query.dogId || '' });
    // TODO(P3): 读物资需求列表（receiveInfo 不在公开投影）
  },
  onClaim() {
    // TODO(P3): callFn('donationManage', { action:'claim', id })
    // 认领成功后云函数再返回 receiveInfo（受限字段）
  },
});
