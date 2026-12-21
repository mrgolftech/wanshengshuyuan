# 万圣书园月榜档案（All Sages Monthly Archive）

万圣书园创办于 1993 年，是北京最具代表性的独立人文社科书店，其月度畅销榜以学术性与思想深度著称。本站为非官方读者整理项目，完整收录 2023 年 10 月至 2026 年 11 月共 **36 期**万圣书园月度畅销榜，并汇集豆瓣评分与历次上榜轨迹，支持桌面、平板与移动端三端自适应及浅色/夜间双主题切换。

- **在线预览**：https://mrgolftech.github.io/wanshengshuyuan/
- **当前版本**：[V0.3](https://github.com/mrgolftech/wanshengshuyuan/releases/tag/v0.3)
- **数据更新**：2026 年 12 月 16 日

---

## 数据概览

| 指标 | 数值 |
| --- | --- |
| 收录月榜期数 | 36 期（2023.10、2024.01 – 2026.11，每期 20 本） |
| 去重图书总数 | 210 种（编号 `001` – `210`） |
| 累计上榜记录 | 720 条 |
| 豆瓣有效评分 | 201 本（均分 **8.15**，9.0+ 高分佳作 21 本） |
| 封面资源 | 210 套双规格 WebP（列表缩略图 + 详情高清图） |

---

## 核心特性

- **六大核心视图（Hash 路由）**
  - **首页（`#/`）**：书店背景与月榜简介、档案数字卡片、最新一期横向速览、殿堂长青 Top 6、豆瓣 9.0+ 高分遗珠及书店坐标导览。
  - **历期月榜（`#/months/:ym`）**：按年份分组切换全部 36 期（桌面端支持键盘 `←` / `→` 翻期），Top 3 领衔展台 + 第 4–20 名完整书单，内置 `NEW` / `回榜` / `▲` / `▼` / `蝉联` 状态徽章。
  - **殿堂与洞察（`#/hall-of-fame`）**：长青霸榜、豆瓣口碑、状元三甲三榜切换；Top 3 内嵌 36 期原生 SVG 名次走势图；常客出版社 Top 10（点击联动跳转筛选）、评分区间直方图与出版年份分布。
  - **全书目检索（`#/catalog`）**：覆盖书名、原榜名、作者、译者、出版社、ISBN 与别名的实时检索；支持多维筛选、5 种排序及封面/列表双视图切换。
  - **书籍详情（`#/book/:id`）**：高清封面与全屏灯箱（支持点击遮罩与 `Esc` 关闭）、完整出版档案、ISBN 一键复制、豆瓣五星分布条、可点击跳转月榜的交互式走势图，以及默认折叠的编校注记。
  - **关于万圣（`#/about`）**：万圣书园经典蓝白图腾标志解读、五道口现址与营业时间、1993 年至今迁址历史沿革、月榜价值与本站非官方整理说明。
- **纸墨视觉与双主题**：提供「浅色阅读（Light）」与「夜间阅读（Dark）」双主题（`localStorage` 持久化）、实体书脊压痕阴影与万圣书园经典蓝白图腾 SVG 标识。
- **轻量与自包含**：所有清洗后的 JSON 数据与 WebP 封面均内置于仓库中，不引入重型图表库，构建与部署零外部目录依赖。

---

## 技术栈

- **框架与构建**：Vite 6 + React 19 + TypeScript
- **样式与动效**：Tailwind CSS v4 + `lucide-react` + `motion`
- **可视化**：手写原生 SVG 组件（名次走势折线图、评分分布直方图等）
- **数据处理**：Python 3 + Pillow（`scripts/prepare_data.py`，仅本地更新数据时运行）

---

## 目录结构

```text
.
├── .github/workflows/deploy.yml  # GitHub Pages 自动构建与部署工作流
├── public/
│   ├── favicon.svg               # 站点图标
│   └── covers/
│       ├── thumb/                # 210 张列表缩略封面（WebP）
│       └── full/                 # 210 张详情高清封面（WebP）
├── scripts/
│   └── prepare_data.py           # 本地数据清洗与封面压缩脚本
├── src/
│   ├── components/               # Layout、BookCover、RankTrendSvg、AllSagesLogo 等组件
│   ├── data/                     # books.json、months.json、stats.json 及读取工具
│   ├── pages/                    # 5 大页面视图
│   ├── App.tsx
│   ├── index.css                 # 双主题 Design Tokens 与全局样式
│   └── router.ts                 # Hash 路由实现
├── AGENTS.md                     # 开发方案、设计规范与验收标准
├── progress.md                   # 开发进展与测试验收记录
├── package.json
└── vite.config.ts                # 相对路径配置（base: './'）与分包配置
```

---

## 本地开发与构建

环境要求：Node.js 20+（推荐 Node 22）。

```bash
# 安装依赖
npm ci

# 启动开发服务器
npm run dev

# 生产构建（输出至 dist/）
npm run build

# 本地预览生产构建产物
npm run preview
```

---

## 部署指南

站点采用 Hash 路由与相对静态路径（`base: './'`），可零配置部署到任意子路径或根域名：

- **GitHub Pages（公开纯书单版）**：已内置 `.github/workflows/deploy.yml`，显式关闭认证开关（`VITE_ENABLE_AUTH=false`），推送至 `main` 分支自动构建并发布不带登录、后台与资源链接的纯静态版本。
- **Cloudflare Pages（公开纯书单版）**：连接本仓库，Build command 设为 `npm run build`，Build output directory 设为 `dist`。
- **自有 VPS（会员下载版）**：开启构建开关 `VITE_ENABLE_AUTH=true` 并配合内置 Node + TypeScript + SQLite 后端容器化部署，详见 [DEPLOY_VPS.md](./DEPLOY_VPS.md)。

---

## 增量数据更新

后续新增月份或刷新豆瓣资料时，按 [DATA_UPDATE.md](./DATA_UPDATE.md) 更新上级 `source/` 真源后，在项目内执行：

```bash
python scripts/prepare_data.py
npm run build
```

页面中的期数、书目总数、时间跨度、出版年份分布、走势图刻度与页脚更新日期均自动从 `src/data/` 动态读取，确认无误后 `git push origin main` 即可自动部署。

---

## 相关文档

- [DEPLOY_VPS.md](./DEPLOY_VPS.md)：VPS 会员下载版（Node + SQLite + Docker）部署与夸克链接批量导入指南。
- [DATA_UPDATE.md](./DATA_UPDATE.md)：月榜抓取、豆瓣核对与自动化构建完整 SOP。
- [AGENTS.md](./AGENTS.md)：完整设计规范、色彩与排版 Token、信息架构及验收标准。
- [progress.md](./progress.md)：V0.1 阶段开发进展、静态产物审计与三端浏览器验收记录。
