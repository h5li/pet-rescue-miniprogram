// orgManage 编排核心（依赖注入，可单测）
// deps: { secCheckText, addOrg, setOrgPrivate, setVerified, opLog }
const { validateOrgInput, canReview, buildOrgPublic } = require('./logic');

async function applyOrg({ input = {}, openid, deps }) {
  if (!openid) return { ok: false, code: 'NO_OPENID' };
  const v = validateOrgInput(input);
  if (!v.ok) return v;

  if (input.intro) {
    const sec = await deps.secCheckText(input.intro);
    if (!sec.pass) return { ok: false, code: 'CONTENT_BLOCKED' };
  }

  const pub = buildOrgPublic(input, openid);
  const orgId = await deps.addOrg(pub);
  // 联系人 / 证照文件下沉到 orgsPrivate（read:false）
  await deps.setOrgPrivate(orgId, {
    contact: input.contact,
    proofFiles: input.proofFiles || [],
  });
  return { ok: true, orgId };
}

async function reviewOrg({ orgId, verified, openid, role, deps }) {
  if (!openid) return { ok: false, code: 'NO_OPENID' };
  if (!canReview(role)) return { ok: false, code: 'FORBIDDEN_ADMIN_ONLY' };
  if (!orgId) return { ok: false, code: 'MISSING_ORG_ID' };

  await deps.setVerified(orgId, !!verified);
  await deps.opLog({ action: 'ORG_REVIEW', orgId, verified: !!verified, operator: openid });
  return { ok: true, orgId, verified: !!verified };
}

module.exports = { applyOrg, reviewOrg };
