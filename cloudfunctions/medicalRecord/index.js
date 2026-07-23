// medicalRecord —— 医院锚点机制核心（需求第 5 节）
// 职责：挂接就诊记录，校验通过后写入 dogs.feeUnlocked（唯一写入路径，假设 A6）
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const { dogId, hospitalId, recordNo, billPhotos = [], type } = event;

  // 1. 校验调用者 ∈ dogs.owners
  const dogRes = await db.collection('dogs').doc(dogId).get().catch(() => null);
  const dog = dogRes && dogRes.data;
  if (!dog) return { ok: false, code: 'DOG_NOT_FOUND' };
  if (!Array.isArray(dog.owners) || !dog.owners.includes(OPENID)) {
    return { ok: false, code: 'NOT_OWNER' };
  }

  // 2. 校验 hospital 为已认证白名单
  const hosRes = await db.collection('hospitals').doc(hospitalId).get().catch(() => null);
  const hospital = hosRes && hosRes.data;
  const hospitalVerified = !!(hospital && hospital.verified);

  // 3. 基本完整性：病历号 + 至少一张单据
  const complete = !!recordNo && Array.isArray(billPhotos) && billPhotos.length >= 1;

  // 4. TODO(P1): billPhotos 过 security.imgSecCheck；文本过 msgSecCheck

  // 5. 写入 medicalRecords（checked=false，待管理员抽查电话核实）
  await db.collection('medicalRecords').add({
    data: {
      dogId, hospitalId, recordNo, billPhotos,
      type: type || '治疗',
      checked: false,
      _openid: OPENID,
      createdAt: db.serverDate(),
    },
  });

  // 6. 满足 [owner + 认证医院 + 完整性] → 解锁（普通平摊 ≤¥1000 挂接即解锁）
  const unlock = hospitalVerified && complete;
  if (unlock) {
    await db.collection('dogs').doc(dogId).update({
      data: { feeUnlocked: true, hospitalId },
    });
    // TODO(P1): 写 opLogs 操作日志
  }

  return { ok: true, feeUnlocked: unlock, hospitalVerified, complete };
};
