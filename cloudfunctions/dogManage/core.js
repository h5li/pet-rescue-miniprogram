// dogManage 编排核心（依赖注入，可单测）。index.js 注入真实 SDK 依赖。
// deps: { getDog, addDog, updateDog, setPrivateLoc, secCheckText }
const { validateDogInput, canEditDog, buildNewDog, stripProtected } = require('./logic');

async function createDog({ input, openid, role, deps }) {
  if (!openid) return { ok: false, code: 'NO_OPENID' };
  const v = validateDogInput(input);
  if (!v.ok) return v;

  // 内容安全：救助故事 UGC 过 msgSecCheck
  if (input.rescueStory) {
    const sec = await deps.secCheckText(input.rescueStory);
    if (!sec.pass) return { ok: false, code: 'CONTENT_BLOCKED' };
  }

  const doc = buildNewDog(input, openid);
  const dogId = await deps.addDog(doc);

  // preciseLoc 受限字段分流到 dogsPrivate
  if (input.preciseLoc) {
    await deps.setPrivateLoc(dogId, input.preciseLoc);
  }
  return { ok: true, dogId };
}

async function editDog({ dogId, patch = {}, openid, role, deps }) {
  if (!openid) return { ok: false, code: 'NO_OPENID' };
  const dog = await deps.getDog(dogId);
  const guard = canEditDog({ dog, openid, role });
  if (!guard.ok) return guard;

  if (patch.rescueStory) {
    const sec = await deps.secCheckText(patch.rescueStory);
    if (!sec.pass) return { ok: false, code: 'CONTENT_BLOCKED' };
  }

  const clean = stripProtected(patch);
  await deps.updateDog(dogId, clean);

  if (patch.preciseLoc !== undefined) {
    await deps.setPrivateLoc(dogId, patch.preciseLoc);
  }
  return { ok: true };
}

module.exports = { createDog, editDog };
