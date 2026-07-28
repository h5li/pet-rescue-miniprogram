// dogManage 纯逻辑（无 SDK 依赖，可单测）—— 需求 6.1 / 第 4 / 第 8 节
// 受保护字段：只能经专用云函数改，dogManage 一律剥离
const PROTECTED_FIELDS = ['feeUnlocked', 'owners', 'orgId', 'status', 'sharerCount', 'urgent', 'lastUpdateAt', 'hospitalId'];

function validateDogInput(input) {
  if (!input || !input.name) return { ok: false, code: 'MISSING_NAME' };
  if (!input.city) return { ok: false, code: 'MISSING_CITY' };
  return { ok: true, code: 'OK' };
}

function canEditDog({ dog, openid, role }) {
  if (!dog) return { ok: false, code: 'DOG_NOT_FOUND' };
  if (role === 'admin') return { ok: true, code: 'OK' };
  const isOwner = Array.isArray(dog.owners) && dog.owners.includes(openid);
  return isOwner ? { ok: true, code: 'OK' } : { ok: false, code: 'NOT_OWNER' };
}

// 建档：注入 openid 为首位 owner；受限的 preciseLoc 不入主档（分流到 dogsPrivate）
function buildNewDog(input, openid) {
  const {
    name, cover = '', breed = '', gender = '', age = null, healthLevel = null,
    vaccine = null, deworm = null, neuter = null, history = '', rescueStory = '',
    city, fuzzyLoc = '', monthlyCost = 0, orgId = null,
  } = input || {};
  return {
    name, cover, breed, gender, age, healthLevel,
    vaccine, deworm, neuter, history, rescueStory,
    city, fuzzyLoc,
    monthlyCost,
    owners: [openid],
    orgId,
    status: 'rescuing',
    urgent: false,
    feeUnlocked: false,
    sharerCount: 0,
    hospitalId: null,
    lastUpdateAt: null,
    stale: false,
  };
}

// 剥离受保护字段，返回可安全写入的 patch
function stripProtected(patch) {
  const clean = {};
  Object.keys(patch || {}).forEach((k) => {
    if (PROTECTED_FIELDS.includes(k)) return;
    if (k === 'preciseLoc') return; // 分流到 dogsPrivate，不入主档
    clean[k] = patch[k];
  });
  return clean;
}

module.exports = { validateDogInput, canEditDog, buildNewDog, stripProtected, PROTECTED_FIELDS };
