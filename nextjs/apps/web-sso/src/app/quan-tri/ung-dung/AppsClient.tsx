'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { btnCls, btnGhostCls, inputCls, labelCls, ssoAdmin } from '@/lib/sso-admin-client';
import { AppTable } from '@his-next/ui-web';
import { ztLabel } from '@/lib/menu-admin';
import { authTypeLabel, type RegApp } from '@/lib/reg-apps';

const PAGE_SIZE = 10;

/**
 * Bảng ứng dụng đã đăng ký — tìm kiếm theo tên/AppId + phân trang
 * client-side + xem chi tiết 1 app. Chỉ đọc: không có nút sửa/xóa
 * (thêm/sửa/xóa app và dòng friend đều là ghi — chờ quyết riêng).
 * Trạng thái: GetRegAppList chỉ trả ứng dụng zt=1 nên mọi dòng đều là
 * ztLabel('1') — endpoint không trả zt, không bịa thêm cột.
 */
export function AppsClient({ apps }: { apps: RegApp[] }) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // dot-142: cây tổ chức (Common/GetOrgTreeSelectJson) + thêm/xóa ứng dụng
  // (Manage AppManage/AddApplication|DelApplication).
  const [orgTree, setOrgTree] = useState<Array<{ id: string; text: string; children?: Array<{ id: string; text: string }> }>>([]);
  const [appForm, setAppForm] = useState({ appId: '', appName: '', domain: '', host: '', authType: 1 });
  const [appMsg, setAppMsg] = useState<string | null>(null);
  const [appError, setAppError] = useState<string | null>(null);
  const [appBusy, setAppBusy] = useState(false);

  useEffect(() => {
    ssoAdmin<typeof orgTree>('GetOrgTreeSelectJson', {})
      .then((raw) => setOrgTree(raw ?? []))
      .catch(() => setOrgTree([]));
  }, []);

  async function addApp() {
    // dot-321: trống chặn tiếng Việt, không gọi API.
    if (!appForm.appId.trim()) { setAppError('Vui lòng nhập Mã ứng dụng'); return; }
    if (!appForm.appName.trim()) { setAppError('Vui lòng nhập Tên ứng dụng'); return; }
    setAppBusy(true); setAppMsg(null); setAppError(null);
    try {
      await ssoAdmin('AddApplication', { ...appForm });
      setAppMsg(`Đã thêm ứng dụng ${appForm.appName} (${appForm.appId}) — tải lại trang để thấy trong danh sách`);
      setAppForm({ appId: '', appName: '', domain: '', host: '', authType: 1 });
    } catch (e) {
      setAppError(friendlyErrorMessage(e, 'Thêm ứng dụng thất bại'));
    } finally { setAppBusy(false); }
  }

  async function delApp(app: RegApp) {
    if (!window.confirm(`Xóa ứng dụng “${app.appName}” (${app.appId})?`)) return;
    setAppBusy(true); setAppMsg(null); setAppError(null);
    try {
      await ssoAdmin('DelApplication', {
        appId: app.appId, appName: app.appName, authId: app.authId ?? '', authType: app.authType ?? 1,
      });
      setAppMsg(`Đã xóa ứng dụng ${app.appName} (${app.appId}) — tải lại trang để cập nhật danh sách`);
      setSelectedId(null);
    } catch (e) {
      setAppError(friendlyErrorMessage(e, 'Xóa ứng dụng thất bại'));
    } finally { setAppBusy(false); }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter((a) => `${a.appName} ${a.appId}`.toLowerCase().includes(q));
  }, [apps, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const selected = selectedId ? apps.find((a) => a.appId === selectedId) ?? null : null;

  function onSearch(value: string) {
    setQuery(value);
    setPage(1);
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <label className="flex grow flex-col gap-1 text-sm font-medium text-slate-800">
          Tìm kiếm ứng dụng (tên / mã ứng dụng)
          <input
            data-testid="apps-search"
            value={query}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Ví dụ: cổng mới"
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
      </div>

      <p className="mb-2 text-sm text-slate-600" data-testid="apps-count">
        Tổng số: {filtered.length} / {apps.length} ứng dụng
        {query.trim() ? ` — khớp từ khóa “${query.trim()}”` : ''}
      </p>

      <div data-testid="apps-table">
        <AppTable
          caption="Danh sách ứng dụng đã đăng ký"
          columns={[
            { key: 'appName', header: 'Tên ứng dụng', render: (r) => r.appName || '(chưa đặt tên)' },
            { key: 'appId', header: 'Mã ứng dụng', render: (r) => <span className="break-all font-mono text-[13px]">{r.appId}</span> },
            { key: 'authType', header: 'Loại', render: (r) => authTypeLabel(r.authType) },
            { key: 'zt', header: 'Trạng thái', render: () => ztLabel('1') },
            {
              key: 'detail',
              header: 'Chi tiết',
              render: (r) => (
                <button
                  type="button"
                  data-testid={`app-detail-btn-${r.appId}`}
                  onClick={() => setSelectedId(r.appId)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100"
                >
                  Xem
                </button>
              ),
            },
          ]}
          rows={pageRows}
          getRowKey={(r) => r.appId || r.authId}
          emptyTitle="Không tìm thấy ứng dụng nào"
          emptyDescription="Thử từ khóa khác hoặc xóa bộ lọc tìm kiếm."
        />
      </div>

      {totalPages > 1 ? (
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600" data-testid="apps-pagination">
          Trang {safePage} / {totalPages} — {filtered.length} ứng dụng.
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage(safePage - 1)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-40"
          >
            Trang trước
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage(safePage + 1)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-40"
          >
            Trang sau
          </button>
        </p>
      ) : null}

      {selected ? (
        <section aria-label="Chi tiết ứng dụng" className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-4" data-testid="app-detail">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900">{selected.appName || '(chưa đặt tên)'}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <Link prefetch={false}
                href={`/quan-tri/ung-dung/${encodeURIComponent(selected.appId)}`}
                data-testid={`app-detail-page-link-${selected.appId}`}
                className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-teal-700 bg-teal-700 px-3 text-sm font-medium text-white hover:bg-teal-800"
              >
                Mở trang chi tiết →
              </Link>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-100"
              >
                Đóng chi tiết
              </button>
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-medium text-slate-600">Mã ứng dụng</dt>
              <dd className="break-all font-mono text-[13px] text-slate-900">{selected.appId}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-600">Tên ứng dụng</dt>
              <dd className="text-slate-900">{selected.appName || '(chưa đặt tên)'}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-600">Loại cấp quyền</dt>
              <dd className="text-slate-900">
                {authTypeLabel(selected.authType)}
                {selected.authType !== null ? ` (${selected.authType})` : ''}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-600">Trạng thái</dt>
              <dd className="text-slate-900">{ztLabel('1')} (chỉ liệt kê ứng dụng đang hoạt động)</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-600">Tên miền</dt>
              <dd className="break-all text-slate-900">{selected.domain || '—'}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-600">Host</dt>
              <dd className="break-all text-slate-900">{selected.host || '—'}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-600">Mã ủy quyền</dt>
              <dd className="break-all font-mono text-[13px] text-slate-900">{selected.authId || '—'}</dd>
            </div>
          </dl>
        </section>
      ) : null}

      <p className="mt-4 text-sm text-slate-600">
        Nguồn: hệ thống gốc qua máy chủ bằng mã truy cập theo người dùng đã đăng
        nhập. Danh sách chỉ gồm ứng dụng đang hoạt động.
      </p>

      <section aria-label="Cây tổ chức" className="mt-6" data-testid="org-tree">
        <h2 className="text-lg font-semibold text-slate-900">Cây tổ chức</h2>
        {orgTree.length > 0 ? (
          <ul className="mt-2 space-y-1 text-sm text-slate-800">
            {orgTree.map((o) => (
              <li key={o.id}>
                {o.text}
                {o.children && o.children.length > 0 ? (
                  <ul className="ml-6 list-disc">
                    {o.children.map((c) => <li key={c.id}>{c.text}</li>)}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-600">Chưa tải được cây tổ chức.</p>
        )}
      </section>

      <section aria-label="Thêm ứng dụng" className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-4" data-testid="app-write">
        <h2 className="text-lg font-semibold text-slate-900">Thêm ứng dụng đăng ký</h2>
        {appMsg ? <p className="mt-2 rounded-md border border-teal-300 bg-teal-50 px-3 py-2 text-sm text-teal-900" data-testid="app-msg">{appMsg}</p> : null}
        {appError ? <p className="mt-2 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900" data-testid="app-error">{appError}</p> : null}
        <form noValidate className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void addApp(); }}>
          <label className={labelCls}>Mã ứng dụng
            <input data-testid="app-new-id" className={inputCls} required value={appForm.appId} onChange={(e) => setAppForm({ ...appForm, appId: e.target.value })} placeholder="Ví dụ: HIS.Mẫu" />
          </label>
          <label className={labelCls}>Tên ứng dụng
            <input data-testid="app-new-name" className={inputCls} required value={appForm.appName} onChange={(e) => setAppForm({ ...appForm, appName: e.target.value })} />
          </label>
          <label className={labelCls}>Tên miền
            <input data-testid="app-new-domain" className={inputCls} value={appForm.domain} onChange={(e) => setAppForm({ ...appForm, domain: e.target.value })} />
          </label>
          <label className={labelCls}>Host
            <input data-testid="app-new-host" className={inputCls} value={appForm.host} onChange={(e) => setAppForm({ ...appForm, host: e.target.value })} />
          </label>
          <label className={labelCls}>Loại cấp quyền
            <select data-testid="app-new-authtype" className={inputCls} value={appForm.authType} onChange={(e) => setAppForm({ ...appForm, authType: Number(e.target.value) })}>
              <option value={1}>Web (1)</option>
              <option value={2}>WebApi (2)</option>
            </select>
          </label>
          <div className="flex items-end">
            <button type="submit" className={btnCls} disabled={appBusy} data-testid="app-add">Thêm ứng dụng</button>
          </div>
        </form>
        {selected ? (
          <button type="button" className={`${btnGhostCls} mt-4`} disabled={appBusy}
            data-testid={`app-delete-${selected.appId}`} onClick={() => void delApp(selected)}>
            Xóa ứng dụng đang xem: {selected.appName} ({selected.appId})
          </button>
        ) : null}
      </section>
    </div>
  );
}
