// donationManage —— 物资需求发布/认领（TDD）。需求 6.4 + 第 4 节
// 重点覆盖：机构未审核不能发物资需求；认领后才可见 receiveInfo
const { check, section } = require('../../test/harness');
const { canPublishNeed, validateNeedInput } = require('../donationManage/logic');
const { publishNeed, claimNeed } = require('../donationManage/core');

const USER = 'openid-user';
const PUBLISHER = 'openid-pub';

function makeDeps({ org = null, secPass = true, donation = null } = {}) {
  const calls = { need: null, priv: null, claimed: null };
  return {
    calls,
    getOrg: async () => org,
    getDonation: async () => donation,
    secCheckText: async () => ({ pass: secPass }),
    addNeed: async (doc) => { calls.need = doc; return 'need-id'; },
    setNeedPrivate: async (donationId, info) => { calls.priv = { donationId, info }; },
    claim: async (donationId, openid) => { calls.claimed = { donationId, openid }; },
  };
}

section('[donationManage] logic 纯函数');
check('canPublishNeed 无机构 → ORG_NOT_VERIFIED', () => canPublishNeed(null).code === 'ORG_NOT_VERIFIED');
check('canPublishNeed 机构未审核 → ORG_NOT_VERIFIED', () => canPublishNeed({ verified: false }).code === 'ORG_NOT_VERIFIED');
check('canPublishNeed 机构已审核 → ok', () => canPublishNeed({ verified: true }).ok === true);
check('validateNeedInput 缺 title → MISSING_TITLE', () => validateNeedInput({}).code === 'MISSING_TITLE');
check('validateNeedInput 合法 → ok', () => validateNeedInput({ title: '狗粮' }).ok === true);

section('[donationManage] publishNeed —— 机构未审核不能发');
check('未登录 → NO_OPENID', async () => (await publishNeed({ input: { title: '狗粮', orgId: 'o' }, openid: '', role: 'org', deps: makeDeps({ org: { verified: true } }) })).code === 'NO_OPENID');
check('机构未审核 → ORG_NOT_VERIFIED（关键路径）', async () => (await publishNeed({ input: { title: '狗粮', orgId: 'o' }, openid: PUBLISHER, role: 'org', deps: makeDeps({ org: { verified: false } }) })).code === 'ORG_NOT_VERIFIED');
check('缺 title → MISSING_TITLE', async () => (await publishNeed({ input: { orgId: 'o' }, openid: PUBLISHER, role: 'org', deps: makeDeps({ org: { verified: true } }) })).code === 'MISSING_TITLE');
check('标题命中 msgSecCheck → CONTENT_BLOCKED', async () => (await publishNeed({ input: { title: '违规', orgId: 'o' }, openid: PUBLISHER, role: 'org', deps: makeDeps({ org: { verified: true }, secPass: false }) })).code === 'CONTENT_BLOCKED');
check('已审核机构发布 → ok + receiveInfo 分流私有', async () => {
  const deps = makeDeps({ org: { verified: true } });
  const r = await publishNeed({ input: { title: '狗粮20斤', detail: 'xx', orgId: 'o', receiveInfo: '菜鸟驿站A12' }, openid: PUBLISHER, role: 'org', deps });
  return r.ok === true && r.donationId === 'need-id' && deps.calls.need.receiveInfo === undefined && deps.calls.priv.info === '菜鸟驿站A12';
});

section('[donationManage] claimNeed');
check('认领不存在的需求 → DONATION_NOT_FOUND', async () => (await claimNeed({ donationId: 'x', openid: USER, deps: makeDeps({ donation: null }) })).code === 'DONATION_NOT_FOUND');
check('认领已被认领的需求 → ALREADY_CLAIMED', async () => (await claimNeed({ donationId: 'x', openid: USER, deps: makeDeps({ donation: { status: 'claimed', claimerOpenid: 'other' } }) })).code === 'ALREADY_CLAIMED');
check('认领开放需求 → ok + 记录认领人', async () => {
  const deps = makeDeps({ donation: { status: 'open' } });
  const r = await claimNeed({ donationId: 'x', openid: USER, deps });
  return r.ok === true && deps.calls.claimed.openid === USER;
});
