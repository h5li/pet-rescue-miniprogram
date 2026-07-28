// updatePost —— 发动态（TDD）。需求 6.2 / 6.6 断粮机制
// 覆盖：owner 权限、空内容、msgSecCheck 拦截、发布后刷新 lastUpdateAt + 复位 stale
const { check, section } = require('../../test/harness');
const { canPost, validateUpdate } = require('../updatePost/logic');
const { postUpdate } = require('../updatePost/core');

const OWNER = 'openid-owner';
const STRANGER = 'openid-stranger';

function makeDeps({ dog = { owners: [OWNER] }, secPass = true } = {}) {
  const calls = { added: null, touched: false };
  return {
    calls,
    getDog: async () => dog,
    secCheckText: async () => ({ pass: secPass }),
    addUpdate: async (doc) => { calls.added = doc; return 'update-id'; },
    touchDog: async () => { calls.touched = true; },
  };
}

section('[updatePost] logic 纯函数');
check('canPost 非 owner → NOT_OWNER', () => canPost({ dog: { owners: [OWNER] }, openid: STRANGER, role: 'user' }).code === 'NOT_OWNER');
check('canPost admin 放行', () => canPost({ dog: { owners: [OWNER] }, openid: STRANGER, role: 'admin' }).ok === true);
check('canPost 狗不存在 → DOG_NOT_FOUND', () => canPost({ dog: null, openid: OWNER, role: 'user' }).code === 'DOG_NOT_FOUND');
check('validateUpdate 空内容且无图 → EMPTY', () => validateUpdate({ content: '', photos: [] }).code === 'EMPTY');
check('validateUpdate 有文字 → ok', () => validateUpdate({ content: '今天复诊' }).ok === true);
check('validateUpdate 仅图片 → ok', () => validateUpdate({ content: '', photos: ['a.jpg'] }).ok === true);

section('[updatePost] postUpdate 编排');
check('未登录 → NO_OPENID', async () => (await postUpdate({ event: { dogId: 'd', content: 'x' }, openid: '', role: 'user', deps: makeDeps() })).code === 'NO_OPENID');
check('狗不存在 → DOG_NOT_FOUND', async () => (await postUpdate({ event: { dogId: 'd', content: 'x' }, openid: OWNER, role: 'user', deps: makeDeps({ dog: null }) })).code === 'DOG_NOT_FOUND');
check('非 owner 发动态被拒 → NOT_OWNER', async () => (await postUpdate({ event: { dogId: 'd', content: 'x' }, openid: STRANGER, role: 'user', deps: makeDeps() })).code === 'NOT_OWNER');
check('空动态 → EMPTY', async () => (await postUpdate({ event: { dogId: 'd', content: '', photos: [] }, openid: OWNER, role: 'user', deps: makeDeps() })).code === 'EMPTY');
check('内容命中 msgSecCheck → CONTENT_BLOCKED', async () => (await postUpdate({ event: { dogId: 'd', content: '违规' }, openid: OWNER, role: 'user', deps: makeDeps({ secPass: false }) })).code === 'CONTENT_BLOCKED');
check('happy path → ok + 落库 + 刷新 lastUpdateAt/复位 stale', async () => {
  const deps = makeDeps();
  const r = await postUpdate({ event: { dogId: 'd', content: '今天精神好', photos: ['p.jpg'], billPhotos: ['b.jpg'] }, openid: OWNER, role: 'user', deps });
  return r.ok === true && deps.calls.added && deps.calls.added.content === '今天精神好' && deps.calls.touched === true;
});
