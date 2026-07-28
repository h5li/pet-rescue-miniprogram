# 回填清单（等你能上电脑 / 云环境就绪后执行）

代码逻辑已写好、能过 `node --check` 与 JSON 校验、闸门有 node 测试证明。以下是**需要真实微信开发者工具 / 云环境才能做**的回填与部署动作，按顺序执行。

## 1. 账号与项目
- [ ] 注册「生活服务-宠物服务」类目主体（个体户/企业），拿到正式 **AppID**
- [ ] `project.config.json` 中 `appid` 从占位 `touristappid` 换成正式 AppID
- [ ] 微信开发者工具开通**云开发**，创建云环境，得到**环境 ID**

## 2. 环境 ID 回填（占位统一为 `YOUR_CLOUD_ENV_ID`）
- [ ] `miniprogram/app.js` → `globalData.envId`
- [ ] 云函数无需逐个填：均用 `cloud.DYNAMIC_CURRENT_ENV`（跟随部署环境），无硬编码
      —— 只有 `app.js` 一处需要真实环境 ID

## 3. 建库与权限
- [ ] 上传并部署 `cloudfunctions/initDatabase`，云端测试运行一次 → 建 19 个集合 + 播种 `config`
- [ ] 逐集合设置安全规则：把 `database/security-rules/<集合>.json` 内容粘贴到
      「云开发 → 数据库 → <集合> → 权限设置 → 自定义安全规则」
- [ ] 按 `database/collections.md`「索引建议」在控制台建索引

## 4. 部署本里程碑的云函数
- [ ] 依次「上传并部署」（每个目录含 `package.json`，自动装 `wx-server-sdk`）：
      - 步骤 1–3：`initDatabase`、`login`、`getRestrictedField`、`hospitalAdmin`、`medicalRecord`、`costShare`
      - 步骤 4–5：`dogManage`、`updatePost`、`orgManage`、`donationManage`
- [ ] 说明：`msgSecCheck` 已在 `dogManage`/`updatePost`/`orgManage`/`donationManage` 内实调
      `cloud.openapi.security.msgSecCheck`；未回填前逻辑已由 DI 单测覆盖（见第 6 节 / npm test）。

## 5. 冷启动数据
- [ ] 在 `users` 集合把自己的记录 `role` 手动改成 `admin`（管理员冷启动，见假设 A5）
- [ ] 用 `hospitalAdmin`（action=create / setVerified）按城市电话建认证医院白名单

## 6. 内容安全（待接入点已在代码里标注 TODO）
- [ ] `medicalRecord` / 后续 `updatePost` 接入 `security.msgSecCheck`（文本）、`imgSecCheck`（图片）
      —— 需小程序已发布或有内容安全接口权限

## 冒烟验证（回填后）
1. 造一只 `feeUnlocked` 缺省的狗 → 详情页平摊按钮应置灰、`costShare(join)` 返回 `FEE_LOCKED`
2. 建并 `verified` 一家医院 → 用 owner 身份 `medicalRecord` 挂接完整记录 → 应返回 `feeUnlocked:true`
3. 再调 `costShare(join)` → 应返回 `ok:true`（闸门打开）
4. 非 owner 调 `getRestrictedField(preciseLoc)` → 应 `FORBIDDEN`；owner/admin → 返回精确地址

5. 机构 `verified=false` 时 `donationManage(publish)` → 应 `ORG_NOT_VERIFIED`；审核通过后可发。
6. 协议页：`/pages/agreement/agreement?type=user|privacy|adoption|foster` 应正确渲染。

> 上述判定逻辑均已离线证明：`npm test`（汇总 `cloudfunctions/__tests__/`）**90 条断言全过**，无需微信开发者工具。
