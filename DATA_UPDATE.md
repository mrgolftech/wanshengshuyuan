# 万圣书园月榜画廊 · 增量数据采集与自动化构建 SOP

> 本文档用于规范后续**每月新增月榜**或**刷新豆瓣数据**时的完整操作流程。前端页面与清洗脚本均已改为**动态读取**，正常增量更新只需维护真源并运行脚本，无需修改前端代码。

---

## 1. 目录职责总览

项目根目录（如 `C:\Users\ustbg\Desktop\书单\`）与本仓库（`html/`）的分工如下：

| 目录 / 文件 | 职责 | 是否进入前端仓库 |
| --- | --- | --- |
| `万圣书园/YYYY-MM 万圣书园书单.jpg` | 微博月榜原始大图归档 | 否（严禁泄露至前端） |
| `万圣书园月榜补图来源.json` | 微博原帖 URL、原图 URL、尺寸与 SHA-256 留证 | 否 |
| `万圣书院 打印（补至YYYY年M月）.docx` | 逐月 Word 书单总档 | 否 |
| `source/catalog.json` | **规范书目真源**（含豆瓣信息、评分、历次上榜记录） | 否（构建输入） |
| `source/rank-provenance.json` | 原始转录与月榜图片出处索引 | 否 |
| `source/covers/` | 原尺寸高清书封（豆瓣大图等） | 否（构建输入） |
| `source/同期榜单交叉核对.md` | 推定书目与同期榜单旁证记录 | 否（构建输入） |
| `html/scripts/prepare_data.py` | 数据脱敏清洗、统计重算与双规格 WebP 压图脚本 | 是 |
| `html/src/data/*.json` | 生成的前端结构化数据（`books.json` / `months.json` / `stats.json`） | 是 |
| `html/public/covers/{thumb,full}/*.webp` | 生成的列表缩略图与详情高清图 | 是 |

---

## 2. 增量采集与真源更新（每次只处理新增月份）

### Step 1：微博抓取最新月榜原图 → 存入 `万圣书园/`
1. 访问[北京万圣书园官方微博](https://weibo.com/u/2098440133)，检索「月排行」或目标年份。
2. 以**帖文内容与图片内标题**确认榜单月份（不要仅凭发帖时间推断，月末榜单常于次月初发布）。
3. 点击图片「查看大图 → 原图」保存原始字节，不得使用信息流缩略图或网页截图。
4. 落盘路径与命名：`万圣书园/YYYY-MM 万圣书园书单.jpg`（例如 `万圣书园/2026-12 万圣书园书单.jpg`）。
5. 记录原帖 URL、原图 URL、解码像素宽高与 SHA-256，追加至 `万圣书园月榜补图来源.json`。

### Step 2：OCR 转录与核榜 → 更新 Word 与 `source/rank-provenance.json`
1. 对新落盘的原图做 OCR，逐条核对第 **1–20 名**是否齐全，修正截断、形近字、标点与主副标题边界。
2. 坚持两层口径分离：**上榜原录**（`month`、`rank`、`transcribed_title`）与**规范书目**（`title`、出版版本）分开保存，不用豆瓣信息覆盖原榜原录。
3. 将本期 20 条记录追加到 Word 总档，并同步更新 `source/rank-provenance.json`。

### Step 3：豆瓣版本核对与封面保存 → 增量更新 `source/`
针对本期 20 本书分别处理：

- **老书再次上榜（同作品合并，同名异书不合并）**
  - 在 `source/catalog.json` 中定位对应条目，向其 `occurrences` 数组追加一条：
    ```json
    { "month": "2026-12", "rank": 5, "transcribed_title": "原榜书名" }
    ```
  - 若顺便刷新豆瓣评分，须在**同一次页面读取**中同步更新 `douban_rating`、`douban_rating_count`、`rating_stars`、`rating_status` 与 `rating_checked_at`（北京时间 ISO 格式，如 `2027-01-05T10:30:00+08:00`）。

- **新书首次上榜**
  1. **确认同版豆瓣条目**：优先用规范书名 + 作者（或 ISBN）在豆瓣读书检索，进入详情页核对作者、译者、出版社、出版年月（一般不晚于最早上榜月）、丛书与 ISBN-13 校验位，固定 `source_url`。
  2. **下载原尺寸封面**：从已核对详情页保存原尺寸大图至 `source/covers/`（如 `source/covers/large-sXXXXXXXX.webp`），校验可解码、宽高与 SHA-256，不拿搜索列表缩略图充数。
  3. **追加书目对象至 `source/catalog.json`**：分配顺延 3 位编号 `id`（如 `"211"`），填写 `list_title`、`title`、`authors`、`translators`、`publisher`、`date`、`isbn`、`pages`、`binding`、`series`、`synopsis`、`cover`（相对 `source/`，如 `"covers/large-sXXXXXXXX.webp"`）、`source_url`、评分字段及 `occurrences`。
  4. **缺项与异常显式标识**：评分状态严格区分 `rated` / `insufficient` / `undisplayed` / `pending`，无评分用 `null` 而不是 `0`；若遇豆瓣限流或验证码，停止当批抓取，保留已完成进度，不绕过限制。
  5. **旁证记录（如有）**：存在版本推定或同期热榜交叉复核的书目，补充到 `source/同期榜单交叉核对.md`。

---

## 3. 在 `html/` 中一键构建与发布上线

真源 `source/` 更新完成后，按以下 3 步同步至前端并上线：

### Step 1：运行数据清洗与封面压图管线
在 `html/` 目录执行：

```bash
python scripts/prepare_data.py
```

脚本会自动完成：
- 脱敏过滤（校验并拦截 `万圣书园书单.jpg`、`photo_path`、`.epub`、本机路径泄露）；
- 重算每期名次变化（`NEW` / `回榜` / `▲` / `▼` / `蝉联`）、最长连榜期数、出版社 Top 10、评分区间与动态出版年份分布；
- 校验书目编号唯一性、每期严格 20 条且名次 `1..20` 完整无缺漏；
- 生成 `src/data/books.json`、`src/data/months.json`、`src/data/stats.json`；
- 将封面转为双规格 WebP 输出至 `public/covers/thumb/`（360px）与 `public/covers/full/`（800px）。

### Step 2：生产构建与本地预览验收
```bash
npm run build
npm run preview
```

打开 `http://127.0.0.1:4173/` 核对：
- 首页时间跨度、总期数、总书目数、最新期速览及页脚「数据更新于 YYYY 年 M 月 D 日」均已自动变为最新值；
- 月榜页默认停留在最新月份，本期 20 本封面与升降徽章显示正确；
- 殿堂与洞察页的期数、书目数、SVG 走势图与出版年份分布无异常；
- 全书目页搜索新书书名 / ISBN 能正常命中；
- 浏览器控制台 0 报错、网络无 404。

### Step 3：提交并推送，触发自动部署
```bash
git status
git add src/data/ public/covers/
git commit -m "data: update monthly ranking to YYYY-MM"
git push origin main
```

推送至 `main` 后，`.github/workflows/deploy.yml` 会自动执行 `npm ci && npm run build` 并部署至 GitHub Pages（如已接入 Cloudflare Pages 也会同步自动部署）。

---

## 4. 动态读取保障清单

为避免新增月份或书目后遗漏手动改数字，以下内容均已实现**全自动动态读取**：

- **清洗脚本（`scripts/prepare_data.py`）**：取消固定 `210 / 36 / 720` 断言，改为校验「书目非空、ID 唯一、每期严格 20 条且名次为 `1..20`、总条目数等于 `期数 × 20`」；出版年份分桶自动适配最新出版年份（含 2027 及以后）。
- **首页（`src/pages/HomePage.tsx`）**：时间跨度、总期数、总书目数、最新期条目数均读取 `stats` 与 `latestIssue`。
- **顶栏与页脚（`src/components/Layout.tsx`）**：检索按钮书目数读取 `stats.totalBooks`；页脚「数据更新于」自动取 `books.json` 中最新的 `ratingCheckedAt` 日期。
- **殿堂与洞察（`src/pages/HallOfFamePage.tsx`）**：期数、书目数、近三年新书占比与经典书数量均由 `stats` 动态计算。
- **全书目与详情页（`CatalogPage.tsx` / `BookDetailPage.tsx`）**：同期复核计数、收录总数提示与 `RankTrendSvg` 横轴刻度均动态计算。
