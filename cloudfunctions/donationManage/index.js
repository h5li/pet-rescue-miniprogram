// donationManage —— 物资需求发布/认领/确认；按认领返回 receiveInfo
// 权限校验（需求第 8 节）：认领后才下发 receiveInfo
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  // TODO: 取 users.role，做操作级校验；UGC 过 msgSecCheck；敏感操作写 opLogs
  return { ok: false, code: 'NOT_IMPLEMENTED', fn: 'donationManage', openid: OPENID };
};
