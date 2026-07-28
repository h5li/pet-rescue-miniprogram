// dogManage —— 建/改狗档案（含 preciseLoc 分流）。需求 6.1 / 第 4 / 第 8 节
// 权限：仅 owners 或 admin 可编辑；受保护字段一律剥离；救助故事过 msgSecCheck。
// 业务编排在 ./core.js（可单测），本文件只注入真实 SDK 依赖。
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const { createDog, editDog } = require('./core');

async function getRole(openid) {
  const r = await db.collection('users').where({ openid }).limit(1).get().catch(() => ({ data: [] }));
  return (r.data[0] && r.data[0].role) || 'user';
}

// 文本内容安全：命中敏感（errCode 87014）→ pass:false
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
    addDog: async (doc) => {
      const res = await db.collection('dogs').add({ data: { ...doc, createdAt: db.serverDate() } });
      return res._id;
    },
    updateDog: async (id, patch) => {
      await db.collection('dogs').doc(id).update({ data: { ...patch, updatedAt: db.serverDate() } });
    },
    setPrivateLoc: async (dogId, loc) => {
      const existing = await db.collection('dogsPrivate').where({ dogId }).limit(1).get().catch(() => ({ data: [] }));
      if (existing.data.length) {
        await db.collection('dogsPrivate').doc(existing.data[0]._id).update({ data: { preciseLoc: loc } });
      } else {
        await db.collection('dogsPrivate').add({ data: { dogId, preciseLoc: loc } });
      }
    },
    secCheckText,
  };
}

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return { ok: false, code: 'NO_OPENID' };
  const role = await getRole(OPENID);
  const deps = makeDeps();
  const { action } = event; // create | edit

  if (action === 'create') {
    return createDog({ input: event.input || {}, openid: OPENID, role, deps });
  }
  if (action === 'edit') {
    return editDog({ dogId: event.dogId, patch: event.patch || {}, openid: OPENID, role, deps });
  }
  return { ok: false, code: 'BAD_ACTION' };
};
