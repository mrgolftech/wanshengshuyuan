import { ArrowRight, BookMarked, BookOpen, CalendarDays, Clock, Compass, History, MapPin, ShieldCheck, Sparkles, Trophy } from 'lucide-react';
import { AllSagesLogo } from '../components/AllSagesLogo';
import { doubanSyncedDate, formatDateCn, formatMonthCn, stats } from '../data';

const TIMELINE = [
  {
    period: '1993.10',
    place: '海淀三义庙（中国人民大学附近）',
    title: '创立起步',
    detail: '1993 年 10 月 31 日（万圣节前夜），北大校友刘苏里与甘琦共同创办万圣书园，成为北京最早专营人文社科学术图书的私营独立书店之一。',
  },
  {
    period: '1994 – 1995',
    place: '北京大学东门外成府街巷内',
    title: '初迁成府',
    detail: '因西北三环改造首次迁址，正式扎根海淀高校圈，开始汇聚北大、清华及周边高校师生与人文读者。',
  },
  {
    period: '2000 – 2002',
    place: '北大西门 → 成府路 123 号（蓝旗营）',
    title: '黄金十年与醒客咖啡',
    detail: '迁至蓝旗营成府路 123 号并同期开设「醒客咖啡（Censiker）」，开启十余年思想沙龙与学者交流的公共客厅时代。',
  },
  {
    period: '2012.12',
    place: '成府路 59 号（蓝旗营）',
    title: '东迁两百米',
    detail: '因原址租约到期向东微调至成府路 59 号，延续大面积人文社科选书规模，并在蓝旗营一隅陪伴读者走过又一个十年。',
  },
  {
    period: '2023.12 – 至今',
    place: '成府路 28 号五道口购物中心 3–4 层',
    title: '三十周年重张',
    detail: '2023 年 10 月 31 日三十周年当天告别成府路 59 号老店，年底东迁约 1 公里入驻五道口购物中心 3–4 层，保留木质书架与学术选书传统。',
  },
];

export function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-12 sm:space-y-16">
      {/* Bookstore Identity Hero */}
      <section className="surface-card rounded-2xl p-6 sm:p-10 lg:p-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-5">
            <div
              className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium tracking-wider"
              style={{ backgroundColor: 'var(--brand-green-soft)', color: 'var(--brand-green)' }}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>All Sages Books · 始于 1993 年 10 月 31 日</span>
            </div>

            <div className="space-y-1.5">
              <h1 className="font-serif-display text-2xl sm:text-4xl font-bold tracking-tight">
                关于万圣书园与本档案
              </h1>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                「通过阅读获得解放」 · All Sages Monthly Archive
              </p>
            </div>

            <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              万圣书园（All Sages Books）于 1993 年创办于北京，是国内最具代表性的独立人文社科书店之一。书店得名于开业日——10 月 31 日万圣节前夜（亦为创始人刘苏里生日），后来在诗人西川等文化界人士的阐释下，被赋予了「一万个圣人（All Sages）」的人文意涵：既指书架上跨越时空著书立说的先贤，也指在书海中求索的每一位读者。
            </p>
            <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              三十年来，万圣书园坚持以严肃学术、历史哲学、社会政治、思想译著与文学经典为核心选品，其每月手写上墙并公开发布的畅销书排行榜，早已超越单纯的销量记录，成为许多读者观察华语人文阅读风向的重要线索。
            </p>
          </div>

          <div
            className="lg:col-span-4 rounded-2xl p-5 sm:p-6 border space-y-4"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex items-center gap-3.5">
              <span
                className="inline-flex h-14 w-14 shrink-0 rounded-xl overflow-hidden border shadow-xs"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <AllSagesLogo className="h-full w-full" variant="official" />
              </span>
              <div>
                <div className="font-serif-display text-base font-bold">官方标志与寓意</div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  经典蓝白「小鬼」图腾
                </div>
              </div>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              万圣书园标志性的深蓝图腾融合了中国贵州傩面具与美洲印第安图腾元素，寓意在东西方文化与古老现代思想之间架起沟通的通道，体现兼收并蓄的独立精神。
            </p>
            <div className="pt-2 border-t space-y-2 text-xs" style={{ borderColor: 'var(--border-hairline)' }}>
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--brand-green)' }} />
                <div>
                  <div className="font-medium" style={{ color: 'var(--text-primary)' }}>书店现址</div>
                  <div style={{ color: 'var(--text-secondary)' }}>
                    北京市海淀区成府路 28 号五道口购物中心（原优盛大厦）3 层及 4 层（主入口在 3 层）
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--brand-green)' }} />
                <div>
                  <div className="font-medium" style={{ color: 'var(--text-primary)' }}>参考营业时间</div>
                  <div style={{ color: 'var(--text-secondary)' }}>每日 10:00 – 22:00（具体以商场与书店公告为准）</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* History Timeline */}
      <section className="space-y-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium tracking-widest uppercase" style={{ color: 'var(--brand-green)' }}>
            <History className="h-3.5 w-3.5" />
            <span>History &amp; Locations · 1993 – Present</span>
          </div>
          <h2 className="font-serif-display text-2xl sm:text-3xl font-bold">
            三十余年迁址与历史沿革
          </h2>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            数度搬迁，始终未离海淀成府路一线；空间几经更迭，不变的是对人文学术与独立思考的坚守。
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {TIMELINE.map((item, idx) => (
            <article
              key={item.period}
              className={
                'surface-card rounded-2xl p-5 flex flex-col gap-2.5' +
                (idx === TIMELINE.length - 1 ? ' md:col-span-2 lg:col-span-1' : '')
              }
            >
              <div
                className="inline-flex self-start rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums"
                style={{ backgroundColor: 'var(--brand-green-soft)', color: 'var(--brand-green)' }}
              >
                {item.period}
              </div>
              <h3 className="font-serif-display text-base font-bold">{item.title}</h3>
              <div className="inline-flex items-start gap-1 text-xs" style={{ color: 'var(--accent-gold)' }}>
                <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{item.place}</span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {item.detail}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Why Monthly List & Purpose of This Site */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <article className="surface-card rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-medium tracking-widest uppercase" style={{ color: 'var(--accent-gold)' }}>
            <Sparkles className="h-3.5 w-3.5" />
            <span>Why Follow This List</span>
          </div>
          <h2 className="font-serif-display text-xl sm:text-2xl font-bold">
            为什么值得关注万圣月榜？
          </h2>
          <ul className="space-y-3 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            <li className="flex items-start gap-2.5">
              <BookMarked className="h-4 w-4 shrink-0 mt-1" style={{ color: 'var(--brand-green)' }} />
              <span>
                <strong style={{ color: 'var(--text-primary)' }}>真实读者投票，而非流量算法：</strong>
                榜单基于线下书店当月真实销售自然沉淀，少受热搜与营销刷榜干扰。
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <BookMarked className="h-4 w-4 shrink-0 mt-1" style={{ color: 'var(--brand-green)' }} />
              <span>
                <strong style={{ color: 'var(--text-primary)' }}>聚焦人文社科与硬核非虚构：</strong>
                覆盖历史、哲学、政治经济、社会学、思想史与前沿学术译著，选品辨识度高。
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <BookMarked className="h-4 w-4 shrink-0 mt-1" style={{ color: 'var(--brand-green)' }} />
              <span>
                <strong style={{ color: 'var(--text-primary)' }}>跨月沉淀长青经典：</strong>
                不少好书并非昙花一现，而是连续数月乃至十余期稳居榜单，经得起时间检验。
              </span>
            </li>
          </ul>
        </article>

        <article className="surface-card rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-medium tracking-widest uppercase" style={{ color: 'var(--brand-green)' }}>
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Purpose &amp; Disclaimer</span>
          </div>
          <h2 className="font-serif-display text-xl sm:text-2xl font-bold">
            这个网站的目的与说明
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            万圣书园每月在店堂手写并在线发布畅销榜，但单张图片形式的榜单分散在时间流里，难以回溯对比、搜索书名或查看口碑。本站的核心目的，就是把这些散落的月度书单整理成一份<strong style={{ color: 'var(--text-primary)' }}>可浏览、可检索、可对比的长期书目档案</strong>：
          </p>
          <ul className="space-y-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            <li>
              · 完整归档 {formatMonthCn(stats.monthRange[0])} 至 {formatMonthCn(stats.monthRange[1])} 共{' '}
              <span className="font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>{stats.totalMonths} 期</span>月榜、
              <span className="font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>{stats.totalBooks} 种</span>去重图书与{' '}
              <span className="font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>{stats.totalEntries} 条</span>上榜记录。
            </li>
            <li>· 补充豆瓣评分、出版社、内容简介与上榜排位轨迹，辅助日常选书与主题阅读。</li>
          </ul>
          <div
            className="rounded-xl p-3.5 border text-xs leading-relaxed"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
          >
            <strong style={{ color: 'var(--text-primary)' }}>非官方声明：</strong>
            本站为阅读爱好者自发整理的非官方静态书单站点，与万圣书园无隶属或商业合作关系。月榜书目来源为万圣书园公开发布的月度畅销榜，书目元信息整理自豆瓣公开条目（数据更新于 {formatDateCn(doubanSyncedDate)}）。如条件允许，欢迎前往实体书店或通过正规渠道购书支持。
          </div>
        </article>
      </section>

      {/* Quick Navigation */}
      <section className="surface-card rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-serif-display text-lg sm:text-xl font-bold">开始探索书单档案</h2>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            按月翻看历期榜单，或直接按评分、出版社与上榜次数筛选心仪好书。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={`#/months/${stats.latestMonth}`}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 min-h-[44px] text-sm font-medium transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--brand-green)', color: 'var(--brand-green-fg)' }}
          >
            <CalendarDays className="h-4 w-4" />
            <span>历期月榜</span>
            <ArrowRight className="h-4 w-4" />
          </a>
          <a
            href="#/hall-of-fame"
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 min-h-[44px] text-sm font-medium border"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            <Trophy className="h-4 w-4" />
            <span>殿堂与洞察</span>
          </a>
          <a
            href="#/catalog"
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 min-h-[44px] text-sm font-medium border"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
          >
            <Compass className="h-4 w-4" />
            <span>全书目检索</span>
          </a>
        </div>
      </section>
    </div>
  );
}
