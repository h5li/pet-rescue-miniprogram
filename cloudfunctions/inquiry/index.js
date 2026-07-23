// inquiry —— 质询提交/回应/逾期介入
// 权限校验（需求第 8 节）：提问任意用户；回应仅 owners；逾期 admin
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  // TODO: 取 users.role，做操作级校验；UGC 过 msgSecCheck；敏感操作写 opLogs
  return { ok: false, code: 'NOT_IMPLEMENTED', fn: 'inquiry', openid: OPENID };
};
