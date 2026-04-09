# 网站临时公网部署方案

## 目标

将当前网站临时部署在这台 Ubuntu 电脑上，并通过公网让任何人都能访问。

当前建议的访问链路为：

`公网网址` -> `Cloudflare Tunnel` -> `这台电脑的 3000 端口` -> `Next.js 生产服务`

这是一份临时公开访问方案，适合当前阶段先让网站对外可访问，但不适合作为后续登录、上传、AI、支付等能力的长期正式生产架构。

## 适用范围

本文档包含以下内容：

- 如何以生产模式运行当前 Next.js 项目
- 如何通过隧道将本地服务暴露到公网
- 如何把手工启动改成可持续运行的后台服务
- 如何做最基本的运行检查
- 当前方案的限制，以及后续正式化迁移方向

本文档不包含以下内容：

- 购买和绑定正式域名
- 登录系统设计
- 支付、上传能力的技术设计
- 迁移到云服务器的详细实施方案

## 推荐方案

临时公网访问建议采用 `Cloudflare Tunnel`。

原因如下：

- 不需要直接暴露家庭或办公网络的路由器端口
- 不依赖本机具备公网入站能力
- HTTPS 更容易获得
- 比直接把个人电脑暴露到公网更安全、更现实
- 后续迁移到正式域名和云环境更顺畅

## 部署阶段

### 第一阶段：本机以生产模式运行网站

不建议长期使用 `next dev` 对公网提供服务。

应改为生产模式运行：

```bash
cd /path/to/zhouyi
npm install
npm run build
npm run start
```

应用默认会监听 `3000` 端口。

本机验证方式：

```bash
curl -I http://127.0.0.1:3000
```

期望结果：

- 返回成功响应，例如 `200 OK`

如果需要固定端口，可使用：

```bash
PORT=3000 npm run start
```

### 第二阶段：通过 Cloudflare Tunnel 暴露本地服务

在 Ubuntu 机器上安装 `cloudflared`，并验证安装成功：

```bash
cloudflared --version
```

为了最快完成临时公网开放，可先使用以下命令将本地 `3000` 端口暴露出去：

```bash
cloudflared tunnel --url http://localhost:3000
```

执行成功后，`cloudflared` 会输出一个公网地址。把这个地址发给别人，对方就可以从互联网访问你的网站。

到这里，最小可用的公网部署就完成了。

### 第三阶段：把手工启动改成后台常驻服务

测试阶段可以手工开两个终端运行，但如果希望这套方案可重复使用，就需要把它变成后台常驻服务。

需要管理两个长期进程：

- Next.js 生产服务
- Cloudflare Tunnel 进程

推荐使用：

- `systemd`

服务应具备以下能力：

- 开机自动启动
- 异常退出后自动重启
- 日志可查看

应用服务应负责：

- 以项目目录作为工作目录
- 执行 `npm run start`
- 监听 `3000` 端口

隧道服务应负责：

- 将公网流量转发到 `http://localhost:3000`
- 在中断后自动恢复

典型管理命令如下：

```bash
sudo systemctl daemon-reload
sudo systemctl enable your-app.service
sudo systemctl start your-app.service
sudo systemctl status your-app.service

sudo systemctl enable cloudflared.service
sudo systemctl start cloudflared.service
sudo systemctl status cloudflared.service
```

### 第四阶段：完成最基本的运行检查

部署完成后，至少要检查以下项目：

- 外网其他设备是否能打开公网地址
- 首页是否正常显示
- 静态资源是否正常加载
- 刷新页面是否正常
- 手机 4G/5G 网络是否可访问
- 电脑重启后服务是否能恢复
- 两个服务在异常退出后是否能自动恢复

常用日志查看命令：

```bash
journalctl -u your-app.service -f
journalctl -u cloudflared.service -f
```

## 最低安全要求

即使这只是临时公开访问，也不能完全裸奔。

至少应满足以下要求：

- 使用 `npm run build` 和 `npm run start` 以生产模式运行
- 不对公网暴露开发服务器
- 密钥不写入代码仓库
- 后续 API Key 使用环境变量管理
- 优先通过隧道提供 HTTPS

## 当前方案的已知限制

这台电脑直跑网站的方式有明确上限。

运行层面的限制：

- 电脑一旦关机，网站就无法访问
- 本地网络一旦波动，公网访问也会不稳定
- 本地硬件和本地磁盘不适合作为长期正式生产基础设施

产品能力层面的限制：

- 登录系统不应长期建立在单机脆弱环境上
- 上传文件不应长期存储在本地磁盘
- AI 功能需要更稳妥的服务端密钥管理和调用控制
- 支付能力需要稳定的 webhook、日志审计和高可用环境

## 后续正式化架构方向

当前方案只适合“先上线、先让别人访问”。

当网站开始接入登录、上传、AI、支付时，推荐迁移顺序如下：

1. 保留当前前端代码，但把运行环境迁到云服务器或托管平台
2. 购买并绑定正式域名
3. 配置正式 HTTPS 和 DNS
4. 引入数据库、认证系统和对象存储
5. 接入 AI 功能，并做好服务端密钥管理和限流
6. 在稳定公网生产环境中再接支付能力
7. 最后补监控、备份、告警和风控能力

## 推荐执行顺序

1. 先把当前网站以生产模式跑起来
2. 安装并验证 `cloudflared`
3. 用临时 tunnel 地址验证公网访问
4. 把应用进程改成 `systemd` 服务
5. 把隧道进程改成 `systemd` 服务
6. 验证重启恢复和日志可查
7. 把这套方案仅作为临时公网环境使用
8. 在上线登录、上传、AI、支付前迁移到正式生产架构

## 最短验证命令

最快的验证路径如下：

```bash
cd /path/to/zhouyi
npm run build
npm run start
```

然后另开一个终端执行：

```bash
cloudflared tunnel --url http://localhost:3000
```

如果以上两步都成功，并且返回了一个公网 URL，那么这个网站就已经可以被互联网访问。
