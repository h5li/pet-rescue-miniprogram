// costShare —— 寄养费平摊（需求 6.3）
// 写侧硬闸门：参与前强制校验 dogs.feeUnlocked === true（需求第 5 节）
// 闸门判定抽到 ./logic.js（纯函数，可单测）。
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const { canJoin, canSettle } = require('./logic');

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return { ok: false, code: 'NO_OPENID' };
  const { action, dogId } = event; // action: join | quit | settle

  const dogRes = await db.collection('dogs').doc(dogId).get().catch(() => null);
  const dog = dogRes && dogRes.data;
  if (!dog) return { ok: false, code: 'DOG_NOT_FOUND' };

  if (action === 'join') {
    // 硬闸门：未挂接认证医院就诊记录不得参与平摊
    const gate = canJoin(dog);
    if (!gate.ok) return { ok: false, code: gate.code };
    // TODO(P2): 只收当月、维护 sharerCount、订阅消息缴费提醒、写 costShares
    return { ok: true, action };
  }

  if (action === 'quit') {
    // TODO(P2): 退出平摊（置 active=false）
    return { ok: true, action };
  }

  if (action === 'settle') {
    const gate = canSettle(dog, OPENID);
    if (!gate.ok) return { ok: false, code: gate.code };
    // TODO(P2): 核销逻辑 + opLogs
    return { ok: true, action };
  }

  return { ok: false, code: 'BAD_ACTION' };
};
