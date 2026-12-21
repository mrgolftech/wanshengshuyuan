import { useState } from 'react';
import { apiRequest, type AdminUserRow } from '../../auth/api';

interface Props {
  users: AdminUserRow[];
  currentUserId: number;
  onRefresh: () => Promise<void>;
}

export function AdminUsersPanel({ users, currentUserId, onRefresh }: Props) {
  const [msg, setMsg] = useState('');

  const updateUser = async (id: number, body: Record<string, string>) => {
    setMsg('');
    try {
      await apiRequest(`/api/admin/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      await onRefresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : '更新失败');
    }
  };

  const resetPassword = async (row: AdminUserRow) => {
    const pw = window.prompt(`为用户「${row.username}」设置新密码（至少 8 位）：`);
    if (!pw) return;
    if (pw.length < 8) {
      setMsg('密码长度不能少于 8 位');
      return;
    }
    await updateUser(row.id, { newPassword: pw });
    setMsg(`已重置「${row.username}」的密码并强制下线。`);
  };

  return (
    <div className="space-y-3">
      {msg && <p className="text-xs font-medium" style={{ color: 'var(--brand-green)' }}>{msg}</p>}
      <div className="surface-card rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b whitespace-nowrap" style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}>
              <th className="py-3 px-4 font-medium">用户</th>
              <th className="py-3 px-3 font-medium">角色</th>
              <th className="py-3 px-3 font-medium">邀请码</th>
              <th className="py-3 px-3 font-medium">获取次数</th>
              <th className="py-3 px-3 font-medium">最近登录</th>
              <th className="py-3 px-3 font-medium">状态</th>
              <th className="py-3 px-4 font-medium text-right">管理</th>
            </tr>
          </thead>
          <tbody>
            {users.map((row) => {
              const isSelf = row.id === currentUserId;
              return (
                <tr key={row.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--border-hairline)' }}>
                  <td className="py-3 px-4">
                    <div className="font-semibold">{row.username}</div>
                    {row.email && <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{row.email}</div>}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">{row.role === 'admin' ? '管理员' : '读者'}</td>
                  <td className="py-3 px-3 font-mono text-xs whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                    {row.invite_code_used || '初始'}
                  </td>
                  <td className="py-3 px-3 tabular-nums">{row.download_count}</td>
                  <td className="py-3 px-3 tabular-nums whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                    {row.last_login_at ? row.last_login_at.slice(0, 16) : '—'}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span
                      className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                      style={{
                        backgroundColor: row.status === 'active' ? 'var(--brand-green-soft)' : 'var(--accent-vermilion-soft)',
                        color: row.status === 'active' ? 'var(--brand-green)' : 'var(--accent-vermilion)',
                      }}
                    >
                      {row.status === 'active' ? '正常' : '已停用'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-2.5">
                    {!isSelf && (
                      <>
                        <button
                          type="button"
                          onClick={() => updateUser(row.id, { status: row.status === 'active' ? 'disabled' : 'active' })}
                          className="text-xs font-medium hover:underline cursor-pointer"
                          style={{ color: row.status === 'active' ? 'var(--accent-vermilion)' : 'var(--brand-green)' }}
                        >
                          {row.status === 'active' ? '停用' : '启用'}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateUser(row.id, { role: row.role === 'admin' ? 'member' : 'admin' })}
                          className="text-xs hover:underline cursor-pointer"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {row.role === 'admin' ? '设为读者' : '设为管理'}
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => resetPassword(row)}
                      className="text-xs hover:underline cursor-pointer"
                      style={{ color: 'var(--accent-gold)' }}
                    >
                      重设密码
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
