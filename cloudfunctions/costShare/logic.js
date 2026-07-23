// 平摊闸门判定（纯函数，无 SDK 依赖，可单测）—— 需求 6.3 + 第 5 节
// 写侧硬闸门：未解锁（feeUnlocked!==true）一律不得参与平摊。
function canJoin(dog) {
  if (!dog) return { ok: false, code: 'DOG_NOT_FOUND' };
  if (dog.feeUnlocked !== true) return { ok: false, code: 'FEE_LOCKED' };
  if (dog.status === 'deceased') return { ok: false, code: 'DOG_DECEASED' };
  return { ok: true, code: 'OK' };
}

// 核销仅平摊发起人（owner）
function canSettle(dog, openid) {
  if (!dog) return { ok: false, code: 'DOG_NOT_FOUND' };
  const isOwner = Array.isArray(dog.owners) && dog.owners.includes(openid);
  if (!isOwner) return { ok: false, code: 'NOT_OWNER' };
  return { ok: true, code: 'OK' };
}

module.exports = { canJoin, canSettle };
