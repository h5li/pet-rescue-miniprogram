// 全局常量：状态枚举、config 默认值、文案红线（对应需求 3/5/6.6/7）

// 小狗生命周期状态机（需求第 3 节）
const DOG_STATUS = {
  RESCUING: 'rescuing',    // 救助中
  FOSTERED: 'fostered',    // 已转寄养
  ADOPTABLE: 'adoptable',  // 待领养
  ADOPTED: 'adopted',      // 已领养
  RETURNED: 'returned',    // 已退养
  DECEASED: 'deceased',    // 已离世
};

const DOG_STATUS_LABEL = {
  rescuing: '救助中',
  fostered: '已转寄养',
  adoptable: '待领养',
  adopted: '已领养',
  returned: '已退养',
  deceased: '已离世',
};

// 用户角色（需求第 2 节）
const ROLE = {
  USER: 'user',
  RESCUER: 'rescuer',
  ORG: 'org',
  ADMIN: 'admin',
};

// config 集合默认值（需求第 7 节）
const CONFIG_DEFAULT = {
  urgentThreshold: 5,   // 平摊人数 < 该值触发救急
  maxMonthlyCost: 1000, // 月度寄养费上限（元）
  staleDays: 14,        // 超过该天数未更新 → 断粮
  followUpGraceDays: 7, // 回访逾期宽限
  deathGraceDays: 7,    // 离世上报宽限（3-7 天）
};

// 文案红线（需求第 5 节角色界定）：医院是事实锚点，不是担保方
// 禁用"医院担保/医院合作"；统一用"医疗信息可溯源""已认证医院"
const TEXT = {
  feeLocked: '该狗需挂接认证医院就诊记录后，方可发起平摊 / 救急 / 物资',
  hospitalTraceable: '医疗信息可溯源',
  hospitalVerifiedSuffix: '（已认证）',
};

module.exports = { DOG_STATUS, DOG_STATUS_LABEL, ROLE, CONFIG_DEFAULT, TEXT };
