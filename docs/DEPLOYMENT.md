# 周易卦境部署说明

## 目标

这份文档用于说明如何把当前项目部署到可访问环境，并确保起卦记录、留资和健康检查都正常工作。

## 部署前提

- Node.js 24 或更高版本
- 可以写入运行时目录
- 已配置 MiniMax key

## 环境变量

在项目根目录创建 `.env.local`，并填入以下配置。

最少需要：

```bash
MINIMAX_API_KEY=你的_key
MINIMAX_MODEL=MiniMax-M2.7
```

可选：

```bash
ZHOUYI_RUNTIME_DIR=/absolute/path/to/runtime
```

如果不设置，默认写入项目根目录下的：

```text
.runtime/
```

## 构建与启动

安装依赖：

```bash
npm install
```

构建：

```bash
npm run build
```

启动：

```bash
npm run start
```

默认端口：

```text
http://localhost:3000
```

## 存储说明

当前项目使用 Node 内置 SQLite：

```text
.runtime/zhouyi.sqlite
```

保存内容：

- 起卦记录
- 留资记录

兼容迁移：

- 如果旧版 `.runtime/readings/*.json` 存在，会在数据库初始化时自动迁移
- 如果旧版 `.runtime/leads.json` 存在，也会自动迁移

## 健康检查

项目已提供健康检查接口：

```text
/api/health
```

访问示例：

[http://localhost:3000/api/health](http://localhost:3000/api/health)

返回内容包括：

- 当前服务状态
- 当前时间
- SQLite 存储状态
- MiniMax 是否已配置
- 当前模型名

## 上线注意事项

### 1. 持久化目录

不要把 `.runtime` 放在会被临时清空的无状态目录里。  
如果你的部署环境是短暂文件系统，建议显式设置：

```bash
ZHOUYI_RUNTIME_DIR=/persistent/path
```

### 2. SQLite 说明

当前项目使用的是 Node 24 的 `node:sqlite`。  
它已经可以满足当前单实例部署与轻量持久化需求，但运行时会提示 experimental warning。

这意味着：

- 本地和单机部署可用
- 适合当前阶段的轻量产品化
- 如果后续进入多实例或更高并发环境，建议升级为正式数据库

### 3. 探活与排障

上线后建议至少做两件事：

- 用 `/api/health` 做基础探活
- 用 `npm run build` 作为上线前必跑校验

## 当前适用场景

当前部署方案最适合：

- 单机部署
- 小规模真实用户访问
- 内测版
- 演示版

如果后续要继续升级到成熟线上产品，下一步建议：

- 接入正式数据库
- 增加错误日志和监控
- 接入部署平台的持久卷或外部存储
