import { useState, type FormEvent } from 'react';
import { KeyRound, LogIn, LogOut, Shield, Ticket, UserPlus } from 'lucide-react';
import { apiRequest, useAuth } from '../auth/AuthContext';
import { PwaInstallCard } from '../components/PwaInstallCard';
import { navigate } from '../router';

export function AuthPage() {
  const { user, loading, login, register, logout } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ account: '', email: '', password: '', inviteCode: '', currentPassword: '', newPassword: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setSubmitting(true);
    try {
      if (mode === 'login') await login(form.account, form.password);
      else await register({ username: form.account, email: form.email.trim() || undefined, password: form.password, inviteCode: form.inviteCode });
      navigate('#/');
    } catch (err) { setError(err instanceof Error ? err.message : '操作失败'); }
    finally { setSubmitting(false); }
  };

  const onChangePw = async (e: FormEvent) => {
    e.preventDefault(); setPwMsg(''); setError(''); setSubmitting(true);
    try {
      await apiRequest('/api/auth/password', { method: 'POST', body: JSON.stringify({ currentPassword: form.currentPassword, newPassword: form.newPassword }) });
      setForm((f) => ({ ...f, currentPassword: '', newPassword: '' }));
      setPwMsg('密码已更新，下次登录请使用新密码。');
    } catch (err) { setError(err instanceof Error ? err.message : '修改密码失败'); }
    finally { setSubmitting(false); }
  };

  if (loading) return <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-muted">正在检查登录状态...</div>;

  if (user) {
    return (
      <div className="mx-auto max-w-xl px-4 sm:px-6 pt-8 sm:pt-12 space-y-6">
        <section className="surface-card rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs uppercase tracking-widest text-brand">Account</div>
              <h1 className="font-serif-display text-2xl font-bold">{user.username}</h1>
              <p className="text-xs text-muted">角色：{user.role === 'admin' ? '管理员' : '受邀读者'}{user.email ? ` · ${user.email}` : ''}</p>
            </div>
            <button type="button" onClick={async () => { await logout(); navigate('#/'); }} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 min-h-[40px] text-xs font-medium border border-hairline text-muted cursor-pointer">
              <LogOut className="h-3.5 w-3.5" /><span>退出登录</span>
            </button>
          </div>
          {user.role === 'admin' && (
            <a href="#/admin" className="btn-brand inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 min-h-[44px] text-sm font-medium transition-opacity hover:opacity-90">
              <Shield className="h-4 w-4 shrink-0" /><span>进入后台管理</span><span className="hidden sm:inline opacity-85 text-xs">（邀请码 / 用户 / 夸克资源）</span>
            </a>
          )}
        </section>

        <section className="surface-card rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="font-serif-display text-lg font-bold inline-flex items-center gap-2"><KeyRound className="h-4 w-4 text-brand" /><span>修改密码</span></h2>
          <form onSubmit={onChangePw} className="space-y-3">
            <input type="password" required placeholder="当前密码" value={form.currentPassword} onChange={(e) => set('currentPassword', e.target.value)} className="field w-full h-11 px-3.5 text-sm" />
            <input type="password" required minLength={8} placeholder="新密码（至少 8 位）" value={form.newPassword} onChange={(e) => set('newPassword', e.target.value)} className="field w-full h-11 px-3.5 text-sm" />
            <button type="submit" disabled={submitting} className="btn-brand rounded-full px-5 py-2.5 min-h-[42px] text-sm font-medium cursor-pointer disabled:opacity-60">更新密码</button>
          </form>
          {pwMsg && <p className="text-xs font-medium text-brand">{pwMsg}</p>}
          {error && <p className="text-xs font-medium text-vermilion">{error}</p>}
        </section>
        <PwaInstallCard />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 sm:px-6 pt-8 sm:pt-14">
      <section className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-serif-display text-2xl font-bold">{mode === 'login' ? '读者登录' : '受邀注册'}</h1>
          <p className="text-xs leading-relaxed text-muted">
            {mode === 'login' ? '登录后可在任意书目详情页查看已收录的电子书下载链接。' : '新用户注册默认需要填写管理员发放的邀请码。'}
          </p>
        </div>

        <div className="grid grid-cols-2 rounded-xl p-1 border border-hairline bg-canvas">
          {([['login', '登录', LogIn], ['register', '邀请码注册', UserPlus]] as const).map(([m, label, Icon]) => (
            <button key={m} type="button" onClick={() => { setMode(m); setError(''); }} className={`inline-flex items-center justify-center gap-1.5 h-10 rounded-lg text-sm font-medium cursor-pointer ${mode === m ? 'btn-brand' : 'text-muted'}`}>
              <Icon className="h-4 w-4" /><span>{label}</span>
            </button>
          ))}
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div className="space-y-1">
              <label className="text-xs font-medium inline-flex items-center gap-1"><Ticket className="h-3.5 w-3.5 text-gold" /><span>邀请码（必填）</span></label>
              <input type="text" required placeholder="例如 WS-XXXX-XXXX" value={form.inviteCode} onChange={(e) => set('inviteCode', e.target.value)} className="field w-full h-11 px-3.5 text-sm uppercase tracking-wider" />
            </div>
          )}
          <div className="space-y-1">
            <label className="text-xs font-medium">{mode === 'login' ? '用户名或邮箱' : '用户名'}</label>
            <input type="text" required placeholder={mode === 'login' ? '输入用户名或邮箱' : '2–24 位中英文、数字或下划线'} value={form.account} onChange={(e) => set('account', e.target.value)} className="field w-full h-11 px-3.5 text-sm" />
          </div>
          {mode === 'register' && (
            <div className="space-y-1">
              <label className="text-xs font-medium">邮箱（选填）</label>
              <input type="email" placeholder="用于登录与找回识别" value={form.email} onChange={(e) => set('email', e.target.value)} className="field w-full h-11 px-3.5 text-sm" />
            </div>
          )}
          <div className="space-y-1">
            <label className="text-xs font-medium">密码</label>
            <input type="password" required minLength={mode === 'register' ? 8 : 1} placeholder={mode === 'register' ? '至少 8 位密码' : '输入登录密码'} value={form.password} onChange={(e) => set('password', e.target.value)} className="field w-full h-11 px-3.5 text-sm" />
          </div>
          {error && <p className="text-xs font-medium text-vermilion">{error}</p>}
          <button type="submit" disabled={submitting} className="btn-brand w-full rounded-full py-2.5 min-h-[44px] text-sm font-medium cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60">
            {submitting ? '提交中...' : mode === 'login' ? '立即登录' : '验证邀请码并注册'}
          </button>
        </form>
      </section>
    </div>
  );
}
