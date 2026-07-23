// getRestrictedField —— 受限字段按身份下发（需求第 4/8 节）
// 支持 field: 'preciseLoc'（狗精确地址） | 'receiveInfo'（物资收件信息）
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const { authorizePreciseLoc, authorizeReceiveInfo } = require('./logic');

async function getRole(openid) {
  const r = await db.collection('users').where({ openid }).limit(1).get().catch(() => ({ data: [] }));
  return (r.data[0] && r.data[0].role) || 'user';
}

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return { ok: false, code: 'NO_OPENID' };
  const role = await getRole(OPENID);
  const { field, dogId, donationId } = event;

  if (field === 'preciseLoc') {
    const dogRes = await db.collection('dogs').doc(dogId).get().catch(() => null);
    const dog = dogRes && dogRes.data;
    const auth = authorizePreciseLoc({ dog, openid: OPENID, role });
    if (!auth.allowed) return { ok: false, code: auth.code };
    const priv = await db.collection('dogsPrivate').where({ dogId }).limit(1).get().catch(() => ({ data: [] }));
    return { ok: true, field, value: (priv.data[0] && priv.data[0].preciseLoc) || null };
  }

  if (field === 'receiveInfo') {
    const dRes = await db.collection('donations').doc(donationId).get().catch(() => null);
    const donation = dRes && dRes.data;
    const auth = authorizeReceiveInfo({ donation, openid: OPENID, role });
    if (!auth.allowed) return { ok: false, code: auth.code };
    const priv = await db.collection('donationsPrivate').where({ donationId }).limit(1).get().catch(() => ({ data: [] }));
    return { ok: true, field, value: (priv.data[0] && priv.data[0].receiveInfo) || null };
  }

  return { ok: false, code: 'UNSUPPORTED_FIELD' };
};
