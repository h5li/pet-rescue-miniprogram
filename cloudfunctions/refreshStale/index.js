// refreshStale —— 定时扫描 lastUpdateAt 超 staleDays → stale=true（断粮 6.6）
// 权限校验（需求第 8 节）：系统触发器，无用户身份
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  // TODO: 取 users.role，做操作级校验；UGC 过 msgSecCheck；敏感操作写 opLogs
  return { ok: false, code: 'NOT_IMPLEMENTED', fn: 'refreshStale', openid: OPENID };
};
