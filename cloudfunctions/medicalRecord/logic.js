// 医院锚点解锁判定（纯函数，无 SDK 依赖，可单测）—— 需求第 5 节核心
// feeUnlocked 的唯一判定来源。写入由 index.js 完成，判定在此。
//
// 解锁三条件（全满足 → feeUnlocked=true）：
//   1. 调用者 ∈ dog.owners
//   2. 挂接医院在认证白名单（hospital.verified === true）
//   3. 记录完整：病历号非空 + 至少一张收费单据
function evaluateUnlock({ dog, hospital, recordNo, billPhotos, openid }) {
  if (!dog) return { unlock: false, code: 'DOG_NOT_FOUND' };

  const isOwner = Array.isArray(dog.owners) && dog.owners.includes(openid);
  if (!isOwner) return { unlock: false, code: 'NOT_OWNER', isOwner };

  const hospitalVerified = !!(hospital && hospital.verified === true);
  const complete = !!recordNo && Array.isArray(billPhotos) && billPhotos.length >= 1;

  if (!hospitalVerified) {
    return { unlock: false, code: 'HOSPITAL_NOT_VERIFIED', isOwner, hospitalVerified, complete };
  }
  if (!complete) {
    return { unlock: false, code: 'RECORD_INCOMPLETE', isOwner, hospitalVerified, complete };
  }
  return { unlock: true, code: 'OK', isOwner, hospitalVerified, complete };
}

module.exports = { evaluateUnlock };
