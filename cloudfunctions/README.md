# 云函数目录

所有写操作与受限字段读取统一走云函数（需求第 8 节权限层）。前端不得直接写业务集合。

通则：每个云函数入口 `cloud.getWXContext().OPENID` 取真实身份 → 查 `users.role` → 操作级校验 → UGC 过 `msgSecCheck`/`imgSecCheck` → 敏感操作写 `opLogs`。

| 云函数 | 职责 | 状态 |
|--------|------|------|
| `login` | 登录 upsert users，返回 openid+role | 骨架（可运行） |
| `medicalRecord` | **医院锚点闸门**：挂接就诊记录 → 写 `dogs.feeUnlocked` | 骨架（核心逻辑已示意） |
| `costShare` | 平摊参与/退出/核销，**feeUnlocked 硬闸门** | 骨架（闸门已示意） |
| `dogManage` | 狗档案建/改（含 preciseLoc） | 待实现（P1） |
| `updatePost` | 发动态 + 刷新 lastUpdateAt/复位 stale | 待实现（P2） |
| `donationManage` | 物资需求/认领/receiveInfo 分级 | 待实现（P3） |
| `hospitalAdmin` | 认证医院白名单（仅 admin） | 待实现（P1） |
| `orgManage` | 机构入驻审核 | 待实现（P1） |
| `adoption` | 领养申请/审批/回访 | 待实现（P3） |
| `transfer` | 编辑权转让 | 待实现（P3） |
| `statusChange` | 离世/退养确认、异常检测 | 待实现（P3） |
| `inquiry` | 公开质询 | 待实现（P3） |
| `adminManage` | config/封禁/裁决（仅 admin） | 待实现（P1） |
| `getRestrictedField` | 受限字段按身份下发 | 待实现（P1） |
| `refreshStale` | 定时器：断粮机制（6.6） | 待实现（P2） |

> 详细设计见 `../docs/tech-design.md`。每个函数含 `index.js` + `package.json`（依赖 `wx-server-sdk`），可在微信开发者工具中逐个「上传并部署」。
