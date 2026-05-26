# Flowise 二开练手版

这是一个基于 Flowise 社区版源码整理出来的中文二开练手项目，目标很直接：

- 保留主流程可运行能力
- 去掉明显的上游宣传入口
- 做一些偏保守的代码收口和目录整理
- 让核心智能应用链路更清晰，便于外部审阅

## 项目说明

这个仓库不是官方原版，也不是商业分发包，更偏向个人学习、练手和审阅展示。

- 来源：Flowise 社区版
- 方向：中文化、轻量化、保守整理
- 风格：尽量少动核心逻辑，以可读性和可审阅性优先

## 能力亮点

当前版本重点保留并强化了可直接观察到的智能应用能力：

- 工作流编排：`Chatflows` 与 `Agentflows` 双路径
- 知识入库与检索：`Document Stores`、向量检索与配置
- 智能能力扩展：`Tools`、`Assistants`、`Credentials` 组合调用
- 质量评估链路：`Datasets`、`Evaluators`、`Evaluations`

## 快速开始

环境要求：

- Node.js `>= 20`
- PNPM `>= 10`

安装依赖：

```bash
pnpm install
```

启动开发环境：

```bash
pnpm dev
```

启动本地服务：

```bash
pnpm start
```

默认访问地址：

- `http://localhost:3000`

## 目录结构

- `packages/server`：后端服务
- `packages/ui`：前端界面
- `packages/components`：节点与集成组件
- `packages/agentflow`：Agent Flow 扩展
- `packages/observe`：观测能力扩展
- `packages/api-documentation`：接口文档模块

## 当前整理内容

- 根文档改为中文主说明
- 去除上游社区、社交媒体、Cloud 宣传入口
- 增加本地实例信息展示
- 移除顶部对上游 GitHub star 的实时请求
- 前端剥离企业版登录相关入口
- 后端主运行链路移除 `server/src/enterprise` 依赖并完成目录剥离

## 当前状态

仓库已完成主要收口，适合放到 GitHub 供外部审阅。

当前仍建议保留：

1. `LICENSE.md`
2. 原始版权声明
3. 这份整理说明

## 开发说明

常用命令：

```bash
pnpm build
pnpm test
pnpm lint
```

如果构建时出现内存不足，可在 PowerShell 中执行：

```powershell
$env:NODE_OPTIONS="--max-old-space-size=4096"
pnpm build
```

## 许可证

- 原项目许可证见 [LICENSE.md](./LICENSE.md)
- 本仓库新增的说明文案与整理内容，不改变上游源码原有许可证边界
