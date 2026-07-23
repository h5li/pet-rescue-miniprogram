// adminManage —— 改 config、封禁、裁决、处理异常标记
// 权限校验（需求第 8 节）：仅 admin；全程 opLogs
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  // TODO: 取 users.role，做操作级校验；UGC 过 msgSecCheck；敏感操作写 opLogs
  return { ok: false, code: 'NOT_IMPLEMENTED', fn: 'adminManage', openid: OPENID };
};
