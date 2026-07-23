// transfer —— 编辑权转让发起/确认 → 改 owners/orgId
// 权限校验（需求第 8 节）：发起仅原 owners；确认仅目标 org
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  // TODO: 取 users.role，做操作级校验；UGC 过 msgSecCheck；敏感操作写 opLogs
  return { ok: false, code: 'NOT_IMPLEMENTED', fn: 'transfer', openid: OPENID };
};
