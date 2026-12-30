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
 *
 * Vòng 20 S3 premium ocean (Planning → Review → Development →
 * Testing → Review → Publishing): senior tự phê duyệt mẫu quản trị
 * HIS/EMR hiện có trong repo — thẻ trắng viền xanh nước biển, vạch
 * gradient trên cùng, trạng thái đọc thành chữ bằng huy hiệu, mã ứng
 * dụng dạng chip, dòng đang xem đổi thành nút gradient “Đang xem”,
 * chi tiết thành lưới thẻ nhỏ. Chỉ trình bày; không đổi API,
 * nghiệp vụ, dữ liệu thật hay data-testid.
 */
export function SystemAppsClient() {
  const [apps, setApps] = useState<RegApp[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  // dot-3397: thử tải lại tại chỗ khi lỗi.
  const [reloadSeq, setReloadSeq] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setError(null);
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
  }, [reloadSeq]);

  const filtered = useMemo(() => filterRegApps(apps ?? [], query), [apps, query]);
  const selected = selectedId ? (apps ?? []).find((a) => a.appId === selectedId) ?? null : null;

  if (error) {
    return (
      <div data-testid="apps-error" role="alert" className="relative overflow-hidden rounded-2xl border border-red-200 bg-red-50 px-4 py-4 pl-5 text-sm text-red-800 shadow-[var(--his-shadow-sm)]">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-red-700" />
        <p className="font-bold text-red-900">Chưa tải được danh sách ứng dụng</p>
        <p className="mt-1 leading-6">{error}</p>
        <button type="button" data-testid="apps-retry" onClick={() => setReloadSeq((n) => n + 1)} className="mt-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-red-700 bg-white px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)]">
          Thử tải lại danh sách
        </button>
      </div>
    );
  }
  if (!apps)
    return (
      <div data-testid="apps-loading" role="status" aria-live="polite" className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white px-4 py-4 pl-5 shadow-[var(--his-shadow-sm)]">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-[image:var(--his-gradient-primary)]" />
        <p className="flex items-center gap-2 text-sm font-semibold text-[var(--his-ocean-deep)]">
          <span aria-hidden="true" className="his-crud-spinner" />
          Đang tải dữ liệu…
        </p>
        <p className="mt-1 text-sm leading-6 text-[var(--his-ocean-text-muted)]">Đang đọc danh sách ứng dụng đang hoạt động từ hệ thống gốc.</p>
      </div>
    );

  return (
    <div className="min-w-0 max-w-full">
      <section aria-label="Tra cứu ứng dụng hệ thống" className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)] sm:p-5 sm:pt-6">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
        <div className="mb-4 flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Tra cứu chỉ đọc</p>
            <p className="mt-1 text-base font-bold tracking-tight text-[var(--his-ocean-deep)]">Ứng dụng đang hoạt động</p>
            <p className="mt-0.5 text-sm leading-6 text-[var(--his-ocean-text-muted)]">Kiểm tra mã, loại cấp quyền và tên miền trước khi quản trị ở mục bên dưới.</p>
          </div>
          <span className="inline-flex min-h-[28px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-3 py-1 text-xs font-bold text-[var(--his-ocean-header)]">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--his-success)]" />
            Chỉ đọc
          </span>
        </div>
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-1 basis-64 flex-col gap-1 text-sm font-semibold text-[var(--his-ocean-deep)]">
          Tìm kiếm ứng dụng (tên / mã ứng dụng / tên miền)
          <span className="relative block min-w-0">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--his-ocean-primary)]">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              data-testid="apps-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ví dụ: cổng mới"
              className="his-input min-h-[44px] w-full min-w-0 rounded-md border border-[var(--his-control-border)] bg-white py-2 pl-11 pr-3 text-base text-[var(--his-ocean-text)] outline-none placeholder:text-[var(--his-ocean-text-muted)] focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)]"
            />
          </span>
        </label>
        {query.trim() ? (
          <button
            type="button"
            data-testid="apps-clear-search"
            onClick={() => setQuery('')}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[var(--his-control-border)] bg-white px-3 text-sm font-semibold text-[var(--his-ocean-header)] transition hover:bg-[var(--his-ocean-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)]"
          >
            Xóa từ khóa
          </button>
        ) : null}
      </div>

      <p role="status" aria-live="polite" className="mb-3 flex min-w-0 flex-wrap items-center gap-2 text-sm font-medium text-[var(--his-ocean-text-muted)]" data-testid="apps-count">
        <span className="inline-flex min-h-[28px] items-center rounded-full bg-[image:var(--his-gradient-primary)] px-3 py-1 text-xs font-extrabold text-white shadow-[var(--his-shadow-sm)]">
          {filtered.length} / {apps.length} ứng dụng
        </span>
        <span className="min-w-0 break-words">
          Tổng số: {filtered.length} / {apps.length} ứng dụng
          {query.trim() ? ` — khớp từ khóa “${query.trim()}”` : ' đang hoạt động'}
        </span>
      </p>

      <div data-testid="apps-table" tabIndex={0} role="region" aria-label="Danh sách ứng dụng hệ thống, cuộn ngang để xem thêm cột" className="his-crud-table his-crud-scroll max-w-full overflow-x-auto rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-white focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
        <AppTable
          caption="Danh sách ứng dụng hệ thống đã đăng ký"
          columns={[
            { key: 'appName', header: 'Tên ứng dụng', render: (r: RegApp) => <span className="min-w-0 break-words font-semibold text-[var(--his-ocean-deep)] [overflow-wrap:anywhere]">{r.appName || '(chưa đặt tên)'}</span> },
            {
              key: 'appId',
              header: 'Mã ứng dụng',
              render: (r: RegApp) => <span className="inline-block max-w-full break-all rounded-md border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-2 py-1 font-mono text-[13px] font-semibold text-[var(--his-ocean-header)]">{r.appId}</span>,
            },
            {
              key: 'authType',
              header: 'Loại',
              render: (r: RegApp) => (
                <span className="inline-flex min-h-[28px] items-center rounded-full border border-[var(--his-ocean-border)] bg-white px-2.5 py-1 text-xs font-bold text-[var(--his-ocean-header)]">
                  {authTypeLabel(r.authType)}
                </span>
              ),
            },
            { key: 'domain', header: 'Tên miền', render: (r: RegApp) => <span className="break-all text-[var(--his-ocean-text)]">{r.domain || '—'}</span> },
            {
              key: 'zt',
              header: 'Trạng thái',
              render: () => (
                <span className="inline-flex min-h-[28px] items-center gap-1.5 rounded-full bg-[var(--his-success-bg)] px-2.5 py-1 text-xs font-bold text-[var(--his-success)]">
                  <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[var(--his-success)]" />
                  Đang hoạt động
                </span>
              ),
            },
            {
              key: 'detail',
              header: 'Chi tiết',
              render: (r: RegApp) => (
                <button
                  type="button"
                  data-testid={`app-detail-btn-${r.appId}`}
                  aria-label={`Xem chi tiết ứng dụng ${r.appName || r.appId}`}
                  aria-expanded={selectedId === r.appId}
                  aria-controls="app-detail-panel"
                  onClick={() => setSelectedId(r.appId)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[var(--his-control-border)] bg-white px-3 text-sm font-semibold text-[var(--his-ocean-header)] shadow-[var(--his-shadow-sm)] transition hover:bg-[var(--his-ocean-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] aria-expanded:border-transparent aria-expanded:bg-[image:var(--his-gradient-primary)] aria-expanded:text-white"
                >
                  {selectedId === r.appId ? 'Đang xem' : 'Xem'}
                </button>
              ),
            },
          ]}
          rows={filtered}
          getRowKey={(r: RegApp) => r.appId || r.authId}
          emptyTitle={apps.length === 0 ? 'Chưa có ứng dụng nào đang hoạt động' : 'Không tìm thấy ứng dụng nào'}
          emptyDescription={
            apps.length === 0
              ? 'Danh sách đã tải thành công nhưng chưa có ứng dụng đang hoạt động nào.'
              : 'Thử từ khóa khác hoặc bấm Xóa từ khóa để xem toàn bộ danh sách.'
          }
        />
      </div>
      </section>

      {selected ? (
        <section
          id="app-detail-panel"
          aria-labelledby="app-detail-title"
          className="relative mt-5 min-w-0 overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)] sm:p-5 sm:pt-6"
          data-testid="app-detail"
        >
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Chi tiết ứng dụng</p>
              <h2 id="app-detail-title" className="mt-1 min-w-0 break-words text-lg font-bold tracking-tight text-[var(--his-ocean-deep)]">{selected.appName || '(chưa đặt tên)'}</h2>
              <span className="mt-2 inline-flex min-h-[28px] items-center gap-1.5 rounded-full bg-[var(--his-success-bg)] px-2.5 py-1 text-xs font-bold text-[var(--his-success)]">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--his-success)]" />
                Đang hoạt động
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[var(--his-control-border)] bg-white px-3 text-sm font-semibold text-[var(--his-ocean-header)] transition hover:bg-[var(--his-ocean-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)]"
            >
              Đóng chi tiết
            </button>
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-3">
              <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--his-ocean-header)]">Mã ứng dụng</dt>
              <dd className="mt-1 break-all font-mono font-semibold text-[13px] text-[var(--his-ocean-text)]">{selected.appId}</dd>
            </div>
            <div className="min-w-0 rounded-xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-3">
              <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--his-ocean-header)]">Tên ứng dụng</dt>
              <dd className="mt-1 min-w-0 break-words font-medium leading-6 text-[var(--his-ocean-text)]">{selected.appName || '(chưa đặt tên)'}</dd>
            </div>
            <div className="min-w-0 rounded-xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-3">
              <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--his-ocean-header)]">Loại cấp quyền</dt>
              <dd className="mt-1 min-w-0 break-words font-medium leading-6 text-[var(--his-ocean-text)]">
                {authTypeLabel(selected.authType)}
              </dd>
            </div>
            <div className="min-w-0 rounded-xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-3">
              <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--his-ocean-header)]">Trạng thái</dt>
              <dd className="mt-1 min-w-0 break-words font-medium leading-6 text-[var(--his-ocean-text)]">Đang hoạt động (chỉ liệt kê ứng dụng đang hoạt động)</dd>
            </div>
            <div className="min-w-0 rounded-xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-3">
              <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--his-ocean-header)]">Tên miền</dt>
              <dd className="mt-1 break-all font-medium leading-6 text-[var(--his-ocean-text)]">{selected.domain || '—'}</dd>
            </div>
            <div className="min-w-0 rounded-xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-3">
              <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--his-ocean-header)]">Địa chỉ máy chủ</dt>
              <dd className="mt-1 break-all font-medium leading-6 text-[var(--his-ocean-text)]">{selected.host || '—'}</dd>
            </div>
          </dl>
        </section>
      ) : null}
    </div>
  );
}
