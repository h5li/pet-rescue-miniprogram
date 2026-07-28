// dogManage —— 狗档案建/改（TDD）
// 覆盖：必填校验、内容安全拦截、owner/admin 权限、受保护字段不可越权改、preciseLoc 分流
const { check, section } = require('../../test/harness');
const { validateDogInput, canEditDog, buildNewDog, stripProtected } = require('../dogManage/logic');
const { createDog, editDog } = require('../dogManage/core');

const OWNER = 'openid-owner';
const STRANGER = 'openid-stranger';

// 伪造依赖：记录副作用，secCheck 可配置命中
function makeDeps({ dog = null, secPass = true } = {}) {
  const calls = { added: null, updated: null, privateLoc: null, secChecked: [] };
  return {
    calls,
    getDog: async () => dog,
    addDog: async (doc) => { calls.added = doc; return 'dog-new-id'; },
    updateDog: async (id, patch) => { calls.updated = { id, patch }; },
    setPrivateLoc: async (dogId, loc) => { calls.privateLoc = { dogId, loc }; },
    secCheckText: async (text) => { calls.secChecked.push(text); return { pass: secPass }; },
  };
}

section('[dogManage] logic 纯函数');
check('validateDogInput 缺 name → MISSING_NAME', () => validateDogInput({ city: '北京' }).code === 'MISSING_NAME');
check('validateDogInput 缺 city → MISSING_CITY', () => validateDogInput({ name: '小白' }).code === 'MISSING_CITY');
check('validateDogInput 合法 → ok', () => validateDogInput({ name: '小白', city: '北京' }).ok === true);
check('canEditDog 非 owner → NOT_OWNER', () => canEditDog({ dog: { owners: [OWNER] }, openid: STRANGER, role: 'user' }).code === 'NOT_OWNER');
check('canEditDog admin 放行', () => canEditDog({ dog: { owners: [OWNER] }, openid: STRANGER, role: 'admin' }).ok === true);
check('canEditDog 狗不存在 → DOG_NOT_FOUND', () => canEditDog({ dog: null, openid: OWNER, role: 'user' }).code === 'DOG_NOT_FOUND');
check('buildNewDog 设 owners/feeUnlocked=false/status=rescuing', () => {
  const d = buildNewDog({ name: '小白', city: '北京' }, OWNER);
  return d.owners[0] === OWNER && d.feeUnlocked === false && d.status === 'rescuing' && d.sharerCount === 0 && d.urgent === false;
});
check('buildNewDog 不含 preciseLoc（受限字段分流）', () => buildNewDog({ name: '小白', city: '北京', preciseLoc: 'x' }, OWNER).preciseLoc === undefined);
check('stripProtected 移除 feeUnlocked/owners/status/urgent/sharerCount', () => {
  const c = stripProtected({ name: 'n', feeUnlocked: true, owners: ['x'], status: 'adopted', urgent: true, sharerCount: 9 });
  return c.name === 'n' && c.feeUnlocked === undefined && c.owners === undefined && c.status === undefined && c.urgent === undefined && c.sharerCount === undefined;
});

section('[dogManage] createDog');
check('未登录 → NO_OPENID', async () => {
  const r = await createDog({ input: { name: '小白', city: '北京' }, openid: '', role: 'user', deps: makeDeps() });
  return r.code === 'NO_OPENID';
});
check('缺 name → MISSING_NAME', async () => {
  const r = await createDog({ input: { city: '北京' }, openid: OWNER, role: 'user', deps: makeDeps() });
  return r.code === 'MISSING_NAME';
});
check('rescueStory 命中 msgSecCheck → CONTENT_BLOCKED', async () => {
  const r = await createDog({ input: { name: '小白', city: '北京', rescueStory: '违规' }, openid: OWNER, role: 'user', deps: makeDeps({ secPass: false }) });
  return r.code === 'CONTENT_BLOCKED';
});
check('happy path → ok + dogId + owners=[openid]', async () => {
  const deps = makeDeps();
  const r = await createDog({ input: { name: '小白', city: '北京', rescueStory: '正常' }, openid: OWNER, role: 'user', deps });
  return r.ok === true && r.dogId === 'dog-new-id' && deps.calls.added.owners[0] === OWNER && deps.calls.added.feeUnlocked === false;
});
check('带 preciseLoc → 分流到 setPrivateLoc，不入主档', async () => {
  const deps = makeDeps();
  await createDog({ input: { name: '小白', city: '北京', preciseLoc: '朝阳区xx路1号' }, openid: OWNER, role: 'user', deps });
  return deps.calls.privateLoc && deps.calls.privateLoc.loc === '朝阳区xx路1号' && deps.calls.added.preciseLoc === undefined;
});

section('[dogManage] editDog');
check('狗不存在 → DOG_NOT_FOUND', async () => {
  const r = await editDog({ dogId: 'x', patch: { name: 'n' }, openid: OWNER, role: 'user', deps: makeDeps({ dog: null }) });
  return r.code === 'DOG_NOT_FOUND';
});
check('非 owner 改档案被拒 → NOT_OWNER', async () => {
  const r = await editDog({ dogId: 'x', patch: { name: 'n' }, openid: STRANGER, role: 'user', deps: makeDeps({ dog: { owners: [OWNER] } }) });
  return r.code === 'NOT_OWNER';
});
check('owner 越权改 feeUnlocked 被剥离（不写入）', async () => {
  const deps = makeDeps({ dog: { owners: [OWNER] } });
  const r = await editDog({ dogId: 'x', patch: { name: '新名', feeUnlocked: true, status: 'adopted' }, openid: OWNER, role: 'user', deps });
  return r.ok === true && deps.calls.updated.patch.feeUnlocked === undefined && deps.calls.updated.patch.status === undefined && deps.calls.updated.patch.name === '新名';
});
check('编辑 rescueStory 命中 secCheck → CONTENT_BLOCKED', async () => {
  const r = await editDog({ dogId: 'x', patch: { rescueStory: '违规' }, openid: OWNER, role: 'user', deps: makeDeps({ dog: { owners: [OWNER] }, secPass: false }) });
  return r.code === 'CONTENT_BLOCKED';
});
check('编辑 preciseLoc → 分流 setPrivateLoc', async () => {
  const deps = makeDeps({ dog: { owners: [OWNER] } });
  await editDog({ dogId: 'x', patch: { preciseLoc: '新地址' }, openid: OWNER, role: 'user', deps });
  return deps.calls.privateLoc && deps.calls.privateLoc.loc === '新地址';
});
