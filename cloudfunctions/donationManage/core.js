// donationManage 编排核心（依赖注入，可单测）
// deps: { getOrg, getDonation, secCheckText, addNeed, setNeedPrivate, claim }
const { canPublishNeed, validateNeedInput, canClaim } = require('./logic');

async function publishNeed({ input = {}, openid, role, deps }) {
  if (!openid) return { ok: false, code: 'NO_OPENID' };

  // 机构未审核不能发物资需求（需求 6.4）
  const org = await deps.getOrg(input.orgId);
  const gate = canPublishNeed(org);
  if (!gate.ok) return gate;

  const v = validateNeedInput(input);
  if (!v.ok) return v;

  const sec = await deps.secCheckText(input.title + ' ' + (input.detail || ''));
  if (!sec.pass) return { ok: false, code: 'CONTENT_BLOCKED' };

  const donationId = await deps.addNeed({
    title: input.title,
    detail: input.detail || '',
    orgId: input.orgId,
    dogId: input.dogId || null,
    status: 'open',
    publisherOpenid: openid,
    claimerOpenid: null,
  });

  // 收件信息受限：分流到 donationsPrivate，认领后经 getRestrictedField 下发
  if (input.receiveInfo) {
    await deps.setNeedPrivate(donationId, input.receiveInfo);
  }
  return { ok: true, donationId };
}

async function claimNeed({ donationId, openid, deps }) {
  if (!openid) return { ok: false, code: 'NO_OPENID' };
  const donation = await deps.getDonation(donationId);
  const gate = canClaim(donation);
  if (!gate.ok) return gate;

  await deps.claim(donationId, openid);
  return { ok: true, donationId };
}

module.exports = { publishNeed, claimNeed };
