'use client';

import { useEffect, useMemo, useState } from 'react';
import { errorText } from '@/lib/identity-text';
import { AppTable } from '@his-next/ui-web';
import { filterOrgs, orgRowsState, type Org } from '@/lib/orgs';

/**
 * Bảng cơ sở y tế chỉ-đọc — dot-124 #136 (mẫu SystemAppsClient dot-123).
 * Dữ liệu qua BFF GET /api/co-so ← API.Manage SysOrg/GetOrgList.
 * Upstream hiện chỉ trả 1 cơ sở demo, OrganizeId=null; dot-1410 không
 * hiện GUID organizeId thô (mã cơ sở nghiệp vụ ở phần quản trị phía dưới) nên
 * KHÔNG có nút chọn/chuyển cơ sở — không nút giả.
 */
export function OrgsClient() {
  const [orgs, setOrgs] = useState<Org[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const res = await fetch('/api/co-so');
        const json = (await res.json().catch(() => null)) as { ok: boolean; error?: string; data?: Org[] } | null;
        if (!alive) return;
        // dot-2132: envelope ok===true + orgRowsState (dot-2054 mới
        // lọc non-object, name/organizeId rác vẫn vỡ render).
        const rows = res.ok && json?.ok === true ? orgRowsState(json.data) : null;
        if (!rows) {
          setError(errorText(json?.error, `Không tải được dữ liệu (HTTP ${res.status})`));
        } else {
          setOrgs(rows);
        }
      } catch {
        if (alive) setError('Không kết nối được máy chủ, vui lòng thử lại');
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const filtered = useMemo(() => filterOrgs(orgs ?? [], query), [orgs, query]);
  const selected = selectedIdx !== null ? (orgs ?? [])[selectedIdx] ?? null : null;

  if (error) {
    return (
      <p data-testid="orgs-error" role="alert" className="text-sm text-red-700">
        {error}
      </p>
    );
  }
  if (!orgs) return <p data-testid="orgs-loading">Đang tải dữ liệu…</p>;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <label className="flex grow flex-col gap-1 text-sm font-medium text-slate-800">
          Tìm kiếm cơ sở (tên)
          <input
            data-testid="orgs-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ví dụ: Newtouch"
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)]"
          />
        </label>
      </div>

      <p className="mb-2 text-sm text-slate-600" data-testid="orgs-count">
        Tổng số: {filtered.length} / {orgs.length} cơ sở
        {query.trim() ? ` — khớp từ khóa “${query.trim()}”` : ''}
      </p>

      <div data-testid="orgs-table" className="overflow-x-auto">
        <AppTable
          caption="Danh sách cơ sở y tế"
          columns={[
            { key: 'name', header: 'Tên cơ sở', render: (r: Org) => r.name || '(chưa đặt tên)' },
            {
              key: 'detail',
              header: 'Chi tiết',
              render: (r: Org) => (
                <button
                  type="button"
                  data-testid="org-detail-btn"
                  aria-label={`Xem chi tiết cơ sở ${r.name || '(chưa đặt tên)'}`}
                  onClick={() => setSelectedIdx((orgs ?? []).indexOf(r))}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
                >
                  Xem
                </button>
              ),
            },
          ]}
          rows={filtered}
          getRowKey={(r: Org) => r.organizeId || r.name}
          emptyTitle="Không tìm thấy cơ sở nào"
          emptyDescription="Thử từ khóa khác hoặc xóa bộ lọc tìm kiếm."
        />
      </div>

      {selected ? (
        <section
          aria-label="Chi tiết cơ sở"
          className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-4"
          data-testid="org-detail"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900">{selected.name || '(chưa đặt tên)'}</h2>
            <button
              type="button"
              onClick={() => setSelectedIdx(null)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
            >
              Đóng chi tiết
            </button>
          </div>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-medium text-slate-600">Tên cơ sở</dt>
              <dd className="text-slate-900">{selected.name || '(chưa đặt tên)'}</dd>
            </div>
          </dl>
          <p className="mt-3 text-sm text-slate-600">
            Hệ thống gốc chỉ trả tên cơ sở ở phần đọc này; địa chỉ/điện thoại/loại cơ sở không có trong dữ liệu trả về nên
            không hiển thị. Chọn/chuyển cơ sở và thêm/sửa cơ sở chưa mở (xem lưu ý trên trang).
          </p>
        </section>
      ) : null}
    </div>
  );
}
