// feeUnlocked 闸门端到端验证（纯 node，无需微信开发者工具 / 云环境）
// 覆盖医院锚点链路：medicalRecord.evaluateUnlock → costShare.canJoin
const { check, section } = require('../../test/harness');
const { evaluateUnlock } = require('../medicalRecord/logic');
const { canJoin, canSettle } = require('../costShare/logic');

const OWNER = 'openid-owner';
const STRANGER = 'openid-stranger';
const verifiedHospital = { _id: 'h1', name: '示例宠物医院', verified: true };
const unverifiedHospital = { _id: 'h2', name: '未认证诊所', verified: false };
const bills = ['cloud://bill1.jpg'];

section('[gate] medicalRecord.evaluateUnlock —— 解锁判定');
check('非 owner 提交 → NOT_OWNER，不解锁', () => {
  const v = evaluateUnlock({ dog: { owners: [OWNER] }, hospital: verifiedHospital, recordNo: 'A1', billPhotos: bills, openid: STRANGER });
  return v.unlock === false && v.code === 'NOT_OWNER';
});
check('认证医院缺失 → HOSPITAL_NOT_VERIFIED，不解锁', () => {
  const v = evaluateUnlock({ dog: { owners: [OWNER] }, hospital: unverifiedHospital, recordNo: 'A1', billPhotos: bills, openid: OWNER });
  return v.unlock === false && v.code === 'HOSPITAL_NOT_VERIFIED';
});
check('无病历号 → RECORD_INCOMPLETE，不解锁', () => {
  const v = evaluateUnlock({ dog: { owners: [OWNER] }, hospital: verifiedHospital, recordNo: '', billPhotos: bills, openid: OWNER });
  return v.unlock === false && v.code === 'RECORD_INCOMPLETE';
});
check('无收费单据 → RECORD_INCOMPLETE，不解锁', () => {
  const v = evaluateUnlock({ dog: { owners: [OWNER] }, hospital: verifiedHospital, recordNo: 'A1', billPhotos: [], openid: OWNER });
  return v.unlock === false && v.code === 'RECORD_INCOMPLETE';
});
check('owner + 认证医院 + 完整记录 → 解锁', () => {
  const v = evaluateUnlock({ dog: { owners: [OWNER] }, hospital: verifiedHospital, recordNo: 'A1', billPhotos: bills, openid: OWNER });
  return v.unlock === true && v.code === 'OK';
});

section('[gate] costShare.canJoin —— 平摊硬闸门');
check('feeUnlocked 缺省 → FEE_LOCKED', () => canJoin({ owners: [OWNER] }).code === 'FEE_LOCKED');
check('feeUnlocked=false → FEE_LOCKED', () => canJoin({ owners: [OWNER], feeUnlocked: false }).code === 'FEE_LOCKED');
check('feeUnlocked=true → 允许参与', () => canJoin({ owners: [OWNER], feeUnlocked: true }).ok === true);
check('feeUnlocked=true 但 deceased → DOG_DECEASED', () => canJoin({ owners: [OWNER], feeUnlocked: true, status: 'deceased' }).code === 'DOG_DECEASED');

section('[gate] costShare.canSettle —— 核销仅发起人');
check('非 owner 核销 → NOT_OWNER', () => canSettle({ owners: [OWNER] }, STRANGER).code === 'NOT_OWNER');
check('owner 核销 → OK', () => canSettle({ owners: [OWNER] }, OWNER).ok === true);

section('[gate] 端到端：未解锁 → 挂接认证医院记录 → 解锁 → 平摊放行');
(() => {
  const dog = { owners: [OWNER], feeUnlocked: false };
  check('初始：平摊被拦', () => canJoin(dog).code === 'FEE_LOCKED');
  const v = evaluateUnlock({ dog, hospital: verifiedHospital, recordNo: 'MR-2026-001', billPhotos: bills, openid: OWNER });
  check('挂接认证医院完整记录 → 判定解锁', () => v.unlock === true);
  dog.feeUnlocked = v.unlock;
  check('解锁后：平摊放行', () => canJoin(dog).ok === true);
})();
