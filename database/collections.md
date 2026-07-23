# 云开发集合定义与权限（P1 步骤 1）

> 落实需求第 7 节（数据模型）与第 8 节（写操作全部收进云函数）。
> 权限总原则：**所有集合写权限一律关闭（`write:false`）**，任何写入只能经云函数（云函数以管理员身份绕过安全规则）。读权限按"公开 / 私有 / 条件"三档配置。

## 关键设计假设 A11 —— 受限字段拆到 `*Private` 兄弟集合

微信云开发安全规则是**文档级**的，无法隐藏单个字段。若受限字段（`preciseLoc`、`receiveInfo` 等）留在客户端可读的集合里，客户端仍可绕过投影直接查到。因此：

- 主集合保持 `read:true`（前端直接读公开字段，省云函数调用）；
- 受限字段物理下沉到 `read:false` 的 `*Private` 兄弟集合，只有云函数能读；
- 由 `getRestrictedField` 云函数按调用者身份决定是否下发。

这是对需求第 7 节原始 schema 的落地细化，不改变字段语义。

## 集合清单与安全规则

| 集合 | 读规则 | 写规则 | 说明 |
|------|--------|--------|------|
| `users` | **false** | false | 个人资料（openid/phone/role/flags/returnHistory）；经 `login`/`getRestrictedField` 下发 |
| `dogs` | true | false | 狗档案公开投影（不含 preciseLoc） |
| `dogsPrivate` | **false** | false | `{dogId, preciseLoc}` 精确地址，仅 owners/admin 经云函数可见 |
| `updates` | true | false | 动态（图文/账单照片） |
| `costShares` | true | false | 平摊参与记录（人数/人均/核销公开，需求 6.3） |
| `donations` | true | false | 物资需求公开投影（不含 receiveInfo） |
| `donationsPrivate` | **false** | false | `{donationId, receiveInfo}` 收件信息，认领后经云函数可见 |
| `orgs` | true | false | 机构公开主页（name/intro/verified/dogIds） |
| `orgsPrivate` | **false** | false | `{orgId, contact, proofFiles}` 联系人/证照 |
| `hospitals` | true | false | 认证医院公开投影（name/city/verified） |
| `hospitalsPrivate` | **false** | false | `{hospitalId, licenseNo, phone, address}` 证照与回访电话 |
| `medicalRecords` | **false** | false | 病历号/单据受限（需求第 5 节），公开仅经 dogs.hospitalId + hospitals.name 体现 |
| `transfers` | **false** | false | 编辑权转让流程（内部） |
| `adoptions` | **false** | false | 领养申请/家访/回访（个人隐私） |
| `returns` | **false** | false | 退养记录（对救助人条件可见，经云函数） |
| `deathReports` | **`doc.confirmed == true`** | false | 已确认离世公开，未确认仅相关方经云函数 |
| `inquiries` | true | false | 公开质询，永久可查（需求 6.10） |
| `config` | true | false | 全局参数，只读 |
| `opLogs` | **false** | false | 操作日志（审计，仅云函数写/管理员经云函数读） |

> 安全规则 JSON 逐集合放在 `security-rules/<collection>.json`，可直接粘贴到微信开发者工具「云开发 → 数据库 → <集合> → 权限设置 → 安全规则」。

## 索引建议（回填时在控制台创建）

- `dogs`: `city`+`status`（首页筛选）、`urgent`（救急）、`feeUnlocked`
- `updates`: `dogId`+`createdAt`（动态流倒序）
- `costShares`: `dogId`+`month`、`_openid`
- `medicalRecords`: `dogId`、`hospitalId`
- `hospitals`: `verified`+`city`
- `*Private`: 各自的外键（`dogId`/`donationId`/`orgId`/`hospitalId`）唯一索引

## config 初始文档（由 `initDatabase` 播种）

```json
{
  "urgentThreshold": 5,
  "maxMonthlyCost": 1000,
  "staleDays": 14,
  "followUpGraceDays": 7,
  "deathGraceDays": 7
}
```
