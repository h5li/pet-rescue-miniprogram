// initDatabase —— 一次性初始化：创建集合 + 播种 config（幂等）
// 回填云环境后，在开发者工具中「云函数 → initDatabase → 云端测试」运行一次即可。
// 注意：集合的「安全规则」需在控制台按 database/security-rules/*.json 手动粘贴设置，
//       云函数以管理员身份运行不受安全规则约束，因此这里只负责建集合与播种数据。
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const COLLECTIONS = [
  'users',
  'dogs', 'dogsPrivate',
  'updates',
  'costShares',
  'donations', 'donationsPrivate',
  'orgs', 'orgsPrivate',
  'hospitals', 'hospitalsPrivate',
  'medicalRecords',
  'transfers',
  'adoptions',
  'returns',
  'deathReports',
  'inquiries',
  'config',
  'opLogs',
];

const CONFIG_DEFAULT = {
  urgentThreshold: 5,
  maxMonthlyCost: 1000,
  staleDays: 14,
  followUpGraceDays: 7,
  deathGraceDays: 7,
};

exports.main = async () => {
  const created = [];
  const existed = [];

  for (const name of COLLECTIONS) {
    try {
      // wx-server-sdk 2.6+ 支持 createCollection；已存在会抛错，忽略即可
      await db.createCollection(name);
      created.push(name);
    } catch (e) {
      existed.push(name);
    }
  }

  // 播种 config（幂等：已存在则不覆盖）
  let configSeeded = false;
  const cfg = await db.collection('config').limit(1).get().catch(() => ({ data: [] }));
  if (!cfg.data || cfg.data.length === 0) {
    await db.collection('config').add({ data: { ...CONFIG_DEFAULT, _seededAt: db.serverDate() } });
    configSeeded = true;
  }

  return { ok: true, created, existed, configSeeded };
};
