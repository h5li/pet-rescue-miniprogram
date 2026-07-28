// 小程序入口：初始化云开发 + 静默登录
// TODO(A3): 将 YOUR_CLOUD_ENV_ID 替换为微信开发者工具中创建的云环境 ID
App({
  globalData: {
    envId: 'YOUR_CLOUD_ENV_ID',
    session: null, // { openid, role, nickName, avatarUrl }，由 login 云函数返回
    // 兼容旧引用
    openid: null,
    role: 'user',
  },

  onLaunch() {
    if (!wx.cloud) {
      console.error('当前基础库版本过低，请升级微信客户端后使用云开发能力。');
      return;
    }
    wx.cloud.init({ env: this.globalData.envId, traceUser: true });
    this.login();
  },

  // 静默登录：拿 openid + role。回填云环境后可直接工作。
  login() {
    return wx.cloud
      .callFunction({ name: 'login' })
      .then((res) => {
        const r = (res && res.result) || {};
        if (r.ok) {
          this.globalData.session = r;
          this.globalData.openid = r.openid;
          this.globalData.role = r.role || 'user';
          if (Array.isArray(this._loginCbs)) this._loginCbs.forEach((cb) => cb(r));
        }
        return r;
      })
      .catch((err) => {
        console.error('[login] 失败（可能云环境未回填）', err);
        return { ok: false };
      });
  },

  // 页面订阅登录完成（登录可能晚于页面 onLoad）
  onLogin(cb) {
    if (this.globalData.session) return cb(this.globalData.session);
    this._loginCbs = this._loginCbs || [];
    this._loginCbs.push(cb);
  },
});
