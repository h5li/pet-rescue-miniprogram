// orgManage —— 机构入驻申请/审核（TDD）。需求第 2 节机构入驻审核
// 覆盖：申请必填/内容安全、审核仅 admin、verified 落库、证照分流私有集合
const { check, section } = require('../../test/harness');
const { validateOrgInput, canReview } = require('../orgManage/logic');
const { applyOrg, reviewOrg } = require('../orgManage/core');

const USER = 'openid-user';
const ADMIN = 'openid-admin';

function makeDeps({ secPass = true } = {}) {
  const calls = { org: null, priv: null, verified: null, logged: [] };
  return {
    calls,
    secCheckText: async () => ({ pass: secPass }),
    addOrg: async (doc) => { calls.org = doc; return 'org-id'; },
    setOrgPrivate: async (orgId, priv) => { calls.priv = { orgId, ...priv }; },
    setVerified: async (orgId, verified) => { calls.verified = { orgId, verified }; },
    opLog: async (entry) => { calls.logged.push(entry); },
  };
}

section('[orgManage] logic 纯函数');
check('validateOrgInput 缺 name → MISSING_NAME', () => validateOrgInput({ contact: 'a' }).code === 'MISSING_NAME');
check('validateOrgInput 缺 contact → MISSING_CONTACT', () => validateOrgInput({ name: '小院' }).code === 'MISSING_CONTACT');
check('validateOrgInput 合法 → ok', () => validateOrgInput({ name: '小院', contact: '13800000000' }).ok === true);
check('canReview 非 admin → false', () => canReview('user') === false);
check('canReview admin → true', () => canReview('admin') === true);

section('[orgManage] applyOrg');
check('未登录 → NO_OPENID', async () => (await applyOrg({ input: { name: '小院', contact: 'x' }, openid: '', deps: makeDeps() })).code === 'NO_OPENID');
check('缺 name → MISSING_NAME', async () => (await applyOrg({ input: { contact: 'x' }, openid: USER, deps: makeDeps() })).code === 'MISSING_NAME');
check('简介命中 msgSecCheck → CONTENT_BLOCKED', async () => (await applyOrg({ input: { name: '小院', contact: 'x', intro: '违规' }, openid: USER, deps: makeDeps({ secPass: false }) })).code === 'CONTENT_BLOCKED');
check('happy path → ok + orgId + verified:false', async () => {
  const deps = makeDeps();
  const r = await applyOrg({ input: { name: '暖心小院', contact: '138', intro: '正规', proofFiles: ['f.jpg'] }, openid: USER, deps });
  return r.ok === true && r.orgId === 'org-id' && deps.calls.org.verified === false && deps.calls.org.adminOpenid === USER;
});
check('证照/联系人分流到私有集合（不入公开 org 文档）', async () => {
  const deps = makeDeps();
  await applyOrg({ input: { name: '暖心小院', contact: '138xxxx', intro: '正规', proofFiles: ['f.jpg'] }, openid: USER, deps });
  return deps.calls.priv && deps.calls.priv.contact === '138xxxx' && Array.isArray(deps.calls.priv.proofFiles) && deps.calls.org.proofFiles === undefined;
});

section('[orgManage] reviewOrg（仅 admin）');
check('非 admin 审核被拒 → FORBIDDEN_ADMIN_ONLY', async () => (await reviewOrg({ orgId: 'org-id', verified: true, openid: USER, role: 'user', deps: makeDeps() })).code === 'FORBIDDEN_ADMIN_ONLY');
check('缺 orgId → MISSING_ORG_ID', async () => (await reviewOrg({ verified: true, openid: ADMIN, role: 'admin', deps: makeDeps() })).code === 'MISSING_ORG_ID');
check('admin 审核通过 → verified=true 落库 + opLog', async () => {
  const deps = makeDeps();
  const r = await reviewOrg({ orgId: 'org-id', verified: true, openid: ADMIN, role: 'admin', deps });
  return r.ok === true && deps.calls.verified.verified === true && deps.calls.logged.length === 1;
});
check('admin 驳回 → verified=false', async () => {
  const deps = makeDeps();
  await reviewOrg({ orgId: 'org-id', verified: false, openid: ADMIN, role: 'admin', deps });
  return deps.calls.verified.verified === false;
});
