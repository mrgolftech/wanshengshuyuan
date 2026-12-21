# VPS 会员版部署与运维指南（Node + TypeScript + SQLite）

本项目采用**构建开关（`VITE_ENABLE_AUTH`）**实现“一套代码、双模式发布”：

| 模式 | 构建命令 | 部署目标 | 功能范围 |
| :--- | :--- | :--- | :--- |
| **公开纯书单版**（默认） | `npm run build` | GitHub Pages | 纯静态书单展示，**不含**登录、后台管理与网盘下载链接 |
| **VPS 会员下载版** | `npm run build:auth` + `npm run build:server` | 自有 Linux VPS | 开启邀请码注册、登录、后台管理、夸克网盘下载链接（登录可见 + 每日限流 + 日志审计） |

---

## 1. 本地开发与联调

需要开两个终端（均在 `html/` 目录，要求 Node.js `>= 22.13` / 推荐 `24`）：

```bash
# 终端 1：启动 Node + SQLite API 服务（监听 127.0.0.1:3001）
npm run dev:server

# 终端 2：启动开启认证开关的前端开发服务器（自动代理 /api -> 3001）
npm run dev:auth
```

首次启动后端时，如果数据库为空且未配置 `ADMIN_PASSWORD`，会在终端打印一次随机生成的管理员初始密码；登录后可在 `#/auth` 修改密码，并在 `#/admin` 生成邀请码和配置夸克链接。

---

## 2. VPS Docker 一键部署（拉取 GitHub GHCR 预构建镜像）

GitHub Actions（`.github/workflows/docker.yml`）已自动构建并发布包含会员登录、后台管理与夸克资源下载模块的轻量镜像（基于 `node:24-alpine`，`linux/amd64`）：

- 镜像地址：`ghcr.io/mrgolftech/wanshengshuyuan:latest`（以及各版本标签如 `:v0.3`）

在 VPS 上只需准备一个空目录，放入 `docker-compose.yml`、`.env`（由 `.env.example` 改名）与 `./data/wansheng.db` 即可，**无需在 VPS 本地编译**：

```bash
cp .env.example .env
# 编辑 .env：按需设置 BIND_ADDR、COOKIE_SECURE=true（反代 HTTPS 时）
docker compose pull
docker compose up -d
docker logs --tail 30 wansheng-archive
```

后续更新版本只需执行：
```bash
docker compose pull && docker compose up -d
```

### Nginx Proxy Manager 反向代理配置
- 若 NPM 运行在宿主机 `host` 网络：`BIND_ADDR=127.0.0.1`，NPM Forward 填 `127.0.0.1:3001`。
- 若 NPM 运行在 Docker 桥接网络（例如 `rn` 的 `root_default`，网关 `172.18.0.1`）：`BIND_ADDR=172.18.0.1`，NPM Forward 填 `172.18.0.1:3001`（既不对公网暴露 `3001`，NPM 也能直连）。
- 开启 SSL（HTTPS）并勾选 Force SSL。

---

## 3. 夸克网盘链接批量导入（支持一书多卷）

支持两种方式导入（同本书多卷如「上册 / 下册」「第1卷 / 第2卷」可并存不覆盖）：

1. **CLI 直接同步 `share_links.json`（推荐给 Agent / 运维维护）**：
   ```bash
   # 严格按 ISBN 匹配 books.json，自动识别卷册后缀并跳过同名不同书的 ISBN
   DATA_DIR=./data npm run import:quark -- ../books/share_links.json
   ```
2. **后台管理页粘贴批量导入**（`#/admin` →「夸克资源链接」→「批量导入」），每行一条（逗号或 Tab 分隔）：

```text
9787108037909, https://pan.quark.cn/s/xxxxxx, abcd, epub, 4.2MB, , 精排文字版
072, https://pan.quark.cn/s/yyyyyy, 1234, epub, 6.1MB, 上册
```

## 4. 数据备份

所有用户、邀请码、夸克链接与获取日志均保存在 `./data/wansheng.db`（WAL 模式），定期备份整个 `./data/` 目录即可。**切勿将 `.env` 或 `data/*.db` 提交到公开 GitHub 仓库**（`.gitignore` 已默认屏蔽）。
