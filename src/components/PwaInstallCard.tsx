import { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Download, Share, Smartphone } from 'lucide-react';
import { usePwaInstall } from '../pwa/usePwaInstall';

export function PwaInstallCard() {
  const { standalone, canPrompt, installing, installedJustNow, platform, promptInstall } = usePwaInstall();
  const [showGuide, setShowGuide] = useState(false);

  const guideSteps =
    platform === 'ios'
      ? [
          '请使用系统自带 Safari 浏览器打开本页面。',
          '点击屏幕底部工具栏中间的「分享」图标（方框向上箭头）。',
          '向下滑动菜单，点击「添加到主屏幕」，再点右上角「添加」即可。',
        ]
      : platform === 'android'
        ? [
            '点击浏览器右上角或右下角菜单按钮（⋮ 或 ≡）。',
            '选择「安装应用」或「添加到主屏幕 / 添加到桌面」。',
            '确认后即可在手机桌面看到「万圣月榜」图标，点开即全屏运行。',
          ]
        : [
            '在 Chrome / Edge 浏览器地址栏最右侧点击「安装」图标。',
            '或打开浏览器右上角菜单「⋮」→「保存和分享」→「安装万圣书园月榜档案」。',
            '安装后可在桌面或应用启动器中像独立应用一样快速打开。',
          ];

  return (
    <section className="surface-card rounded-2xl p-6 sm:p-8 space-y-4">
      <div className="flex items-start gap-4">
        <img
          src="./icons/icon-192.png?v=2"
          alt="万圣月榜桌面图标"
          width={56}
          height={56}
          className="h-14 w-14 shrink-0 rounded-2xl border shadow-xs"
          style={{ borderColor: 'var(--border-hairline)' }}
        />
        <div className="min-w-0 flex-1 space-y-1.5">
          <h2 className="font-serif-display text-lg font-bold leading-snug">桌面应用（PWA）</h2>
          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            将「万圣书园月榜档案」添加到手机或电脑桌面，像原生 App 一样全屏快速打开
          </p>
        </div>
      </div>

      {standalone || installedJustNow ? (
        <div
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium"
          style={{ backgroundColor: 'var(--brand-green-soft)', color: 'var(--brand-green)' }}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{standalone ? '已以桌面应用模式运行' : '已添加到桌面，可直接从主屏幕打开'}</span>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {canPrompt && (
              <button
                type="button"
                onClick={() => void promptInstall()}
                disabled={installing}
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 min-h-[42px] text-sm font-medium cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60"
                style={{ backgroundColor: 'var(--brand-green)', color: 'var(--brand-green-fg)' }}
              >
                <Download className="h-4 w-4" />
                <span>{installing ? '正在唤起安装...' : '一键添加到桌面'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 min-h-[40px] text-xs font-medium border cursor-pointer"
              style={{
                backgroundColor: canPrompt ? 'var(--bg-canvas)' : 'var(--brand-green)',
                borderColor: canPrompt ? 'var(--border-hairline)' : 'var(--brand-green)',
                color: canPrompt ? 'var(--text-primary)' : 'var(--brand-green-fg)',
              }}
            >
              {platform === 'ios' ? <Share className="h-3.5 w-3.5" /> : <Smartphone className="h-3.5 w-3.5" />}
              <span>{showGuide ? '收起添加指引' : canPrompt ? '手动添加步骤' : '添加到桌面指引'}</span>
              {showGuide ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>

          {showGuide && (
            <ol
              className="rounded-xl p-4 border space-y-2 text-xs leading-relaxed list-decimal list-inside"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              {guideSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}
