// feeUnlocked 闸门端到端验证（纯 node，无需微信开发者工具 / 云环境）
// 运行： node cloudfunctions/__tests__/gate.test.js
// 覆盖医院锚点链路：medicalRecord.evaluateUnlock → costShare.canJoin
const assert = require('assert');
const { evaluateUnlock } = require('../medicalRecord/logic');
const { canJoin, canSettle } = require('../costShare/logic');

let passed = 0;
function check(name, cond) {
  assert.ok(cond, 'FAILED: ' + name);
  passed++;
  console.log('  ✓ ' + name);
}

const OWNER = 'openid-owner';
const STRANGER = 'openid-stranger';
const verifiedHospital = { _id: 'h1', name: '示例宠物医院', verified: true };
const unverifiedHospital = { _id: 'h2', name: '未认证诊所', verified: false };
const bills = ['cloud://bill1.jpg'];

console.log('\n[1] medicalRecord.evaluateUnlock —— 解锁判定');

// 非 owner 不能解锁
check('非 owner 提交 → NOT_OWNER，不解锁', (() => {
  const v = evaluateUnlock({ dog: { owners: [OWNER] }, hospital: verifiedHospital, recordNo: 'A1', billPhotos: bills, openid: STRANGER });
  return v.unlock === false && v.code === 'NOT_OWNER';
})());

// 未认证医院不能解锁
check('认证医院缺失 → HOSPITAL_NOT_VERIFIED，不解锁', (() => {
  const v = evaluateUnlock({ dog: { owners: [OWNER] }, hospital: unverifiedHospital, recordNo: 'A1', billPhotos: bills, openid: OWNER });
  return v.unlock === false && v.code === 'HOSPITAL_NOT_VERIFIED';
})());

// 缺病历号不能解锁
check('无病历号 → RECORD_INCOMPLETE，不解锁', (() => {
  const v = evaluateUnlock({ dog: { owners: [OWNER] }, hospital: verifiedHospital, recordNo: '', billPhotos: bills, openid: OWNER });
  return v.unlock === false && v.code === 'RECORD_INCOMPLETE';
})());

// 缺单据不能解锁
check('无收费单据 → RECORD_INCOMPLETE，不解锁', (() => {
  const v = evaluateUnlock({ dog: { owners: [OWNER] }, hospital: verifiedHospital, recordNo: 'A1', billPhotos: [], openid: OWNER });
  return v.unlock === false && v.code === 'RECORD_INCOMPLETE';
})());

// 三条件齐全 → 解锁
check('owner + 认证医院 + 完整记录 → 解锁', (() => {
  const v = evaluateUnlock({ dog: { owners: [OWNER] }, hospital: verifiedHospital, recordNo: 'A1', billPhotos: bills, openid: OWNER });
  return v.unlock === true && v.code === 'OK';
})());

console.log('\n[2] costShare.canJoin —— 平摊硬闸门');

// 未解锁的狗：平摊被拦
check('feeUnlocked 缺省 → FEE_LOCKED，拒绝参与', (() => {
  const g = canJoin({ owners: [OWNER] });
  return g.ok === false && g.code === 'FEE_LOCKED';
})());

check('feeUnlocked=false → FEE_LOCKED，拒绝参与', (() => {
  const g = canJoin({ owners: [OWNER], feeUnlocked: false });
  return g.ok === false && g.code === 'FEE_LOCKED';
})());

// 解锁后：平摊放行
check('feeUnlocked=true → 允许参与', (() => {
  const g = canJoin({ owners: [OWNER], feeUnlocked: true });
  return g.ok === true && g.code === 'OK';
})());

// 已离世的狗即便解锁也不接新平摊
check('feeUnlocked=true 但 deceased → DOG_DECEASED', (() => {
  const g = canJoin({ owners: [OWNER], feeUnlocked: true, status: 'deceased' });
  return g.ok === false && g.code === 'DOG_DECEASED';
})());

console.log('\n[3] costShare.canSettle —— 核销仅发起人');
check('非 owner 核销 → NOT_OWNER', canSettle({ owners: [OWNER] }, STRANGER).code === 'NOT_OWNER');
check('owner 核销 → OK', canSettle({ owners: [OWNER] }, OWNER).ok === true);

console.log('\n[4] 端到端链路：未解锁 → 挂接认证医院记录 → 解锁 → 平摊放行');
(() => {
  const dog = { owners: [OWNER], feeUnlocked: false };
  // 闸门起初关闭
  check('初始：平摊被拦', canJoin(dog).code === 'FEE_LOCKED');
  // 走解锁判定
  const v = evaluateUnlock({ dog, hospital: verifiedHospital, recordNo: 'MR-2026-001', billPhotos: bills, openid: OWNER });
  check('挂接认证医院完整记录 → 判定解锁', v.unlock === true);
  // 模拟 medicalRecord 落库把 feeUnlocked 置 true
  dog.feeUnlocked = v.unlock;
  // 闸门打开
  check('解锁后：平摊放行', canJoin(dog).ok === true);
})();

console.log('\n==============================');
console.log('全部通过：' + passed + ' 条断言');
console.log('==============================\n');
