// 寄养费平摊（需求 6.3）：feeUnlocked 前置闸门、登记/退出/核销、只收当月
Page({
  data: {
    dogId: '',
    feeUnlocked: false, // 读侧闸门（写侧硬校验在 costShare 云函数）
    summary: null,      // 总额/人均/参与人/核销状态
    joined: false,
  },
  onLoad(query) {
    this.setData({ dogId: query.dogId || '' });
    // TODO(P2): 读 dogs.feeUnlocked 与平摊汇总；未解锁则禁用参与入口
  },
  onJoin() {
    if (!this.data.feeUnlocked) return;
    // TODO(P2): callFn('costShare', { action:'join', dogId })  云函数内再次硬校验 feeUnlocked
  },
  onQuit() {
    // TODO(P2): callFn('costShare', { action:'quit', dogId })
  },
});
