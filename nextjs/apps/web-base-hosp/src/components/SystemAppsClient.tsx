'use client';

import { useEffect, useMemo, useState } from 'react';
import { AppTable } from '@his-next/ui-web';
import { authTypeLabel, filterRegApps, regAppRowsState, type RegApp } from '@/lib/reg-apps';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2722 X-36
import { GridErrorState, GridLoadingState } from './DataStates'; // dot-3035

/**
 * Bảng ứng dụng hệ thống chỉ-đọc — dot-123 #135 (mẫu SSO AppsClient dot-53,
 * rút gọn: không link trang chi tiết SSO). Dữ liệu qua BFF
 * GET /api/applications; tìm kiếm + chi tiết inline phía client (12 dòng).
 * Không nút thêm/sửa/xóa — ghi chờ quyết #1.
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
        // dot-2132: envelope ok===true + regAppRowsState lọc dòng
        // rác/chuẩn hóa field/authType — trước đây setApps trần.
        const rows = res.ok && json?.ok === true ? regAppRowsState(json.data) : null;
        if (!rows) {
          setError(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Không tải được dữ liệu (HTTP ${res.status})`);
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
  const selectedIdx = selected ? (apps ?? []).indexOf(selected) : -1;

  // dot-2722 (review132 X-36, respawn dot-2717): nhãn đếm bền
  // vững 3 trạng thái phía trên branch loading/lỗi/bảng (gương
  // CatalogClient dot-2709); thành công giữ nguyên văn nhãn
  // lọc/tổng + hậu tố từ khóa, rỗng thật hiện Tổng số: 0 / 0.
  // Lưới không phân trang nên showPage:false, không bịa đoạn
  // trang; form tìm kiếm hiện cả khi tải/lỗi, không mất ngữ
  // cảnh lọc. Announcer dot-2712 giữ trong branch thành công.
  const countLabel =
    apps !== null && !error
      ? `Tổng số: ${filtered.length} / ${apps.length} ứng dụng${query.trim() ? ` — khớp từ khóa “${query.trim()}”` : ''}`
      : pagedCountStateLabel({
          loading: apps === null && !error,
          error: error ?? '',
          total: null,
          unit: 'ứng dụng',
          page: 1,
          totalPages: null,
          showPage: false,
        });

  return (
    <div className="w-full max-w-none">
      {/* dot-2712 (X-21): search landmark + submit native, ô tìm
          controls lưới đích. */}
      <form
        role="search"
        aria-label="Tìm kiếm ứng dụng hệ thống"
        className="mb-4 flex w-full max-w-none flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
        onSubmit={(e) => e.preventDefault()}
      >
        <label className="flex grow flex-col gap-1 text-sm font-medium text-slate-800">
          Tìm kiếm ứng dụng (tên / mã ứng dụng / tên miền)
          <input
            type="search"
            id="apps-search-input"
            aria-controls="apps-grid-panel"
            data-testid="apps-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ví dụ: cổng mới"
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-[#0A4D73] focus:ring-2 focus:ring-[#0A5C8C]"
          />
        </label>
      </form>

      <p className="mb-2 text-sm text-slate-600" data-testid="apps-count">{countLabel}</p>

      {error ? (
        <div data-testid="apps-error">
          <GridErrorState title="Không tải được danh sách ứng dụng hệ thống" description={error} />
        </div>
      ) : !apps ? (
        <div data-testid="apps-loading">
          <GridLoadingState label="Đang tải danh sách ứng dụng hệ thống…" />
        </div>
      ) : (
        <>
      {/* dot-2712 (X-21): announcer thường trực báo đếm/chi tiết;
          dòng đếm hiện hữu bỏ aria-live chứa từ khóa (đọc từng
          ký tự gõ). */}
      <p className="sr-only" role="status">
        {`Tổng số: ${filtered.length} / ${apps.length} ứng dụng.`}
        {selected ? ` Đang xem chi tiết ứng dụng ${selected.appName || selected.appId}.` : ''}
      </p>
      <div id="apps-grid-panel" data-testid="apps-table" className="overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng Danh sách ứng dụng hệ thống đã đăng ký (cuộn ngang)">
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
                  id={`app-detail-btn-${(apps ?? []).indexOf(r)}`}
                  data-testid={`app-detail-btn-${r.appId}`}
                  aria-label={`Xem chi tiết ứng dụng ${r.appName || r.appId}`}
                  aria-expanded={selectedId === r.appId}
                  aria-controls={selectedId === r.appId ? 'app-detail-panel' : undefined}
                  onClick={() => setSelectedId(r.appId)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100"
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
          id="app-detail-panel"
          aria-labelledby="app-detail-heading"
          className="mt-6 w-full max-w-none rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
          data-testid="app-detail"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 id="app-detail-heading" className="text-lg font-semibold text-slate-900">{selected.appName || '(chưa đặt tên)'}</h2>
            <button
              type="button"
              onClick={() => {
                // dot-2655 (X-21): nút đóng unmount cùng panel —
                // trả focus về nút dòng đã mở, không rơi về BODY.
                // dot-2712: dòng đã bị lọc khỏi lưới thì nút đích
                // không còn mounted — fallback ô tìm.
                setSelectedId(null);
                requestAnimationFrame(() =>
                  (document.getElementById(`app-detail-btn-${selectedIdx}`)
                    ?? document.getElementById('apps-search-input'))?.focus(),
                );
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-100"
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
                {selected.authType !== null ? ` (${selected.authType})` : ''}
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
        </>
      )}
    </div>
  );
}
