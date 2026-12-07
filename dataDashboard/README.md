# JobVision · AI 数据洞察求职仪表盘（前端）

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
npm install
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
| `/ai-analyse` | AI 分析（技能评估 / JD 拆解 / 多轮对话） |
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
| `match` | 岗位匹配面板 | 走独立接口 `/api/ai/match` |

单轮场景统一调用 `POST /api/ai/chat` 并以流式返回；提示词与输出小节由后端维护，前端按 `## 小节标题` 解析文本（见 `src/utils/aiText.ts`），因此新增场景需要前后端同时约定小节结构。

## 接口约定

- 统一响应结构 `{ code, message, data }`，`code !== 200` 时前端直接 reject（见 `src/utils/request.ts`）
- 登录后请求自动携带 `Authorization: Bearer <token>`
- 岗位列表分页必须回传首屏的 `seed`，否则每页顺序会重算导致重复/漏项；`total` 已按上限截断（`min(总数, 5000)`）
- AI 匹配分析、技能评估等生成类接口需要登录；报告与分析历史按账号存储
