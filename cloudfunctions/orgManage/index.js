// orgManage —— 机构入驻申请/审核
// 权限校验（需求第 8 节）：申请任意登录用户；审核仅 admin
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  // TODO: 取 users.role，做操作级校验；UGC 过 msgSecCheck；敏感操作写 opLogs
  return { ok: false, code: 'NOT_IMPLEMENTED', fn: 'orgManage', openid: OPENID };
};
