'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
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

  // dot-3403 (vòng 10 F3, chuẩn bị L2): tải tách thành callback để
  // trạng thái lỗi có nút tải lại thật (trước đây chỉ hiện chữ lỗi,
  // người dùng phải tự tải lại cả trang); vẫn fail-closed như cũ.
  const load = useCallback(async (alive: () => boolean) => {
    try {
      const res = await fetch('/api/applications');
      const json = (await res.json().catch(() => null)) as { ok: boolean; error?: string; data?: RegApp[] } | null;
      if (!alive()) return;
      // dot-2132: envelope ok===true + regAppRowsState (dot-2054
      // mới lọc non-object, field/authType rác vẫn vỡ render).
      const rows = res.ok && json?.ok === true ? regAppRowsState(json.data) : null;
      if (!rows) {
        setError(errorText(json?.error, `Không tải được dữ liệu (HTTP ${res.status})`));
      } else {
        setError(null);
        setApps(rows);
      }
    } catch {
      if (alive()) setError('Không kết nối được máy chủ, vui lòng thử lại');
    }
  }, []);

  useEffect(() => {
    let alive = true;
    void load(() => alive);
    return () => {
      alive = false;
    };
  }, [load]);

  const filtered = useMemo(() => filterRegApps(apps ?? [], query), [apps, query]);
  const selected = selectedId ? (apps ?? []).find((a) => a.appId === selectedId) ?? null : null;

  if (error) {
    return (
      <div
        data-testid="apps-error"
        role="alert"
        className="min-w-0 max-w-full rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
      >
        <p className="break-words font-semibold">Không tải được danh sách ứng dụng</p>
        <p className="mt-1 break-words">{error}</p>
        <button
          type="button"
          data-testid="apps-retry"
          onClick={() => {
            setError(null);
            setApps(null);
            void load(() => true);
          }}
          className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[image:var(--his-btn-primary-bg)] px-4 py-2 text-sm font-semibold text-white shadow-[var(--his-shadow-sm)] hover:bg-[image:var(--his-btn-primary-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
        >
          Thử tải lại danh sách
        </button>
      </div>
    );
  }
  if (!apps) {
    return (
      <p
        data-testid="apps-loading"
        role="status"
        className="min-w-0 max-w-full rounded-xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-3 text-sm text-[var(--his-ocean-text-muted)]"
      >
        <span className="his-crud-spinner" aria-hidden="true" />Đang tải dữ liệu…
      </p>
    );
  }

  return (
    <div className="min-w-0 max-w-full">
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-1 basis-64 flex-col gap-1 text-sm font-medium text-[var(--his-ocean-text)]">
          Tìm kiếm ứng dụng (tên / mã ứng dụng / tên miền)
          <input
            data-testid="apps-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ví dụ: cổng mới"
            className="his-input min-h-[44px] min-w-0 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)]"
          />
        </label>
        {query.trim() ? (
          <button
            type="button"
            data-testid="apps-clear-search"
            onClick={() => setQuery('')}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--his-control-border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--his-ocean-primary)] hover:bg-[var(--his-ocean-tint)] hover:text-[var(--his-ocean-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
          >
            Xóa từ khóa
          </button>
        ) : null}
      </div>

      <p className="mb-2 break-words text-sm text-[var(--his-ocean-text-muted)]" data-testid="apps-count" aria-live="polite">
        Tổng số: {filtered.length} / {apps.length} ứng dụng
        {query.trim() ? ` — khớp từ khóa “${query.trim()}”` : ''}
      </p>

      <div data-testid="apps-table" tabIndex={0} aria-label="Bảng ứng dụng, cuộn ngang để xem thêm cột" className="his-crud-scroll max-w-full overflow-x-auto rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2">
        <AppTable
          caption="Danh sách ứng dụng hệ thống đã đăng ký"
          columns={[
            { key: 'appName', header: 'Tên ứng dụng', render: (r: RegApp) => <span className="break-words [overflow-wrap:anywhere]">{r.appName || '(chưa đặt tên)'}</span> },
            {
              key: 'appId',
              header: 'Mã ứng dụng',
              render: (r: RegApp) => <span className="break-all font-mono text-[13px]">{r.appId}</span>,
            },
            { key: 'authType', header: 'Loại', render: (r: RegApp) => authTypeLabel(r.authType) },
            { key: 'domain', header: 'Tên miền', render: (r: RegApp) => <span className="break-all">{r.domain || '—'}</span> },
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
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--his-control-border)] bg-white px-3 text-sm font-semibold text-[var(--his-ocean-primary)] hover:bg-[var(--his-ocean-tint)] hover:text-[var(--his-ocean-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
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
              ? 'Danh sách đã tải thành công nhưng chưa có ứng dụng đang hoạt động nào được đăng ký.'
              : 'Không có ứng dụng nào khớp từ khóa hiện tại. Thử từ khóa khác hoặc xóa từ khóa để xem lại toàn bộ danh sách.'
          }
        />
      </div>

      {selected ? (
        <section
          aria-label="Chi tiết ứng dụng"
          className="mt-6 min-w-0 max-w-full rounded-xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-4"
          data-testid="app-detail"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="min-w-0 break-words text-lg font-bold text-[var(--his-ocean-deep)] [overflow-wrap:anywhere]">{selected.appName || '(chưa đặt tên)'}</h2>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--his-control-border)] bg-white px-3 text-sm font-semibold text-[var(--his-ocean-primary)] hover:bg-[var(--his-ocean-tint)] hover:text-[var(--his-ocean-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
            >
              Đóng chi tiết
            </button>
          </div>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-[var(--his-ocean-text-muted)]">Mã ứng dụng</dt>
              <dd className="break-all font-mono text-[13px] break-words text-[var(--his-ocean-text)]">{selected.appId}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--his-ocean-text-muted)]">Tên ứng dụng</dt>
              <dd className="break-words text-[var(--his-ocean-text)]">{selected.appName || '(chưa đặt tên)'}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--his-ocean-text-muted)]">Loại cấp quyền</dt>
              <dd className="break-words text-[var(--his-ocean-text)]">
                {authTypeLabel(selected.authType)}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--his-ocean-text-muted)]">Trạng thái</dt>
              <dd className="break-words text-[var(--his-ocean-text)]">Đang hoạt động (chỉ liệt kê ứng dụng đang hoạt động)</dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--his-ocean-text-muted)]">Tên miền</dt>
              <dd className="break-all break-words text-[var(--his-ocean-text)]">{selected.domain || '—'}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--his-ocean-text-muted)]">Địa chỉ máy chủ</dt>
              <dd className="break-all break-words text-[var(--his-ocean-text)]">{selected.host || '—'}</dd>
            </div>
          </dl>
        </section>
      ) : null}
    </div>
  );
}
