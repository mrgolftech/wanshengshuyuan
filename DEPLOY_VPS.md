# VPS 会员版构建、部署与运维指南（Node + TypeScript + SQLite）

本项目采用**构建开关（`VITE_ENABLE_AUTH`）**实现“一套代码、双模式发布”：

| 模式 | 构建方式 | 部署目标 | 功能范围 |
| :--- | :--- | :--- | :--- |
| **公开纯书单版**（默认） | `npm run build`（`.github/workflows/deploy.yml`） | GitHub Pages | 纯静态书单展示，**不含**登录、后台管理与网盘下载链接 |
| **VPS 会员下载版** | `npm run build:auth` + `npm run build:server`（`.github/workflows/docker.yml`） | 自有 Linux VPS | 邀请码注册、登录、后台管理、一书多卷夸克下载（登录可见 + 单终端限制 + 每日限流 + 日志审计） |

---

## 1. GitHub Actions 自动构建 Docker 镜像（GHCR）

仓库已内置 [.github/workflows/docker.yml](./.github/workflows/docker.yml) 与 [Dockerfile](./Dockerfile)（基于轻量 `node:24-alpine`，`linux/amd64`，约 250 MB）：

- **触发时机**：推送 `main` 分支、推送 `v*` 标签（如 `v0.4`），或在 GitHub Actions 手动点 `Run workflow`。
- **产物镜像**：
  - `ghcr.io/mrgolftech/wanshengshuyuan:latest`（跟随 `main`）
  - `ghcr.io/mrgolftech/wanshengshuyuan:v0.4` / `:0.4`（跟随语义化版本 Tag）
- **安全隔离**：[.dockerignore](./.dockerignore) 严格排除 `data/`、`*.db*`、`.env`、`.git`，镜像中**不包含任何数据库、账号密码或真实网盘下载链接**。
- **镜像可见性前提**：GHCR 首次发布新 Package 默认为 **Private**。请二选一：
  1. 在 GitHub Package Settings 将镜像改为 **Public**（因不含敏感数据，最省事，VPS 可免密直接 `pull`）；
  2. 保持 Private，并在 VPS 执行一次 `docker login ghcr.io -u <github_user>`。

---

## 2. VPS 一键部署（持久化卷挂载，无需本地编译）

在 VPS 上准备独立目录（例如 `/root/wsbooks`），放入 `docker-compose.yml`、`.env` 与 `./data/` 目录（挂载为持久化卷 `./data:/app/data`）：

```bash
mkdir -p /root/wsbooks/data
cd /root/wsbooks
# 放入 docker-compose.yml 与 .env（可参考 .env.example）
docker compose pull
docker compose up -d
docker logs --tail 30 wansheng-archive
```

### 关键环境变量说明（`.env`）

| 变量 | 推荐值 | 说明 |
| :--- | :--- | :--- |
| `BIND_ADDR` | `127.0.0.1` | 宿主机监听地址（同机 NPM 在 `host` 网络用 `127.0.0.1`；若 NPM 在独立桥接网络，填该网桥网关 IP） |
| `COOKIE_SECURE` | `true` | 反代开启 HTTPS 后强制 Cookie 带 `Secure` 属性 |
| `TRUST_PROXY` | `auto` | 仅当直连来源为回环/内网（如 NPM）时采信 `CF-Connecting-IP` → `X-Real-IP` → `X-Forwarded-For`，既能穿过 Cloudflare + NPM 捕获真实访客 IP，又防公网伪造头 |
| `MAX_SESSIONS_PER_USER` | `1` | 单账号最大同时在线终端数（默认 `1`，后登自动踢掉旧终端） |
| `DAILY_DOWNLOAD_LIMIT` | `20` | 普通读者每日最多获取下载链接的图书数（同日重复查看同一本不重复计次，管理员不限） |
| `SESSION_DAYS` | `30` | 登录会话有效期（天） |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | 按需设置 | 仅当 `wansheng.db` 中 `users` 表为空时生效；未设置密码时自动生成 16 位强密码打印至启动日志 |

---

## 3. Nginx Proxy Manager + Cloudflare 反向代理

- **Forward Scheme / Host / Port**：`http` → `127.0.0.1` → 容器映射的宿主机端口（若默认 `3001` 已被占用，在 `docker-compose.yml` 改为其他空闲端口如 `127.0.0.1:3025:3001`）。
- **SSL**：选择对应域名或通配符证书，开启 **Force SSL**、**HTTP/2** 与 **Block Exploits**。
- **Cloudflare DNS（可选）**：添加 A 记录指向 VPS IP，直连或开启代理（小黄云）均可；开启代理时 SSL/TLS 加密模式设为 `Full` 或 `Full (strict)`，后端将通过 `CF-Connecting-IP` 自动记录访客真实源 IP。

---

## 4. 数据库持久化、安全升级与链接维护

SQLite 数据库通过卷挂载持久化在宿主机 `./data/wansheng.db`（容器内 `/app/data/wansheng.db`，WAL 模式）：

### 日常升级镜像（保留线上全部用户与数据）
```bash
cd /root/wsbooks
docker compose pull
docker compose up -d
docker image prune -f
```
> 升级只会重建容器并加载新镜像，宿主机挂载卷 `./data/wansheng.db` **不会被覆盖或清空**。

### 首次冷启动替换预置数据库（仅限线上尚无新用户时）
```bash
docker compose stop
rm -f ./data/wansheng.db-wal ./data/wansheng.db-shm
# 将本地生成的干净单文件 wansheng.db 上传至 ./data/wansheng.db
docker compose up -d
```

### 上线后增量同步夸克链接（不覆盖用户、邀请码与日志）
支持一书多卷（如 `上册 / 下册`、`导论 / 第1卷 / 第2卷`）并存；严格按 13 位 ISBN 匹配 `src/data/books.json`，自动跳过同名不同书的 ISBN：

```bash
# 方式 1（推荐）：将新生成的 share_links.json 拷入容器执行增量 upsert
docker cp share_links.json wansheng-archive:/tmp/share_links.json
docker exec wansheng-archive node dist-server/importShareLinks.js /tmp/share_links.json
docker exec wansheng-archive rm -f /tmp/share_links.json

# 方式 2：在管理后台 #/admin →「夸克资源链接」单本录入或批量粘贴 CSV/TSV
# 格式：ISBN或编号, 夸克链接, 提取码, 格式, 大小, 卷册标签, 备注
```

### 定期备份
备份宿主机 `./data/` 目录即可。**切勿将 `.env`、`share_links.json` 或 `data/*.db` 提交至公开 GitHub 仓库**（`.gitignore` 与 `.dockerignore` 已默认屏蔽）。

---

## 5. 本地开发与联调（Node.js >= 22.13 / 推荐 24）

```bash
# 终端 1：启动后端 API（127.0.0.1:3001）
npm run dev:server

# 终端 2：启动开启认证开关的前端（Vite 自动代理 /api -> 3001）
npm run dev:auth
```
