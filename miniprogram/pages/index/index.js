// 首页 / 检索（需求 6.11）：城市、状态、健康等级、是否救急筛选
Page({
  data: {
    city: '',        // 默认定位城市（A10：冷启动单城市）
    status: '',      // dogs.status 筛选
    healthLevel: 0,  // 健康等级筛选
    urgentOnly: false,
    dogs: [],        // 列表
    loading: false,
  },

  onLoad() {
    // TODO(P1/P2): 读取公开投影的 dogs 列表，按筛选条件查询
    // const { db } = require('../../utils/cloud');
  },

  onFilterChange() {
    // TODO: 重新查询
  },

  goDetail(e) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/dog/detail?id=${id}` });
  },
});
