// orgManage 纯逻辑（无 SDK 依赖，可单测）—— 需求第 2 节机构入驻
function validateOrgInput(input) {
  if (!input || !input.name) return { ok: false, code: 'MISSING_NAME' };
  if (!input.contact) return { ok: false, code: 'MISSING_CONTACT' };
  return { ok: true, code: 'OK' };
}

function canReview(role) {
  return role === 'admin';
}

// 建机构公开文档（不含 contact/proofFiles，受限内容分流 orgsPrivate）
function buildOrgPublic(input, openid) {
  return {
    name: input.name,
    intro: input.intro || '',
    verified: false,
    dogIds: [],
    adminOpenid: openid,
  };
}

module.exports = { validateOrgInput, canReview, buildOrgPublic };
