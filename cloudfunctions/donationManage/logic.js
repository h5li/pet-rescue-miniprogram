// donationManage 纯逻辑（无 SDK 依赖，可单测）—— 需求 6.4 + 第 4 节
// 机构未审核不能发物资需求：发布前必须校验发布机构 verified。
function canPublishNeed(org) {
  if (!org || org.verified !== true) return { ok: false, code: 'ORG_NOT_VERIFIED' };
  return { ok: true, code: 'OK' };
}

function validateNeedInput(input) {
  if (!input || !input.title) return { ok: false, code: 'MISSING_TITLE' };
  return { ok: true, code: 'OK' };
}

// 认领判定：仅开放状态可认领
function canClaim(donation) {
  if (!donation) return { ok: false, code: 'DONATION_NOT_FOUND' };
  if (donation.status && donation.status !== 'open') return { ok: false, code: 'ALREADY_CLAIMED' };
  return { ok: true, code: 'OK' };
}

module.exports = { canPublishNeed, validateNeedInput, canClaim };
