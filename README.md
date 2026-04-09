# zhouyi

周易卦境是一个基于 Next.js 构建的简体中文起卦网站，核心体验围绕“大衍起卦”展开。项目当前已经具备品牌首页、起卦入口、结果页、追问、留资，以及专业板与摄像头分策模式。

## 当前能力

- 首页、起卦页、结果页、学习页、关于页
- 三种起卦模式：完整模拟、快速模式、专业板
- 专业板支持手绘分界与摄像头手势分策
- 结果页展示本卦、变卦、动爻、结构解读、《周易》原文
- 内置 `64 卦卦辞 + 384 爻辞`
- MiniMax 追问解读
- 留资表单与本地持久化

## 技术栈

- Next.js 16
- React 19
- TypeScript
- MediaPipe Hand Landmarker
- Node 内置 SQLite

## 本地运行

在项目目录执行：

```bash
npm install
npm run dev
```

默认打开：

[http://localhost:3000](http://localhost:3000)

如果你想直接进入起卦页：

[http://localhost:3000/qigua](http://localhost:3000/qigua)

如果你想进入专业板：

[http://localhost:3000/qigua/professional](http://localhost:3000/qigua/professional)

## 环境变量

在项目根目录创建 `.env.local`：

```bash
MINIMAX_API_KEY=你的_minimax_key
MINIMAX_MODEL=MiniMax-M2.7
```

说明：

- `MINIMAX_API_KEY` 用于追问解读
- `MINIMAX_MODEL` 可选，不填时默认使用 `MiniMax-M2.7`

## 数据存储

项目当前已经从纯 JSON 文件存储升级为 SQLite。

运行时目录：

```text
.runtime/
```

当前主要数据文件：

```text
.runtime/zhouyi.sqlite
```

存储内容包括：

- 起卦记录
- 留资记录

兼容逻辑：

- 如果 `.runtime/readings` 里存在旧版 JSON 起卦记录，会在数据库初始化时自动迁移
- 如果 `.runtime/leads.json` 存在旧版留资数据，也会自动迁移

## 验证命令

开发过程中推荐至少执行：

```bash
npm run lint
npm run build
```

## 目录说明

主要目录：

```text
src/app
src/components
src/lib
docs
```

重点文件：

- `src/lib/divination.ts`：成卦与结果组装
- `src/lib/interpretation.ts`：问题分类与规则层解读策略
- `src/lib/minimax.ts`：MiniMax 集成
- `src/lib/store.ts`：SQLite 存储层
- `src/components/professional-board.tsx`：专业板主交互

## 当前阶段

项目现在已经不只是演示原型，而是一个可持续迭代的体验型产品雏形。  
如果继续沿成熟产品路线推进，下一步重点会是：

- 完善部署与线上运行文档
- 补监控与异常追踪
- 继续拆解读策略层
- 增加最基础的行为测试
