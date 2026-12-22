# JobVision · Web 开发指南

[项目首页](../README.md) · [Java 接口与服务](https://github.com/shuli11101/ai-data-insights-dashboard-server) · [AI 服务](https://github.com/shuli11101/ai-data-insights-dashboard-ai-service)

基于岗位数据与 AI 的求职辅助工具，提供岗位搜索与详情、AI 匹配分析、个人技能评估、JD 岗位拆解、收藏与报告管理等功能。

本仓库只包含前端代码，接口由 Spring Boot 服务提供（默认运行在 `8081`）。

## 技术栈

| 分类 | 选型 |
| --- | --- |
| 框架 | Vue 3.5（Composition API + `<script setup>`） |
| 语言 | TypeScript |
| 构建 | Vite 8 |
| UI | Element Plus |
| 状态管理 | Pinia |
| 路由 | Vue Router |
| 图表 | ECharts（`echarts/core` 按需引入，统一在 `src/composables/useChart.ts` 注册） |
| 样式 | Sass（scoped SCSS） |
| 质量 | ESLint + Oxlint + Prettier + Vitest |

## 快速开始

前置条件：

- Node.js `^22.18.0` 或 `>=24.12.0`
- 后端服务已在 `http://127.0.0.1:8081` 启动

```sh
npm ci
npm run dev
```

开发服务器固定运行在 <http://localhost:8082>，`/api` 请求会代理到 `http://127.0.0.1:8081`（见 `vite.config.ts`）。

## 常用脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动开发服务器（8082） |
| `npm run build` | 类型检查 + 生产构建 |
| `npm run build-only` | 仅执行 Vite 构建 |
| `npm run preview` | 预览构建产物 |
| `npm run type-check` | `vue-tsc` 类型检查 |
| `npm run lint` | Oxlint + ESLint（含自动修复） |
| `npm run test:unit` | Vitest 单元测试 |
| `npm run format` | Prettier 格式化 `src/` |

## 目录结构

```text
src/
├── api/            # 接口封装：server.ts（业务）、ai.ts（AI 流式）、conversation.ts（历史会话）
├── components/     # 通用组件（AI 面板、JD 面板、图表卡片等）
├── composables/    # useAIStream（SSE 解析）、useChart（ECharts 容器）
├── router/         # 路由表
├── stores/         # Pinia：用户、个人信息、城市等
├── utils/          # request 封装、token、薪资格式化、AI 文本解析
└── views/          # 页面
```

## 页面路由

| 路径 | 页面 |
| --- | --- |
| `/` | 首页（搜索、宣传位、岗位推荐、市场图表） |
| `/ai-analyse` | AI 分析（技能评估 / JD 拆解 / 多轮对话 / 岗位问答） |
| `/jobs` | 职位搜索（列表 + 右侧详情） |
| `/job/:id` | 岗位详情 |
| `/reports` | 分析报告 |
| `/favorites` | 收藏职位 |
| `/personal-info` | 个人中心（基本资料、求职意向） |
| `/about`、`/agreement/user`、`/agreement/privacy` | 关于、用户协议、隐私政策 |
| `/login`、`/register`、`/reset-password` | 登录、注册、重置密码（全屏页，不套导航） |

## AI 能力与场景

| scene | 入口 | 说明 |
| --- | --- | --- |
| `skill` | AI 分析页 | 个人技能评估（竞争力评分、薪资区间、能力雷达等） |
| `jd` | AI 分析页 | JD 岗位拆解 |
| `jdDesc` | 职位搜索 / 岗位详情的「JD 岗位描述」面板 | 与 `jd` 同一套小节，入口独立 |
| `chat` | AI 分析页 | 多轮对话 |
| `jobSearch` | AI 分析页 → 岗位问答 | 按 JD 回答、展示岗位来源、在同一会话追问或总结需求 |
| `match` | 岗位匹配面板 | 走独立接口 `/api/ai/match` |

除独立匹配接口外，分析与对话共用 `POST /api/ai/chat`。结构化报告通过 [aiText.ts](src/utils/aiText.ts) 解析小节。岗位问答单独处理正文和来源，避免所有回答都被套用报告结构。

## 排查流式对话

1. [api/ai.ts](src/api/ai.ts) 用 Fetch 发 POST，独立处理授权头和响应流。最多发送最近 30 条消息，单条上限 8000 字符。这个限制与后端用于摘要的窗口分别生效。
2. TextDecoder 以流式模式解码。未读完的一行留在缓冲区，下一块到达后再拼接。检查服务是否按约定发送单行 `data:` 事件及 `[DONE]`。
3. [useAIStream.ts](src/composables/useAIStream.ts) 在新请求开始前中止旧请求。排查会话切换时，确认旧请求的清理逻辑没有覆盖新请求的状态。
4. [分析页](src/views/aiAnalyse/index.vue) 的 `jobSearchReplyForDisplay` 拆分来源。若正文正常但链接缺失，先检查服务端是否返回有效岗位清单，再检查展示逻辑。

## 手动回归

| 路径 | 检查项 |
|---|---|
| 搜索与详情 | 切换城市、加载下一页、收藏后重新打开详情，核对筛选与收藏状态 |
| 岗位问答 | 搜索“杭州 Java，必须双休”，追问“那北京呢？”，再要求只总结。核对城市变化、条件保留和来源显示 |
| 分析报告 | 切换报告并调整容器宽度，核对图表是否重新布局 |
| 关于页面 | 在 HTTP 环境点击复制。自动复制失败时应能手动选择首页地址 |

构建前执行 `npm run type-check`，生产构建执行 `npm run build`。若从仓库根目录操作，先进入 `dataDashboard/`。

## 接口约定

- 统一响应结构 `{ code, message, data }`，`code !== 200` 时前端直接 reject（见 `src/utils/request.ts`）
- 登录后请求自动携带 `Authorization: Bearer <token>`
- 岗位列表分页必须回传首屏的 `seed`，否则每页顺序会重算导致重复/漏项；`total` 已按上限截断（`min(总数, 5000)`）
- AI 匹配分析、技能评估等生成类接口需要登录；报告与分析历史按账号存储
