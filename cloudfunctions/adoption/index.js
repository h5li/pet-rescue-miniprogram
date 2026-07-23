// adoption —— 领养申请/家访/审批/回访提交与逾期标记
// 权限校验（需求第 8 节）：审批仅 owners；回访仅申请人
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  // TODO: 取 users.role，做操作级校验；UGC 过 msgSecCheck；敏感操作写 opLogs
  return { ok: false, code: 'NOT_IMPLEMENTED', fn: 'adoption', openid: OPENID };
};
