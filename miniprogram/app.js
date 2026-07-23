// 小程序入口：初始化云开发
// TODO(A3): 将 YOUR_CLOUD_ENV_ID 替换为微信开发者工具中创建的云环境 ID
App({
  globalData: {
    envId: 'YOUR_CLOUD_ENV_ID',
    openid: null,
    role: 'user', // user | rescuer | org | admin，由 login 云函数返回
    userInfo: null,
  },

  onLaunch() {
    if (!wx.cloud) {
      console.error('当前基础库版本过低，请升级微信客户端后使用云开发能力。');
      return;
    }
    wx.cloud.init({
      env: this.globalData.envId,
      traceUser: true,
    });
    // 静默登录：拿 openid + role（骨架阶段仅占位，P1 接入 login 云函数）
    // wx.cloud.callFunction({ name: 'login' }).then(res => { ... })
  },
});
