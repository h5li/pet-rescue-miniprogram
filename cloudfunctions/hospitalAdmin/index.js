// hospitalAdmin —— 认证医院白名单维护（需求第 5 节）
// 仅 admin 可操作。公开字段进 hospitals；证照/回访电话等进 hospitalsPrivate。
// 单方核验：管理员据《动物诊疗许可证》证照号 + 地址 + 电话回访核实后置 verified。
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

async function assertAdmin(openid) {
  const r = await db.collection('users').where({ openid }).limit(1).get().catch(() => ({ data: [] }));
  return (r.data[0] && r.data[0].role) === 'admin';
}

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return { ok: false, code: 'NO_OPENID' };
  if (!(await assertAdmin(OPENID))) return { ok: false, code: 'FORBIDDEN_ADMIN_ONLY' };

  const { action } = event; // create | setVerified | list

  if (action === 'create') {
    const { name, city, licenseNo, phone, address } = event;
    if (!name || !licenseNo) return { ok: false, code: 'MISSING_FIELDS' };
    // 公开投影
    const res = await db.collection('hospitals').add({
      data: { name, city: city || '', verified: false, createdAt: db.serverDate() },
    });
    const hospitalId = res._id;
    // 私有证照信息
    await db.collection('hospitalsPrivate').add({
      data: { hospitalId, licenseNo, phone: phone || '', address: address || '', createdAt: db.serverDate() },
    });
    await db.collection('opLogs').add({
      data: { action: 'HOSPITAL_CREATE', hospitalId, operator: OPENID, createdAt: db.serverDate() },
    }).catch(() => {});
    return { ok: true, hospitalId };
  }

  if (action === 'setVerified') {
    const { hospitalId, verified } = event;
    if (!hospitalId) return { ok: false, code: 'MISSING_HOSPITAL_ID' };
    await db.collection('hospitals').doc(hospitalId).update({
      data: { verified: !!verified, verifiedAt: db.serverDate() },
    });
    await db.collection('opLogs').add({
      data: { action: 'HOSPITAL_VERIFY', hospitalId, verified: !!verified, operator: OPENID, createdAt: db.serverDate() },
    }).catch(() => {});
    return { ok: true, hospitalId, verified: !!verified };
  }

  if (action === 'list') {
    const { city } = event;
    const q = city ? { city } : {};
    const res = await db.collection('hospitals').where(q).limit(100).get().catch(() => ({ data: [] }));
    return { ok: true, hospitals: res.data };
  }

  return { ok: false, code: 'BAD_ACTION' };
};
