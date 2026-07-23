// 受限字段授权逻辑（纯函数，无 SDK 依赖，便于单测）
// 落实需求第 4 节地址分级可见 与 第 8 节受限字段按身份下发。

// preciseLoc：仅 owners 或 admin 可见（需求第 4 节：精确地址仅 owners 与管理员）
function authorizePreciseLoc({ dog, openid, role }) {
  if (!dog) return { allowed: false, code: 'DOG_NOT_FOUND' };
  if (role === 'admin') return { allowed: true, code: 'OK' };
  const isOwner = Array.isArray(dog.owners) && dog.owners.includes(openid);
  return isOwner
    ? { allowed: true, code: 'OK' }
    : { allowed: false, code: 'FORBIDDEN' };
}

// receiveInfo：认领该需求后可见（需求 6.4 / 第 4 节），或发布者/admin
function authorizeReceiveInfo({ donation, openid, role }) {
  if (!donation) return { allowed: false, code: 'DONATION_NOT_FOUND' };
  if (role === 'admin') return { allowed: true, code: 'OK' };
  const isClaimer = donation.claimerOpenid && donation.claimerOpenid === openid;
  const isPublisher = donation.publisherOpenid && donation.publisherOpenid === openid;
  return (isClaimer || isPublisher)
    ? { allowed: true, code: 'OK' }
    : { allowed: false, code: 'FORBIDDEN_NOT_CLAIMED' };
}

module.exports = { authorizePreciseLoc, authorizeReceiveInfo };
