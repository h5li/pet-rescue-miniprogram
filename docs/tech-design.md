# 技术方案设计 — 小狗救助领养平台

> 对应需求文档 v1.2（`requirements-v1.2.md`）。本文档覆盖：整体架构、页面清单、云开发集合 schema、云函数清单与职责、医院锚点解锁闸门的实现逻辑，以及技术选型与关键假设。
> 状态：初始化 / 骨架阶段。本文档为设计蓝本，代码骨架已按此搭建，业务逻辑待 P1 起分步填充。

---

## 0. 技术选型与假设（先声明，后文默认沿用）

**选型：**
- **前端**：微信原生小程序（不引入 Taro/uni-app 等跨端框架）。理由：需求明确只做微信端，深度依赖云开发、订阅消息、msgSecCheck、微信登录等原生能力；原生方案调用这些能力最直接，审核类目匹配最省心，团队学习成本最低。
- **后端**：微信云开发（cloud base）——云数据库（文档型）+ 云函数（Node.js）+ 云存储（图片/视频/单据）。理由：需求第 1、7、8 节已锁定云开发；无需自建服务器与运维；权限层通过"所有写操作走云函数"实现。
- **云函数运行时**：Node.js（云开发默认支持），使用 `wx-server-sdk`。
- **鉴权**：以微信 `openid` 为唯一身份标识（云函数 `cloud.getWXContext().OPENID` 服务端获取，不信任前端传入）。
- **状态管理**：页面级 `data` + 少量全局 `app.globalData`，暂不引入状态库。

**关键假设（需求未明确处，按合理默认推进，后续可调整）：**
1. **A1 — 8 页具体构成**：需求只说"骨架8页"未列页名。按功能模块推断为：①首页/检索 ②狗狗档案详情 ③动态（发布+浏览）④寄养费平摊 ⑤物资捐赠 ⑥救急 ⑦领养申请与回访 ⑧我的。见第 2 节，若与设想不符请指正。
2. **A2 — P0 骨架实际不存在**：需求标注"P0 已完成"，但本目录新建时为空，无任何骨架。本步骤已重新搭建 8 页骨架，视为补齐 P0。
3. **A3 — 环境 ID**：云开发环境 ID 需在微信开发者工具创建云环境后回填到 `app.js` 与各云函数（占位为 `YOUR_CLOUD_ENV_ID`）。
4. **A4 — AppID**：`project.config.json` 中 AppID 占位为 `touristappid`（测试号），正式提审前替换为「生活服务-宠物服务」类目下注册的个体户/企业主体 AppID。
5. **A5 — 管理员判定**：管理员身份用 `users.role === 'admin'` 判定，冷启动阶段由后台手动在数据库置位；不做独立管理端，管理操作复用小程序内受权限保护的页面 + 云函数（P1 的"最简管理页"）。
6. **A6 — feeUnlocked 为派生只读字段**：仅由 `medicalRecord` 云函数在校验通过后写入，前端与其它写路径一律不可改（见第 5 节）。
7. **A7 — 资金闭环在小程序外**：平摊/捐款的实际收款走微信群收款，小程序只做登记、提醒、核销、公示，不接微信支付资金流（符合需求合规红线与第 10 节限制）。
8. **A8 — 内容安全**：所有 UGC（动态、质询、申请表文本、机构简介）提交路径统一经 `security.msgSecCheck`（文本）/ `imgSecCheck`（图片）；骨架预留调用点，P1 接入。
9. **A9 — 图片/视频**：统一走云存储，集合内存 `fileID` 数组；家访视频、场地视频同理。
10. **A10 — 城市**：冷启动单城市，城市字段保留但首页筛选先做单城市默认值 + 预留多城市筛选 UI。
11. **A11 —（P1 落地）受限字段拆到 `*Private` 兄弟集合**：微信云开发安全规则是文档级、无法隐藏单字段。故把 `preciseLoc`、`receiveInfo`、机构 `contact/proofFiles`、医院 `licenseNo/phone/address`、`medicalRecords` 明细等下沉到 `read:false` 的 `dogsPrivate`/`donationsPrivate`/`orgsPrivate`/`hospitalsPrivate` 等集合，主集合保持 `read:true`，受限内容仅经云函数下发。详见 `../database/collections.md`。

---

## 1. 整体架构

```
┌─────────────────────────────────────────────────────────┐
│                    微信小程序（原生）                      │
│  8 个页面（见第 2 节） · TabBar：首页/救急/我的            │
│  只读数据：wx.cloud.database() 直接 get（公开字段）        │
│  所有写操作 & 受限字段读取：wx.cloud.callFunction(...)     │
└───────────────┬─────────────────────────┬────────────────┘
                │ 直接读（公开集合）        │ callFunction（写/受限读）
                ▼                         ▼
        ┌───────────────┐      ┌──────────────────────────┐
        │  云数据库      │◄─────│   云函数层（权限闸门）      │
        │ （14 集合）    │      │  login / dogManage / ...  │
        │  只读权限对    │      │  服务端取 OPENID 校验身份  │
        │  公开字段开放  │      │  msgSecCheck · 操作日志    │
        └───────────────┘      └──────────────────────────┘
                ▲                         │
                │                         ▼
        ┌───────────────┐      ┌──────────────────────────┐
        │   云存储       │      │  医院锚点闸门              │
        │ 照片/视频/单据 │      │  feeUnlocked 写入与校验    │
        └───────────────┘      └──────────────────────────┘
```

**读写分离原则（落实需求第 8 节）：**
- **读**：公开集合（dogs 公开字段、updates、公开的 costShares 汇总等）配置为"所有用户可读"，前端可直接 `db.collection().get()`，降低云函数调用量。
- **写**：**一律 `active: false` 于数据库权限，任何写入只能经云函数**。云函数内 `cloud.getWXContext().OPENID` 取真实身份做校验。
- **受限字段读**（`preciseLoc`、`donations.receiveInfo`）：不放进公开可读投影，由专用云函数按调用者身份决定是否返回。

---

## 2. 页面清单（8 页骨架，对应假设 A1）

| # | 路径 | 页面 | 主要需求条目 | TabBar |
|---|------|------|--------------|--------|
| 1 | `pages/index/index` | 首页 / 检索 | 6.11 城市·状态·健康·救急筛选；列表 | ✅ 首页 |
| 2 | `pages/dog/detail` | 狗狗档案详情 | 6.1 档案 + 6.2 动态流 + 平摊/物资/质询入口 + 医院锚点展示 | — |
| 3 | `pages/updates/updates` | 动态发布 / 浏览 | 6.2 图文动态、账单照片、msgSecCheck | — |
| 4 | `pages/costshare/costshare` | 寄养费平摊 | 6.3 平摊登记/退出/核销、feeUnlocked 闸门 | — |
| 5 | `pages/donation/donation` | 物资捐赠 | 6.4 需求发布/认领/收件信息分级 | — |
| 6 | `pages/urgent/urgent` | 救急 | 6.5 救急 tab、曝光加权 | ✅ 救急 |
| 7 | `pages/adopt/adopt` | 领养申请与回访 | 6.7 申请表/家访/审批/回访；6.8/6.9 离世·退养入口 | — |
| 8 | `pages/mine/mine` | 我的 | 登录、我的捐助近况流、机构入口、管理员入口 | ✅ 我的 |

> 详情页（#2）是内容枢纽，动态/平摊/物资/质询的"查看"多从此进入；#3/#4/#5 承载对应的"操作"（发布、登记、认领）。此划分保证正好 8 个独立页面，且与功能模块一一可映射。

---

## 3. 云开发集合 Schema（对应需求第 7 节，补全类型与约束）

> 约定：`_id` 云自动生成；`_openid` 为写入者 openid（受限字段读写以此为准）；时间戳统一 `serverDate`。**"写路径"列指明唯一允许写该集合的云函数。**

| 集合 | 字段（类型） | 只读公开投影 | 写路径（云函数） |
|------|--------------|--------------|------------------|
| **users** | `openid(str唯一)`, `realNameVerified(bool)`, `phone(str)`, `role('user'|'rescuer'|'org'|'admin')`, `flags(obj)`, `returnHistory(arr)` | 昵称/头像/role（不含 phone） | `login`, `adminManage` |
| **dogs** | `name`,`cover`,`breed`,`gender`,`age`,`healthLevel(1-5)`,`vaccine/deworm/neuter/history(医疗字段)`,`rescueStory`,`city`,`fuzzyLoc`,`**preciseLoc(受限)**`,`monthlyCost(num)`,`sharerCount(num)`,`owners(arr openid)`,`orgId`,`status(枚举见3.1)`,`lastUpdateAt(date)`,`urgent(bool)`,`**feeUnlocked(bool 派生)**`,`hospitalId`,`stale(bool 派生)` | 除 `preciseLoc` 外全部 | `dogManage`, `medicalRecord`(feeUnlocked/hospitalId), `costShare`(sharerCount), `statusChange`(status), `transfer`(owners/orgId) |
| **updates** | `dogId`,`content`,`photos[]`,`billPhotos[]`,`authorOpenid`,`createdAt` | 全部 | `updatePost` |
| **costShares** | `dogId`,`_openid`,`nickname`,`paid(bool)`,`active(bool)`,`month(str YYYY-MM)`,`createdAt` | 汇总（人数/人均/核销状态，不含个人隐私明细） | `costShare` |
| **donations** | `title`,`detail`,`**receiveInfo(受限)**`,`dogId?`,`status('open'|'claimed'|'fulfilled')`,`claimerOpenid`,`createdAt` | 除 `receiveInfo` 外全部 | `donationManage` |
| **orgs** | `name`,`intro`,`contact`,`verified(bool)`,`proofFiles[]`,`dogIds[]`,`adminOpenid` | 除 `proofFiles`/`contact` 外 | `orgManage` |
| **hospitals** | `name`,`licenseNo(动物诊疗许可证号)`,`address`,`phone`,`verified(bool)`,`verifiedAt(date)` | `name`,`verified`（对外只显示"已认证"） | `hospitalAdmin`（仅 admin） |
| **medicalRecords** | `dogId`,`hospitalId`,`recordNo(病历号)`,`billPhotos[]`,`type('治疗'|'体检')`,`checked(bool 管理员核实)`,`createdAt` | `hospitalId`,`type`,`checked`（病历号/单据受限） | `medicalRecord` |
| **transfers** | `dogId`,`fromOpenid`,`toOrgId`,`status('pending'|'confirmed'|'rejected')`,`createdAt` | 状态 | `transfer` |
| **adoptions** | `dogId`,`applicant(openid)`,`form(obj)`,`homeVisitVideo(fileID)`,`status`,`followUpPlan(arr)`,`followUpRecords(arr)` | 脱敏状态 | `adoption` |
| **returns** | `dogId`,`adoptionId`,`initiator`,`reason`,`responsibleParty`,`resolvedBy`,`createdAt` | 原因/责任方 | `statusChange` |
| **deathReports** | `dogId`,`reporter`,`date`,`cause`,`proofs[]`,`confirmed(bool)`,`abnormalFlags(arr)` | 确认后公开 | `statusChange` |
| **inquiries** | `dogId`,`_openid`,`question`,`reply`,`repliedAt`,`createdAt` | 全部（永久公开） | `inquiry` |
| **config** | `urgentThreshold(5)`,`maxMonthlyCost(1000)`,`staleDays(14)`,`followUpGraceDays`,`deathGraceDays` | 全部只读 | `adminManage`（仅 admin） |

### 3.1 dogs.status 状态机（需求第 3 节）
```
rescuing → fostered → adoptable → adopted
adopted → returned → adoptable        (退养)
adopted → deceased                     (离世)
任意状态 → deceased                     (需上报流程)
```
- `fostered` 伴随 `transfer` 确认后 owners/orgId 变更。
- `returned` 由 `statusChange` 双方确认后回落 `adoptable`，并终止 `adoptions.followUpPlan`。
- 状态变更只允许通过 `statusChange` / `transfer` 云函数，且校验调用者为相关方或 admin。

---

## 4. 云函数清单与职责（落实需求第 8 节权限层）

> 通则:每个云函数入口先 `const { OPENID } = cloud.getWXContext()`,再查 `users` 拿 role,再做操作级校验;敏感操作写 `opLogs`(操作日志);UGC 过 `msgSecCheck`。**前端不得直接写任何业务集合。**

| 云函数 | 职责 | 关键校验 |
|--------|------|----------|
| `login` | 首登 upsert users，返回 openid + role + 脱敏资料 | 服务端取 OPENID |
| `dogManage` | 建/改狗档案（含 preciseLoc 写） | 仅 `owners` 含 OPENID 或 admin |
| `updatePost` | 发动态，写 updates 并刷新 `dogs.lastUpdateAt`、复位 `stale` | 仅 owners；文本图片过 secCheck |
| `costShare` | 参与/退出平摊、发起人核销、维护 sharerCount | **前置校验 `dogs.feeUnlocked === true`（见第 5 节）**；核销仅发起人；只收当月且 ≤ maxMonthlyCost |
| `donationManage` | 发需求/认领/确认满足；**按认领状态返回 receiveInfo** | 认领后才下发 receiveInfo；发布仅 owners/org |
| `medicalRecord` | 挂接就诊记录，触发医院锚点校验 → **写 feeUnlocked** | 见第 5 节，闸门核心 |
| `hospitalAdmin` | 认证医院白名单增改、置 verified | **仅 admin** |
| `orgManage` | 机构入驻申请/审核 | 申请任意登录用户；审核仅 admin |
| `adoption` | 领养申请/家访登记/审批/回访提交与逾期标记 | 审批仅 owners（一票否决）；回访仅申请人 |
| `transfer` | 编辑权转让发起/确认 → 改 owners/orgId | 发起仅原 owners；确认仅目标 org |
| `statusChange` | 离世/退养上报与确认、异常信号检测 | 相关方发起 + 对方/admin 确认 |
| `inquiry` | 质询提交/回应/逾期介入 | 提问任意用户；回应仅 owners；逾期 admin 可触发断粮 |
| `adminManage` | 改 config、封禁、裁决、处理异常标记 | **仅 admin**；全程 opLogs |
| `getRestrictedField` | 统一受限字段读（preciseLoc / receiveInfo 等） | 按 OPENID 与 owners/认领关系判定 |
| `refreshStale` | （定时触发器）扫描 `lastUpdateAt` 超 `staleDays` → 置 `stale=true`，隐藏捐款捐物入口（6.6 断粮机制） | 系统触发，无用户身份 |

---

## 5. 医院锚点机制 —— feeUnlocked 闸门实现（需求第 5 节，核心）

**定位**：`dogs.feeUnlocked` 是"这只狗能否收钱"的唯一开关。发布/动态不受它限制；**平摊(6.3)、救急(6.5)、物资(6.4)入口全部以它为闸门**。

### 5.1 唯一写入路径
`feeUnlocked` 是派生只读字段（假设 A6）。**只有 `medicalRecord` 云函数能写它**，写路径如下：

```
用户(owners)提交就诊记录 {dogId, hospitalId, recordNo, billPhotos[], type}
      │
      ▼  medicalRecord 云函数
  1. 校验调用者 ∈ dogs.owners            （非 owner 拒绝）
  2. 校验 hospitalId 对应 hospitals.verified === true   （非认证医院 → 记录可存但不解锁）
  3. 校验 recordNo 非空 + billPhotos 非空（≥1 张单据）
  4. billPhotos 过 imgSecCheck
  5. 写入 medicalRecords（checked=false，待管理员抽查）
  6. 满足 1-4 → 原子更新 dogs.feeUnlocked=true, dogs.hospitalId=hospitalId
      │
      ▼
  返回 { feeUnlocked: true }
```

**分级核验（需求第 5 节"核验分级"）：**
- 普通平摊（月额 ≤ maxMonthlyCost=¥1000）：挂接即解锁，`checked=false`，管理员事后抽查电话核实。
- 进入**救急池**：要求对应 medicalRecords 至少一条 `checked=true`（管理员必核）才允许 `urgent=true`。此校验放在 `statusChange`/`adminManage` 置 urgent 时。

### 5.2 闸门校验（读侧与写侧双重）
- **写侧（硬闸门）**：`costShare` 云函数在"参与登记"入口第一步即 `if (!dog.feeUnlocked) throw '未解锁'`。物资、救急同理在各自云函数前置。
- **读侧（UI 闸门）**：详情页/平摊页读取 `dogs.feeUnlocked`，为 false 时：
  - 平摊/物资/救急按钮置灰 + 文案"该狗需挂接认证医院就诊记录后方可发起平摊"；
  - 展示引导 owner 去"挂接就诊记录"的入口。
- **公开展示**：feeUnlocked 后详情页显示"救助医院：XX医院（已认证）"，取 `hospitals.name`+`verified`；病历号/单据不公开（受限）。

### 5.3 文案红线（需求第 5 节角色界定）
- 对外只用"医疗信息可溯源""已认证医院"；**禁用"医院担保/医院合作"**。UI 文案常量集中在 `constants/text.js`，评审时统一把关。

---

## 6. 安全与权限落地要点（需求第 8 节）
1. **数据库权限**：所有集合写权限关闭（仅云函数管理端可写）；读权限按"公开投影"逐集合配置；受限字段不进公开投影。
2. **服务端取身份**：一切校验基于 `cloud.getWXContext().OPENID`，绝不信任前端传入的 openid/role。
3. **受限字段**：`preciseLoc`、`receiveInfo`、`hospitals.phone`、`medicalRecords.recordNo` 等只经 `getRestrictedField`/对应函数按关系下发。
4. **操作日志**：状态变更、审核、封禁、config 改动、核销一律写 `opLogs`。
5. **内容安全**：文本 `msgSecCheck`、图片 `imgSecCheck` 前置于所有 UGC 写入。
6. **协议文件**：用户协议/隐私政策/领养·寄养协议模板作为静态页或云存储文档，提审前齐备（P1）。

---

## 7. 与路线图的对应（需求第 9 节）
- **本步（补 P0）**：8 页骨架 + 云函数目录骨架 + 云开发初始化 + 本设计文档。
- **P1（下一步建议）**：数据模型建集合 + 云函数权限层（login/dogManage/updatePost/medicalRecord/costShare 闸门/orgManage 审核）+ 认证医院库 + "我的"页 + 内容安全接入 + 协议文件 → 提审。
- P2 起按需求第 9 节推进。

---

## 8. 目录结构（骨架）

```
pet-rescue-miniprogram/
├── docs/
│   ├── requirements-v1.2.md      # 需求原文
│   └── tech-design.md            # 本文档
├── miniprogram/                  # 小程序前端
│   ├── app.js / app.json / app.wxss
│   ├── pages/                    # 8 页
│   ├── constants/                # config 键、状态枚举、文案红线
│   └── utils/                    # cloud 调用封装
├── cloudfunctions/               # 云函数（每个含 index.js + package.json）
│   ├── login/ dogManage/ updatePost/ costShare/ medicalRecord/
│   ├── donationManage/ hospitalAdmin/ orgManage/ adoption/
│   ├── transfer/ statusChange/ inquiry/ adminManage/ getRestrictedField/
├── project.config.json           # 开发者工具项目配置
└── README.md
```
