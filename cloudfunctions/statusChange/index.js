// statusChange —— 离世/退养上报与确认、异常信号检测
// 权限校验（需求第 8 节）：相关方发起 + 对方/admin 确认
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  // TODO: 取 users.role，做操作级校验；UGC 过 msgSecCheck；敏感操作写 opLogs
  return { ok: false, code: 'NOT_IMPLEMENTED', fn: 'statusChange', openid: OPENID };
};
