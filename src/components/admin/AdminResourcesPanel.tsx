import { useMemo, useState, type FormEvent } from 'react';
import { CloudUpload, Link2, Trash2 } from 'lucide-react';
import { apiRequest, type AdminResourceRow } from '../../auth/api';
import { books } from '../../data';

interface Props {
  resources: AdminResourceRow[];
  onRefresh: () => Promise<void>;
}

export function AdminResourcesPanel({ resources, onRefresh }: Props) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [bookId, setBookId] = useState(books[0]?.id || '001');
  const [label, setLabel] = useState('');
  const [shareUrl, setShareUrl] = useState('');
  const [extractCode, setExtractCode] = useState('');
  const [format, setFormat] = useState('epub');
  const [fileSize, setFileSize] = useState('');
  const [note, setNote] = useState('');
  const [batchText, setBatchText] = useState('');
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const booksByIdMap = useMemo(() => new Map(books.map((b) => [b.id, b])), []);
  const booksByIsbnMap = useMemo(
    () => new Map(books.filter((b) => b.isbn).map((b) => [b.isbn.replace(/[^0-9Xx]/g, ''), b])),
    []
  );

  const handleSaveOne = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      const target = booksByIdMap.get(bookId);
      await apiRequest(`/api/admin/resources/${bookId}`, {
        method: 'PUT',
        body: JSON.stringify({
          id: editingId || undefined,
          label,
          isbn: target?.isbn || '',
          provider: 'quark',
          shareUrl,
          extractCode,
          format,
          fileSize,
          note,
          status: 'active',
        }),
      });
      setEditingId(null);
      setLabel('');
      setShareUrl('');
      setExtractCode('');
      setFileSize('');
      setNote('');
      setMsg(`已保存 #${bookId}《${target?.title || ''}》${label ? `（${label}）` : ''}的夸克网盘下载链接。`);
      await onRefresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleBatchImport = async () => {
    setSaving(true);
    setMsg('');
    try {
      const lines = batchText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith('#'));
      const items: Record<string, string>[] = [];
      const unmatched: string[] = [];

      for (const line of lines) {
        const cols = line.split(/[\t,]/).map((s) => s.trim());
        const key = cols[0] || '';
        const url = cols[1] || '';
        if (!key || !url) continue;
        const cleanIsbn = key.replace(/[^0-9Xx]/g, '');
        const book = booksByIsbnMap.get(cleanIsbn) || booksByIdMap.get(key.padStart(3, '0'));
        if (!book) {
          unmatched.push(key);
          continue;
        }
        items.push({
          bookId: book.id,
          isbn: book.isbn || cleanIsbn,
          provider: 'quark',
          shareUrl: url,
          extractCode: cols[2] || '',
          format: cols[3] || '',
          fileSize: cols[4] || '',
          label: cols[5] || '',
          note: cols[6] || '',
        });
      }

      if (!items.length) {
        setMsg('未解析到可匹配的书目，请检查 ISBN 或书目编号（001–210）与链接格式。');
        return;
      }
      const res = await apiRequest<{ imported: number; skipped: string[] }>('/api/admin/resources/batch', {
        method: 'POST',
        body: JSON.stringify({ items }),
      });
      setBatchText('');
      setMsg(
        `批量导入完成：成功 ${res.imported} 本` +
          (unmatched.length ? `，未匹配书目 ${unmatched.length} 条（${unmatched.slice(0, 5).join(', ')}）` : '')
      );
      await onRefresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : '批量导入失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: AdminResourceRow) => {
    if (!window.confirm(`确认删除 #${row.book_id}${row.label ? `（${row.label}）` : ''} 的夸克下载链接吗？`)) return;
    await apiRequest(`/api/admin/resources/${row.id}`, { method: 'DELETE' });
    await onRefresh();
  };

  const loadIntoForm = (row: AdminResourceRow) => {
    setEditingId(row.id);
    setBookId(row.book_id);
    setLabel(row.label || '');
    setShareUrl(row.share_url);
    setExtractCode(row.extract_code);
    setFormat(row.format || 'epub');
    setFileSize(row.file_size);
    setNote(row.note);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleSaveOne} className="surface-card rounded-2xl p-5 space-y-3.5">
          <div className="font-serif-display text-base font-bold inline-flex items-center gap-2">
            <Link2 className="h-4 w-4" style={{ color: 'var(--brand-green)' }} />
            <span>单本录入 / 更新夸克链接</span>
          </div>
          <select value={bookId} onChange={(e) => setBookId(e.target.value)} className="w-full h-10 px-3 rounded-xl border text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}>
            {books.map((b) => (
              <option key={b.id} value={b.id}>#{b.id} {b.title} ({b.isbn || '无ISBN'})</option>
            ))}
          </select>
          <input type="text" placeholder="卷册/版本标签（单文件留空，多卷填如：上册 / 第1卷）" value={label} onChange={(e) => setLabel(e.target.value)} className="w-full h-10 px-3 rounded-xl border text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }} />
          <input type="url" required placeholder="夸克网盘分享链接（https://pan.quark.cn/s/...）" value={shareUrl} onChange={(e) => setShareUrl(e.target.value)} className="w-full h-10 px-3 rounded-xl border text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input type="text" placeholder="提取码（选填）" value={extractCode} onChange={(e) => setExtractCode(e.target.value)} className="h-10 px-3 rounded-xl border text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }} />
            <input type="text" placeholder="格式如 epub/pdf" value={format} onChange={(e) => setFormat(e.target.value)} className="h-10 px-3 rounded-xl border text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }} />
            <input type="text" placeholder="大小如 12.4MB" value={fileSize} onChange={(e) => setFileSize(e.target.value)} className="h-10 px-3 rounded-xl border text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }} />
          </div>
          <input type="text" placeholder="备注（选填，如：高清文字版 / 附上下册）" value={note} onChange={(e) => setNote(e.target.value)} className="w-full h-10 px-3 rounded-xl border text-sm" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }} />
          <button type="submit" disabled={saving} className="rounded-full px-4 py-2 min-h-[40px] text-sm font-medium cursor-pointer" style={{ backgroundColor: 'var(--brand-green)', color: 'var(--brand-green-fg)' }}>
            {saving ? '保存中...' : '保存下载链接'}
          </button>
        </form>

        <div className="surface-card rounded-2xl p-5 space-y-3.5">
          <div className="font-serif-display text-base font-bold inline-flex items-center gap-2">
            <CloudUpload className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
            <span>批量导入（按 ISBN 或编号自动匹配）</span>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            每行一条，逗号或 Tab 分隔：<code className="font-mono">ISBN或编号, 夸克链接, 提取码, 格式, 大小, 备注</code>（后四项可省略）。
          </p>
          <textarea
            rows={5}
            placeholder={'9787108037909, https://pan.quark.cn/s/xxxxxx, abcd, epub, 4.2MB\n004, https://pan.quark.cn/s/yyyyyy, , pdf'}
            value={batchText}
            onChange={(e) => setBatchText(e.target.value)}
            className="w-full p-3 rounded-xl border text-xs font-mono"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}
          />
          <button type="button" onClick={handleBatchImport} disabled={saving || !batchText.trim()} className="rounded-full px-4 py-2 min-h-[40px] text-sm font-medium border cursor-pointer disabled:opacity-50" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}>
            执行批量导入
          </button>
        </div>
      </div>

      {msg && <p className="text-xs font-medium" style={{ color: 'var(--brand-green)' }}>{msg}</p>}

      <div className="surface-card rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b whitespace-nowrap" style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}>
              <th className="py-3 px-4 font-medium">书目</th>
              <th className="py-3 px-3 font-medium">夸克链接</th>
              <th className="py-3 px-3 font-medium">提取码 / 格式</th>
              <th className="py-3 px-3 font-medium">失效反馈</th>
              <th className="py-3 px-4 font-medium text-right">操作</th>
            </tr>
          </thead>
          <tbody>
            {resources.map((row) => {
              const b = booksByIdMap.get(row.book_id);
              return (
                <tr key={row.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--border-hairline)' }}>
                  <td className="py-3 px-4">
                    <div className="font-semibold">
                      #{row.book_id} {b?.title || '未知书目'}
                      {row.label && (
                        <span className="ml-1.5 rounded px-1.5 py-0.5 text-[11px] font-medium" style={{ backgroundColor: 'var(--brand-green-soft)', color: 'var(--brand-green)' }}>
                          {row.label}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono" style={{ color: 'var(--text-secondary)' }}>{row.isbn || b?.isbn || '—'}</div>
                  </td>
                  <td className="py-3 px-3 max-w-xs truncate">
                    <a href={row.share_url} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: 'var(--brand-green)' }}>{row.share_url}</a>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span className="font-mono">{row.extract_code || '无码'}</span>
                    {row.format && <span className="ml-2 uppercase text-[11px]" style={{ color: 'var(--text-secondary)' }}>{row.format}</span>}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    {row.reported_broken_count > 0 ? (
                      <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ backgroundColor: 'var(--accent-vermilion-soft)', color: 'var(--accent-vermilion)' }}>
                        被报失效 {row.reported_broken_count} 次
                      </span>
                    ) : (
                      <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>正常</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                    <button type="button" onClick={() => loadIntoForm(row)} className="text-xs font-medium hover:underline cursor-pointer" style={{ color: 'var(--brand-green)' }}>编辑</button>
                    <button type="button" onClick={() => handleDelete(row)} className="inline-flex items-center text-xs hover:underline cursor-pointer" style={{ color: 'var(--accent-vermilion)' }} aria-label="删除">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {resources.length === 0 && (
              <tr><td colSpan={5} className="py-8 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>尚未配置任何电子书下载链接。</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
