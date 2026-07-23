// login —— 首登 upsert users，返回 openid + role + 脱敏资料（需求第 2/8 节）
// 身份一律服务端取，绝不信任前端传入的 openid/role。
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event = {}) => {
  const { OPENID, APPID, UNIONID } = cloud.getWXContext();
  if (!OPENID) return { ok: false, code: 'NO_OPENID' };

  const { profile } = event; // 前端 wx.getUserProfile 拿到的 { nickName, avatarUrl }，可选
  const coll = db.collection('users');
  const found = await coll.where({ openid: OPENID }).limit(1).get();

  let user;
  if (found.data.length === 0) {
    const doc = {
      openid: OPENID,
      unionid: UNIONID || null,
      appid: APPID || null,
      role: 'user',
      realNameVerified: false,
      phone: '',
      nickName: (profile && profile.nickName) || '',
      avatarUrl: (profile && profile.avatarUrl) || '',
      flags: {},
      returnHistory: [],
      createdAt: db.serverDate(),
      updatedAt: db.serverDate(),
    };
    const res = await coll.add({ data: doc });
    user = { _id: res._id, ...doc };
  } else {
    user = found.data[0];
    // 若带了新 profile，顺手更新昵称头像（非敏感）
    if (profile && (profile.nickName || profile.avatarUrl)) {
      await coll.doc(user._id).update({
        data: {
          nickName: profile.nickName || user.nickName || '',
          avatarUrl: profile.avatarUrl || user.avatarUrl || '',
          updatedAt: db.serverDate(),
        },
      });
    }
  }

  // 只回脱敏字段：不下发 phone / flags 细节
  return {
    ok: true,
    openid: OPENID,
    role: user.role || 'user',
    realNameVerified: !!user.realNameVerified,
    nickName: user.nickName || '',
    avatarUrl: user.avatarUrl || '',
  };
};
