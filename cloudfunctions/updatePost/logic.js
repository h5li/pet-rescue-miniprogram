// updatePost 纯逻辑（无 SDK 依赖，可单测）—— 需求 6.2
function canPost({ dog, openid, role }) {
  if (!dog) return { ok: false, code: 'DOG_NOT_FOUND' };
  if (role === 'admin') return { ok: true, code: 'OK' };
  const isOwner = Array.isArray(dog.owners) && dog.owners.includes(openid);
  return isOwner ? { ok: true, code: 'OK' } : { ok: false, code: 'NOT_OWNER' };
}

function validateUpdate(input) {
  const hasText = !!(input && input.content && String(input.content).trim());
  const hasPhoto = !!(input && Array.isArray(input.photos) && input.photos.length);
  if (!hasText && !hasPhoto) return { ok: false, code: 'EMPTY' };
  return { ok: true, code: 'OK' };
}

module.exports = { canPost, validateUpdate };
