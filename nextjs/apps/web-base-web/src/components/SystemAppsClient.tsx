'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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
  // dot-3397: thử tải lại tại chỗ khi lỗi.
  const [reloadSeq, setReloadSeq] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Vòng 20 S4 a11y: giữ tiêu điểm bàn phím khi nút đang giữ tiêu
  // điểm bị gỡ khỏi DOM (xóa từ khóa, đóng chi tiết, thử tải lại) —
  // không để tiêu điểm rơi về đầu trang.
  const searchRef = useRef<HTMLInputElement>(null);
  const detailTriggerRef = useRef<HTMLButtonElement | null>(null);
  const loadingRef = useRef<HTMLParagraphElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const retryFocusRef = useRef(false);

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

  // Sau khi bấm thử tải lại: tiêu điểm đi theo trạng thái mới
  // (đang tải → ô tìm kiếm khi xong, hoặc nút thử lại nếu lỗi nữa).
  // Lần tải đầu không tự chiếm tiêu điểm.
  useEffect(() => {
    if (!retryFocusRef.current) return;
    if (error) {
      retryFocusRef.current = false;
      retryRef.current?.focus();
    } else if (apps) {
      retryFocusRef.current = false;
      searchRef.current?.focus();
    } else {
      loadingRef.current?.focus();
    }
  }, [error, apps]);

  const filtered = useMemo(() => filterRegApps(apps ?? [], query), [apps, query]);
  const selected = selectedId ? (apps ?? []).find((a) => a.appId === selectedId) ?? null : null;

  if (error) {
    return (
      <div data-testid="apps-error" role="alert" className="rounded-[var(--his-radius-md)] border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-800">
        <p>{error}</p>
        <button type="button" ref={retryRef} data-testid="apps-retry" onClick={() => { retryFocusRef.current = true; setReloadSeq((n) => n + 1); }} className="mt-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-red-700 bg-white px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)]">
          Thử tải lại danh sách
        </button>
      </div>
    );
  }
  if (!apps)
    return (
      <p ref={loadingRef} tabIndex={-1} data-testid="apps-loading" role="status" aria-live="polite" className="text-sm font-medium text-[var(--his-ocean-text-muted)] focus:outline-2 focus:outline-offset-2 focus:outline-[var(--his-ocean-primary)]">
        <span aria-hidden="true" className="his-crud-spinner" />
        Đang tải dữ liệu…
      </p>
    );

  return (
    <div className="min-w-0 max-w-full">
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-1 basis-64 flex-col gap-1 text-sm font-semibold text-[var(--his-ocean-deep)]">
          Tìm kiếm ứng dụng (tên / mã ứng dụng / tên miền)
          <input
            ref={searchRef}
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            data-testid="apps-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ví dụ: cổng mới"
            className="his-input min-h-[44px] w-full min-w-0 rounded-md border border-[var(--his-control-border)] bg-white px-3 text-base text-[var(--his-ocean-text)] outline-none placeholder:text-[var(--his-ocean-text-muted)] focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)]"
          />
        </label>
        {query.trim() ? (
          <button
            type="button"
            data-testid="apps-clear-search"
            aria-label="Xóa từ khóa tìm kiếm ứng dụng"
            onClick={() => { setQuery(''); searchRef.current?.focus(); }}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[var(--his-control-border)] bg-white px-3 text-sm font-semibold text-[var(--his-ocean-header)] transition hover:bg-[var(--his-ocean-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)]"
          >
            Xóa từ khóa
          </button>
        ) : null}
      </div>

      <p role="status" aria-live="polite" className="mb-2 text-sm font-medium text-[var(--his-ocean-text-muted)]" data-testid="apps-count">
        Tổng số: {filtered.length} / {apps.length} ứng dụng
        {query.trim() ? ` — khớp từ khóa “${query.trim()}”` : ''}
      </p>

      <div data-testid="apps-table" tabIndex={0} role="region" aria-label="Danh sách ứng dụng hệ thống, cuộn ngang để xem thêm cột" className="his-crud-table his-crud-scroll max-w-full overflow-x-auto rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-white focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
        <AppTable
          caption="Danh sách ứng dụng hệ thống đã đăng ký"
          columns={[
            { key: 'appName', header: 'Tên ứng dụng', render: (r: RegApp) => <span className="min-w-0 break-words [overflow-wrap:anywhere]">{r.appName || '(chưa đặt tên)'}</span> },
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
                  aria-expanded={selectedId === r.appId}
                  aria-controls="app-detail-panel"
                  onClick={(e) => { detailTriggerRef.current = e.currentTarget; setSelectedId(r.appId); }}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[var(--his-control-border)] bg-white px-3 text-sm font-semibold text-[var(--his-ocean-header)] transition hover:bg-[var(--his-ocean-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)]"
                >
                  Xem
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

      {selected ? (
        <section
          id="app-detail-panel"
          aria-labelledby="app-detail-title"
          className="mt-6 min-w-0 rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-4 shadow-[0_4px_14px_rgb(7_59_92/0.08)]"
          data-testid="app-detail"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 id="app-detail-title" className="min-w-0 break-words text-lg font-semibold text-[var(--his-ocean-deep)]">{selected.appName || '(chưa đặt tên)'}</h2>
            <button
              type="button"
              aria-label={`Đóng chi tiết ứng dụng ${selected.appName || selected.appId}`}
              onClick={() => { setSelectedId(null); if (detailTriggerRef.current?.isConnected) detailTriggerRef.current.focus(); else searchRef.current?.focus(); }}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[var(--his-control-border)] bg-white px-3 text-sm font-semibold text-[var(--his-ocean-header)] transition hover:bg-[var(--his-ocean-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)]"
            >
              Đóng chi tiết
            </button>
          </div>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-[var(--his-ocean-text-muted)]">Mã ứng dụng</dt>
              <dd className="break-all font-mono text-[13px] text-[var(--his-ocean-text)]">{selected.appId}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--his-ocean-text-muted)]">Tên ứng dụng</dt>
              <dd className="min-w-0 break-words text-[var(--his-ocean-text)]">{selected.appName || '(chưa đặt tên)'}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--his-ocean-text-muted)]">Loại cấp quyền</dt>
              <dd className="min-w-0 break-words text-[var(--his-ocean-text)]">
                {authTypeLabel(selected.authType)}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--his-ocean-text-muted)]">Trạng thái</dt>
              <dd className="min-w-0 break-words text-[var(--his-ocean-text)]">Đang hoạt động (chỉ liệt kê ứng dụng đang hoạt động)</dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--his-ocean-text-muted)]">Tên miền</dt>
              <dd className="break-all text-[var(--his-ocean-text)]">{selected.domain || '—'}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--his-ocean-text-muted)]">Địa chỉ máy chủ</dt>
              <dd className="break-all text-[var(--his-ocean-text)]">{selected.host || '—'}</dd>
            </div>
          </dl>
        </section>
      ) : null}
    </div>
  );
}
