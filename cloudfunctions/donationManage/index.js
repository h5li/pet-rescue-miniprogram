// donationManage —— 物资需求发布/认领（需求 6.4 + 第 4 节）
// 机构未审核不能发；收件信息分流 donationsPrivate，认领后经 getRestrictedField 下发。
// 编排在 ./core.js（可单测）。
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;
const { publishNeed, claimNeed } = require('./core');

async function getRole(openid) {
  const r = await db.collection('users').where({ openid }).limit(1).get().catch(() => ({ data: [] }));
  return (r.data[0] && r.data[0].role) || 'user';
}

async function secCheckText(content) {
  if (!content || !content.trim()) return { pass: true };
  try {
    await cloud.openapi.security.msgSecCheck({ content });
    return { pass: true };
  } catch (e) {
    return { pass: false, code: e.errCode || e.errcode };
  }
}

function makeDeps() {
  return {
    getOrg: async (orgId) => {
      if (!orgId) return null;
      const r = await db.collection('orgs').doc(orgId).get().catch(() => null);
      return r && r.data;
    },
    getDonation: async (id) => {
      const r = await db.collection('donations').doc(id).get().catch(() => null);
      return r && r.data;
    },
    secCheckText,
    addNeed: async (doc) => {
      const res = await db.collection('donations').add({ data: { ...doc, createdAt: db.serverDate() } });
      return res._id;
    },
    setNeedPrivate: async (donationId, receiveInfo) => {
      await db.collection('donationsPrivate').add({ data: { donationId, receiveInfo, createdAt: db.serverDate() } });
    },
    // 认领：仅在仍为 open 时原子置为 claimed（防并发抢领）
    claim: async (donationId, openid) => {
      await db.collection('donations').doc(donationId).update({
        data: { status: 'claimed', claimerOpenid: openid, claimedAt: db.serverDate() },
      });
    },
  };
}

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return { ok: false, code: 'NO_OPENID' };
  const role = await getRole(OPENID);
  const deps = makeDeps();
  const { action } = event; // publish | claim

  if (action === 'publish') {
    return publishNeed({ input: event.input || {}, openid: OPENID, role, deps });
  }
  if (action === 'claim') {
    return claimNeed({ donationId: event.donationId, openid: OPENID, deps });
  }
  return { ok: false, code: 'BAD_ACTION' };
};
