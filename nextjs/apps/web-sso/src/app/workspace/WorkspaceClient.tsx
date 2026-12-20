'use client';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { formatLocalDate } from '@/lib/local-date';

import { useState } from 'react';
import { AppTable } from '@his-next/ui-web';
import { btnCls, btnGhostCls, inputCls, labelCls, ssoAdmin } from '@/lib/sso-admin-client';
import { normalizeShortcutMenu, type ShortcutMenu } from '@/lib/sso-admin-shared';
import { totalColumnsForDuty, totalRowKey } from '@/lib/workspace-totals';

interface DutyOption { id: string; text: string }
type TotalRow = Record<string, unknown>;

/**
 * Bàn làm việc (Home/WorkSpace .NET) — dot-142: menu phím tắt thật
 * (GetShortcutMenuList/SaveShortcutMenu), vị trí đăng nhập (GetUserDutyList),
 * thống kê theo vai trò (GetDutyTotalList) qua BaseAPI api/ssoadmin.
 */
export function WorkspaceClient({
  initialShortcuts,
  duties,
}: {
  initialShortcuts: ShortcutMenu[];
  duties: DutyOption[];
}) {
  const [shortcuts, setShortcuts] = useState(initialShortcuts);
  const [keyword, setKeyword] = useState('');
  const [menuName, setMenuName] = useState('');
  const [returnUrl, setReturnUrl] = useState('');
  const [appId, setAppId] = useState('');
  const [dutycode, setDutycode] = useState(duties[0]?.id ?? 'Doctor');
  const [tjrq, setTjrq] = useState(() => formatLocalDate()); // dot-1242: ngày ICT, không phải UTC
  const [totals, setTotals] = useState<TotalRow[] | null>(null);
  // dot-1333: cột theo vai trò tại thời điểm tải; đổi select sau đó không đổi cột dữ liệu cũ.
  const [loadedDuty, setLoadedDuty] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<void>) {
    setBusy(true); setError(null); setMsg(null);
    try { await fn(); } catch (e) { setError(friendlyErrorMessage(e, 'Lỗi')); }
    finally { setBusy(false); }
  }

  const search = () => run(async () => {
    const raw = await ssoAdmin<unknown[]>('GetShortcutMenuList', { keyword });
    setShortcuts((raw ?? []).map(normalizeShortcutMenu));
  });

  const save = () => {
    // dot-321: trống chặn tiếng Việt, không gọi API.
    if (!menuName.trim()) { setError('Vui lòng nhập Tên menu ghim'); return; }
    if (!returnUrl.trim()) { setError('Vui lòng nhập Đường dẫn'); return; }
    void run(async () => {
    await ssoAdmin('SaveShortcutMenu', {
      MenuName: menuName, returnUrl, AppId: appId || null, host: '', access_token: '',
    });
    setMsg('Đã lưu menu phím tắt');
    const raw = await ssoAdmin<unknown[]>('GetShortcutMenuList', {});
    setShortcuts((raw ?? []).map(normalizeShortcutMenu));
    });
  };

  const loadTotals = () => run(async () => {
    const duty = dutycode;
    const raw = await ssoAdmin<TotalRow[]>('GetDutyTotalList', { dutycode: duty, tjrq });
    setTotals(raw ?? []);
    setLoadedDuty(duty);
  });

  const totalCols = totalColumnsForDuty(loadedDuty);

  return (
    <div className="mt-4 space-y-8">
      {msg ? <p className="rounded-md border border-teal-300 bg-teal-50 px-3 py-2 text-sm text-teal-900" data-testid="workspace-msg">{msg}</p> : null}
      {error ? <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900" data-testid="workspace-error">{error}</p> : null}

      <section aria-label="Menu phím tắt">
        <h2 className="text-lg font-semibold text-slate-900">Menu phím tắt ({shortcuts.length})</h2>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label className={`${labelCls} grow`}>Tìm theo tên menu
            <input data-testid="shortcut-search" className={inputCls} value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Ví dụ: Đăng ký" />
          </label>
          <button type="button" className={btnGhostCls} disabled={busy} onClick={search}>Tìm</button>
        </div>
        <div className="mt-3" data-testid="shortcut-table">
          <AppTable caption="Menu phím tắt" columns={[
            { key: 'name', header: 'Tên menu', render: (r: ShortcutMenu) => r.menuName },
            { key: 'url', header: 'Đường dẫn', render: (r: ShortcutMenu) => r.menuUrl ?? '—' },
            { key: 'app', header: 'Ứng dụng', render: (r: ShortcutMenu) => r.appId ?? '—' },
          ]} rows={shortcuts} getRowKey={(r: ShortcutMenu) => r.id || r.menuName} />
        </div>
        <form noValidate className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <label className={labelCls}>Tên menu ghim
            <input data-testid="shortcut-name" className={inputCls} required value={menuName} onChange={(e) => setMenuName(e.target.value)} placeholder="Tên hiển thị" />
          </label>
          <label className={labelCls}>Đường dẫn
            <input data-testid="shortcut-url" className={inputCls} required value={returnUrl} onChange={(e) => setReturnUrl(e.target.value)} placeholder="/Home/Index" />
          </label>
          <label className={labelCls}>Mã ứng dụng (nếu thuộc app khác)
            <input data-testid="shortcut-appid" className={inputCls} value={appId} onChange={(e) => setAppId(e.target.value)} placeholder="His.SSO" />
          </label>
          <div><button type="submit" className={btnCls} disabled={busy} data-testid="shortcut-save">Ghim menu phím tắt</button></div>
        </form>
      </section>

      <section aria-label="Thống kê theo vai trò">
        <h2 className="text-lg font-semibold text-slate-900">Thống kê theo vai trò đăng nhập</h2>
        <p className="mt-1 text-sm text-slate-600" data-testid="duty-list">
          Vị trí của bạn: {duties.length > 0 ? duties.map((d) => d.text).join(', ') : 'không có vị trí thu ngân/bác sĩ/điều dưỡng'}
        </p>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label className={labelCls}>Vai trò / vị trí
            <select data-testid="duty-code" className={inputCls} value={dutycode} onChange={(e) => setDutycode(e.target.value)}>
              <option value="tollman">Thu ngân</option>
              <option value="Doctor">Bác sĩ</option>
              <option value="Nurse">Điều dưỡng</option>
            </select>
          </label>
          <label className={labelCls}>Ngày thống kê
            <input data-testid="duty-date" type="date" className={inputCls} value={tjrq} onChange={(e) => setTjrq(e.target.value)} />
          </label>
          <button type="button" className={btnCls} disabled={busy} onClick={loadTotals} data-testid="duty-load">Xem thống kê</button>
        </div>
        {totals !== null ? (
          <div className="mt-3" data-testid="duty-totals">
            <p className="mb-2 text-sm text-slate-600">{totals.length} dòng thống kê (kèm dòng Tổng cộng như bản gốc khi có dữ liệu)</p>
            {totals.length > 0 ? (
              <AppTable caption="Thống kê theo vai trò"
                columns={totalCols.map((col) => { const c = col.key; return { key: c, header: col.header, render: (r: TotalRow) => formatCellValue(r[c], c) }; })}
                rows={totals} getRowKey={(r: TotalRow, i: number) => totalRowKey(r, i)} />
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  );
}
