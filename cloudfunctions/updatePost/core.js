// updatePost 编排核心（依赖注入，可单测）。需求 6.2 + 6.6（发布即复位 stale）
// deps: { getDog, secCheckText, addUpdate, touchDog }
const { canPost, validateUpdate } = require('./logic');

async function postUpdate({ event = {}, openid, role, deps }) {
  if (!openid) return { ok: false, code: 'NO_OPENID' };
  const dog = await deps.getDog(event.dogId);

  const guard = canPost({ dog, openid, role });
  if (!guard.ok) return guard;

  const v = validateUpdate(event);
  if (!v.ok) return v;

  // 内容安全：文字过 msgSecCheck（图片 imgSecCheck 由 index 侧另接）
  if (event.content) {
    const sec = await deps.secCheckText(event.content);
    if (!sec.pass) return { ok: false, code: 'CONTENT_BLOCKED' };
  }

  const updateId = await deps.addUpdate({
    dogId: event.dogId,
    content: event.content || '',
    photos: event.photos || [],
    billPhotos: event.billPhotos || [],
    authorOpenid: openid,
  });

  // 断粮机制（6.6）：发布动态即刷新 lastUpdateAt 并复位 stale=false
  await deps.touchDog(event.dogId);

  return { ok: true, updateId };
}

module.exports = { postUpdate };
