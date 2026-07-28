// orgManage —— 机构入驻申请/审核（需求第 2 节）
// 申请：任意登录用户；审核：仅 admin。编排在 ./core.js（可单测）。
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const { applyOrg, reviewOrg } = require('./core');

async function getRole(openid) {
  const r = await db.collection('users').where({ openid }).limit(1).get().catch(() => ({ data: [] }));
  return (r.data[0] && r.data[0].role) || 'user';
}

async function secCheckText(content) {
  if (!content) return { pass: true };
  try {
    await cloud.openapi.security.msgSecCheck({ content });
    return { pass: true };
  } catch (e) {
    return { pass: false, code: e.errCode || e.errcode };
  }
}

function makeDeps() {
  return {
    secCheckText,
    addOrg: async (doc) => {
      const res = await db.collection('orgs').add({ data: { ...doc, createdAt: db.serverDate() } });
      return res._id;
    },
    setOrgPrivate: async (orgId, priv) => {
      await db.collection('orgsPrivate').add({ data: { orgId, ...priv, createdAt: db.serverDate() } });
    },
    setVerified: async (orgId, verified) => {
      await db.collection('orgs').doc(orgId).update({ data: { verified, verifiedAt: db.serverDate() } });
    },
    opLog: async (entry) => {
      await db.collection('opLogs').add({ data: { ...entry, createdAt: db.serverDate() } }).catch(() => {});
    },
  };
}

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return { ok: false, code: 'NO_OPENID' };
  const role = await getRole(OPENID);
  const deps = makeDeps();
  const { action } = event; // apply | review

  if (action === 'apply') {
    return applyOrg({ input: event.input || {}, openid: OPENID, deps });
  }
  if (action === 'review') {
    return reviewOrg({ orgId: event.orgId, verified: event.verified, openid: OPENID, role, deps });
  }
  return { ok: false, code: 'BAD_ACTION' };
};
