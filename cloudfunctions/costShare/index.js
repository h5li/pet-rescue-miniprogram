// costShare —— 寄养费平摊（需求 6.3）
// 写侧硬闸门：参与前强制校验 dogs.feeUnlocked === true（需求第 5 节）
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const { action, dogId } = event; // action: join | quit | settle

  const dogRes = await db.collection('dogs').doc(dogId).get().catch(() => null);
  const dog = dogRes && dogRes.data;
  if (!dog) return { ok: false, code: 'DOG_NOT_FOUND' };

  if (action === 'join') {
    // 硬闸门：未挂接认证医院就诊记录不得参与平摊
    if (!dog.feeUnlocked) return { ok: false, code: 'FEE_LOCKED' };
    // TODO(P2): 只收当月、维护 sharerCount、订阅消息缴费提醒
    return { ok: true, action };
  }

  if (action === 'quit') {
    // TODO(P2): 退出平摊
    return { ok: true, action };
  }

  if (action === 'settle') {
    // 核销仅平摊发起人（owner）
    if (!Array.isArray(dog.owners) || !dog.owners.includes(OPENID)) {
      return { ok: false, code: 'NOT_OWNER' };
    }
    // TODO(P2): 核销逻辑 + opLogs
    return { ok: true, action };
  }

  return { ok: false, code: 'BAD_ACTION' };
};
