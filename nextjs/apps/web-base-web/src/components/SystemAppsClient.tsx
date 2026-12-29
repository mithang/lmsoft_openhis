'use client';

import { useEffect, useMemo, useState } from 'react';
import { errorText } from '@/lib/identity-text';
import { AppTable } from '@his-next/ui-web';
import { authTypeLabel, filterRegApps, regAppRowsState, type RegApp } from '@/lib/reg-apps';

/**
 * Bảng ứng dụng hệ thống chỉ-đọc — dot-123 #135 (mẫu SSO AppsClient dot-53,
 * rút gọn: không link trang chi tiết SSO). Dữ liệu qua BFF
 * GET /api/applications; tìm kiếm + chi tiết inline phía client (12 dòng).
 * Không nút thêm/sửa/xóa — ghi chờ quyết #1. dot-1410: nhãn 'bản gốc'
 * (quét sót) -> 'Mã ứng dụng' (appId là mã nghiệp vụ giữ nguyên), ẩn
 * authId GUID thô, Host -> 'Địa chỉ máy chủ'.
 */
export function SystemAppsClient() {
  const [apps, setApps] = useState<RegApp[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const res = await fetch('/api/applications');
        const json = (await res.json().catch(() => null)) as { ok: boolean; error?: string; data?: RegApp[] } | null;
        if (!alive) return;
        // dot-2132: envelope ok===true + regAppRowsState (dot-2054
        // mới lọc non-object, field/authType rác vẫn vỡ render).
        const rows = res.ok && json?.ok === true ? regAppRowsState(json.data) : null;
        if (!rows) {
          setError(errorText(json?.error, `Không tải được dữ liệu (HTTP ${res.status})`));
        } else {
          setApps(rows);
        }
      } catch {
        if (alive) setError('Không kết nối được máy chủ, vui lòng thử lại');
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const filtered = useMemo(() => filterRegApps(apps ?? [], query), [apps, query]);
  const selected = selectedId ? (apps ?? []).find((a) => a.appId === selectedId) ?? null : null;

  if (error) {
    return (
      <p data-testid="apps-error" role="alert" className="text-sm text-red-700">
        {error}
      </p>
    );
  }
  if (!apps) return <p data-testid="apps-loading">Đang tải dữ liệu…</p>;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <label className="flex grow flex-col gap-1 text-sm font-medium text-slate-800">
          Tìm kiếm ứng dụng (tên / mã ứng dụng / tên miền)
          <input
            data-testid="apps-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ví dụ: cổng mới"
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)]"
          />
        </label>
      </div>

      <p className="mb-2 text-sm text-slate-600" data-testid="apps-count">
        Tổng số: {filtered.length} / {apps.length} ứng dụng
        {query.trim() ? ` — khớp từ khóa “${query.trim()}”` : ''}
      </p>

      <div data-testid="apps-table" className="overflow-x-auto">
        <AppTable
          caption="Danh sách ứng dụng hệ thống đã đăng ký"
          columns={[
            { key: 'appName', header: 'Tên ứng dụng', render: (r: RegApp) => r.appName || '(chưa đặt tên)' },
            {
              key: 'appId',
              header: 'Mã ứng dụng',
              render: (r: RegApp) => <span className="break-all font-mono text-[13px]">{r.appId}</span>,
            },
            { key: 'authType', header: 'Loại', render: (r: RegApp) => authTypeLabel(r.authType) },
            { key: 'domain', header: 'Tên miền', render: (r: RegApp) => r.domain || '—' },
            { key: 'zt', header: 'Trạng thái', render: () => 'Đang hoạt động' },
            {
              key: 'detail',
              header: 'Chi tiết',
              render: (r: RegApp) => (
                <button
                  type="button"
                  data-testid={`app-detail-btn-${r.appId}`}
                  aria-label={`Xem chi tiết ứng dụng ${r.appName || r.appId}`}
                  onClick={() => setSelectedId(r.appId)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
                >
                  Xem
                </button>
              ),
            },
          ]}
          rows={filtered}
          getRowKey={(r: RegApp) => r.appId || r.authId}
          emptyTitle="Không tìm thấy ứng dụng nào"
          emptyDescription="Thử từ khóa khác hoặc xóa bộ lọc tìm kiếm."
        />
      </div>

      {selected ? (
        <section
          aria-label="Chi tiết ứng dụng"
          className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-4"
          data-testid="app-detail"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900">{selected.appName || '(chưa đặt tên)'}</h2>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
            >
              Đóng chi tiết
            </button>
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
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-600">Trạng thái</dt>
              <dd className="text-slate-900">Đang hoạt động (chỉ liệt kê ứng dụng đang hoạt động)</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-600">Tên miền</dt>
              <dd className="break-all text-slate-900">{selected.domain || '—'}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-600">Địa chỉ máy chủ</dt>
              <dd className="break-all text-slate-900">{selected.host || '—'}</dd>
            </div>
          </dl>
        </section>
      ) : null}
    </div>
  );
}
