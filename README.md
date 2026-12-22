# JobVision · 求职数据看板与 AI 岗位问答

[在线体验](http://129.204.29.41:8088/) · [开发指南](dataDashboard/README.md) · [Java 后端](https://github.com/shuli11101/ai-data-insights-dashboard-server) · [AI 服务](https://github.com/shuli11101/ai-data-insights-dashboard-ai-service)

JobVision 把岗位搜索、市场统计、求职分析和岗位原文放在同一个工作流里。求职者可以先用城市和经验缩小范围，再用自然语言补充双休、技术栈等要求，最后打开岗位详情核实推荐依据。

> 演示站使用 HTTP，请勿提交真实敏感信息。普通岗位浏览无需登录，AI 分析、收藏和个人报告需要登录。本项目不处理站内投递。

## 从一个求职问题开始

| 操作 | 页面与预期结果 |
|---|---|
| 按城市或关键词查找岗位 | [职位搜索](http://129.204.29.41:8088/jobs) 展示可翻页的列表与当前岗位详情 |
| 在[岗位问答](http://129.204.29.41:8088/ai-analyse)输入“杭州 Java 开发，必须双休，最好用 Redis” | 检索有职位描述的岗位，区分硬条件与偏好。存在候选时，可从回答末尾进入详情 |
| 在同一会话追问“那北京的呢？” | 更换城市，保留仍有效的求职条件 |
| 查看个人技能评估、JD 拆解与匹配报告 | 对照技能差距和岗位要求，收藏感兴趣的岗位 |

普通列表能展示只有基础信息的岗位。岗位问答需要 JD 正文支撑，因此两个入口的结果数量可能不同。

## 前端如何实现

- **搜索与分页**　[搜索页](dataDashboard/src/views/jobSearch/index.vue)从路由恢复筛选条件，追加分页沿用首屏的排序种子。加载状态防止重复请求。
- **流式回答**　[AI 请求层](dataDashboard/src/api/ai.ts)通过 Fetch 发送 POST，逐块解码中文并缓冲未读完的事件行。[流式状态管理](dataDashboard/src/composables/useAIStream.ts)使用 AbortController 停止旧请求。
- **来源展示**　[AI 分析页](dataDashboard/src/views/aiAnalyse/index.vue)把回答正文与岗位清单分开渲染，减少输出过程中半截链接的干扰。
- **数据图表**　[useChart](dataDashboard/src/composables/useChart.ts)按需注册 ECharts 模块，监听容器大小，组件卸载时释放图表和观察器。

## 本地运行

使用 Node.js `^22.18.0` 或 `>=24.12.0`。先按 Java 后端指南启动 API，再从本仓库根目录执行：

```sh
cd dataDashboard
npm ci
npm run dev
```

打开 <http://localhost:8082>。开发服务器将 `/api` 转发到 `http://127.0.0.1:8081`。浏览器只调用业务后端，模型密钥与内部令牌由服务端管理。

在 `dataDashboard/` 运行 `npm run build` 进行类型检查和生产构建。产物位于 `dist/`，生产环境由 Nginx 托管。详见[部署手册](https://github.com/shuli11101/ai-data-insights-dashboard-server/blob/main/deploy/README.md)。
