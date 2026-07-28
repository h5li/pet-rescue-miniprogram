// updatePost —— 发动态并刷新 lastUpdateAt / 复位 stale（需求 6.2 / 6.6）
// 权限：仅 owners/admin；文字过 msgSecCheck。编排在 ./core.js（可单测）。
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const { postUpdate } = require('./core');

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
    getDog: async (id) => {
      const r = await db.collection('dogs').doc(id).get().catch(() => null);
      return r && r.data;
    },
    secCheckText,
    addUpdate: async (doc) => {
      const res = await db.collection('updates').add({ data: { ...doc, createdAt: db.serverDate() } });
      return res._id;
    },
    touchDog: async (dogId) => {
      await db.collection('dogs').doc(dogId).update({ data: { lastUpdateAt: db.serverDate(), stale: false } });
    },
  };
}

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return { ok: false, code: 'NO_OPENID' };
  const role = await getRole(OPENID);
  return postUpdate({ event, openid: OPENID, role, deps: makeDeps() });
};
