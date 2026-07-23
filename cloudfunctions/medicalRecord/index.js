// medicalRecord —— 医院锚点机制核心（需求第 5 节）
// 职责：挂接就诊记录，校验通过后写入 dogs.feeUnlocked（唯一写入路径，假设 A6）
// 判定逻辑抽到 ./logic.js（纯函数，可单测）。本文件只做 IO 与落库。
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const { evaluateUnlock } = require('./logic');

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return { ok: false, code: 'NO_OPENID' };
  const { dogId, hospitalId, recordNo, billPhotos = [], type } = event;

  // 读狗与医院
  const dogRes = await db.collection('dogs').doc(dogId).get().catch(() => null);
  const dog = dogRes && dogRes.data;
  const hosRes = await db.collection('hospitals').doc(hospitalId).get().catch(() => null);
  const hospital = hosRes && hosRes.data;

  // TODO(回填后接入): billPhotos 过 security.imgSecCheck；recordNo 过 msgSecCheck

  // 纯逻辑判定解锁
  const verdict = evaluateUnlock({ dog, hospital, recordNo, billPhotos, openid: OPENID });
  if (verdict.code === 'DOG_NOT_FOUND') return { ok: false, code: verdict.code };
  if (verdict.code === 'NOT_OWNER') return { ok: false, code: verdict.code };

  // 记录始终落库（即便未解锁，也留痕待管理员核实）；checked=false 待抽查电话核实
  await db.collection('medicalRecords').add({
    data: {
      dogId, hospitalId, recordNo, billPhotos,
      type: type || '治疗',
      checked: false,
      _openid: OPENID,
      createdAt: db.serverDate(),
    },
  });

  // 满足三条件 → 原子解锁（普通平摊 ≤¥1000 挂接即解锁；救急池另需 checked=true）
  if (verdict.unlock) {
    await db.collection('dogs').doc(dogId).update({
      data: { feeUnlocked: true, hospitalId },
    });
    await db.collection('opLogs').add({
      data: {
        action: 'FEE_UNLOCK', dogId, hospitalId, operator: OPENID, createdAt: db.serverDate(),
      },
    }).catch(() => {});
  }

  return {
    ok: true,
    feeUnlocked: verdict.unlock,
    code: verdict.code,
    hospitalVerified: verdict.hospitalVerified,
    complete: verdict.complete,
  };
};
