// login —— 首登 upsert users，返回 openid + role + 脱敏资料（需求第 2/8 节）
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async () => {
  const { OPENID } = cloud.getWXContext();
  const found = await db.collection('users').where({ openid: OPENID }).get();
  let role = 'user';
  if (found.data.length === 0) {
    await db.collection('users').add({
      data: { openid: OPENID, role: 'user', realNameVerified: false, flags: {}, returnHistory: [], createdAt: db.serverDate() },
    });
  } else {
    role = found.data[0].role || 'user';
  }
  return { ok: true, openid: OPENID, role };
};
