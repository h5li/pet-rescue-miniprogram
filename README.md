# 流浪动物救助 / 领养 / 寄养 微信小程序

## 项目简介

这是一个「流浪动物救助 / 领养 / 寄养」微信小程序项目。

目标是为流浪动物救助场景提供一个线上平台，预计覆盖以下方向（具体以后续需求为准）：

- **救助**：发布/记录流浪动物救助信息
- **领养**：展示待领养动物，支持领养申请流程
- **寄养**：连接寄养需求方与寄养提供方

## 当前状态

**骨架阶段（P0 补齐）。** 需求文档 v1.2 已到位，技术方案已定，8 页骨架 + 云函数目录骨架已搭好，业务逻辑待分步填充。

- 技术选型：**微信原生小程序 + 微信云开发**（见 `docs/tech-design.md`）
- 已完成：需求归档、技术方案、8 页占位、15 个云函数目录骨架、云开发初始化占位

## 文档

- [需求文档 v1.2](docs/requirements-v1.2.md)
- [技术方案设计](docs/tech-design.md)

## 目录结构

```
pet-rescue-miniprogram/
├── docs/                   # 需求 + 技术方案
├── miniprogram/            # 小程序前端（app.* + 8 页 + constants + utils）
├── cloudfunctions/         # 15 个云函数（权限层，见 cloudfunctions/README.md）
├── project.config.json
├── README.md
└── .gitignore
```

## 上手前需回填

- `miniprogram/app.js` 与云函数中的云环境 ID `YOUR_CLOUD_ENV_ID`
- `project.config.json` 中的 AppID（当前为测试号 `touristappid`）

## 待办（按路线图）

- [x] P0：项目骨架 8 页 + 云函数目录
- [ ] P1：数据模型 + 云函数权限层 + 认证医院库 + 平摊解锁校验 + 机构审核 + 我的页 + 内容安全 + 协议文件 → 提审
- [ ] P2 及以后：见需求第 9 节路线图

## 说明

本项目暂时放在 `AutoResearchClaw` 仓库的子目录中，未来可能会拆分为独立仓库。
