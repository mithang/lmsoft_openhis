'use client';

import { useEffect, useMemo, useState } from 'react';
import { AppTable } from '@his-next/ui-web';
import { filterOrgs, orgRowsState, type Org } from '@/lib/orgs';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2722 X-36
import { GridErrorState, GridLoadingState } from './DataStates'; // dot-3035

/**
 * Bảng cơ sở y tế chỉ-đọc — dot-124 #136 (mẫu SystemAppsClient dot-123).
 * Dữ liệu qua BFF GET /api/co-so ← API.Manage SysOrg/GetOrgList.
 * Upstream hiện chỉ trả 1 cơ sở demo, OrganizeId=null (hiện '—') nên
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
        // dot-2132: envelope ok===true + orgRowsState lọc dòng rác/
        // chuẩn hóa field — trước đây ok truthy/dòng null/name
        // object setOrgs trần vỡ filter/render.
        const rows = res.ok && json?.ok === true ? orgRowsState(json.data) : null;
        if (!rows) {
          setError(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Không tải được dữ liệu (HTTP ${res.status})`);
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

  // dot-2722 (review132 X-36, respawn dot-2717): nhãn đếm bền
  // vững 3 trạng thái phía trên branch loading/lỗi/bảng (gương
  // CatalogClient dot-2709); thành công giữ nguyên văn nhãn
  // lọc/tổng + hậu tố từ khóa, rỗng thật hiện Tổng số: 0 / 0.
  // Lưới không phân trang nên showPage:false, không bịa đoạn
  // trang; form tìm kiếm hiện cả khi tải/lỗi, không mất ngữ
  // cảnh lọc. Announcer dot-2712 giữ trong branch thành công.
  const countLabel =
    orgs !== null && !error
      ? `Tổng số: ${filtered.length} / ${orgs.length} cơ sở${query.trim() ? ` — khớp từ khóa “${query.trim()}”` : ''}`
      : pagedCountStateLabel({
          loading: orgs === null && !error,
          error: error ?? '',
          total: null,
          unit: 'cơ sở',
          page: 1,
          totalPages: null,
          showPage: false,
        });

  return (
    <div>
      {/* dot-2712 (X-21): search landmark + submit native, ô tìm
          controls lưới đích. */}
      <form
        role="search"
        aria-label="Tìm kiếm cơ sở y tế"
        className="mb-4 flex flex-wrap items-end gap-2"
        onSubmit={(e) => e.preventDefault()}
      >
        <label className="flex grow flex-col gap-1 text-sm font-medium text-slate-800">
          Tìm kiếm cơ sở (tên / mã)
          <input
            type="search"
            id="orgs-search-input"
            aria-controls="orgs-grid-panel"
            data-testid="orgs-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ví dụ: Newtouch"
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
      </form>

      <p className="mb-2 text-sm text-slate-600" data-testid="orgs-count">{countLabel}</p>

      {error ? (
        <div data-testid="orgs-error">
          <GridErrorState title="Không tải được danh sách cơ sở y tế" description={error} />
        </div>
      ) : !orgs ? (
        <div data-testid="orgs-loading">
          <GridLoadingState label="Đang tải danh sách cơ sở y tế…" />
        </div>
      ) : (
        <>
      {/* dot-2458 (review54 A083): ghi chu theo du lieu that thay
          cau ghi cung "1 co so/khong ma" cua probe dot-124 trên
          trang — upstream tra them co so/co ma thi cau cu noi sai.
          Chuyen co so (Home/SwithOrg) van BLOCKED-NO-API o moi
          truong hop: khong nut chon gia nhu UserOrgChoose goc. */}
      <p className="mb-2 text-sm text-slate-600" data-testid="orgs-switch-note">
        {orgs.length === 0
          ? 'Lưu ý: hệ thống gốc chưa trả cơ sở y tế nào nên chưa chọn/chuyển cơ sở được tại đây — việc chuyển cơ sở vẫn thực hiện ở bản gốc.'
          : orgs.some((o) => !o.organizeId)
          ? 'Lưu ý: có cơ sở hệ thống không trả mã cơ sở (mã trống hiện —), nên chưa chọn/chuyển cơ sở thật được tại đây — việc chuyển cơ sở vẫn thực hiện ở bản gốc. Tên cơ sở nguyên văn từ API.'
          : 'Lưu ý: chọn/chuyển cơ sở chưa mở tại đây (hệ thống gốc chưa có API chuyển cơ sở cho cổng này) — việc chuyển cơ sở vẫn thực hiện ở bản gốc. Tên cơ sở nguyên văn từ API.'}
      </p>

      {/* dot-2712 (X-21): announcer thường trực báo đếm/chi tiết;
          dòng đếm hiện hữu bỏ aria-live chứa từ khóa (đọc từng
          ký tự gõ). */}
      <p className="sr-only" role="status">
        {`Tổng số: ${filtered.length} / ${orgs.length} cơ sở.`}
        {selected ? ` Đang xem chi tiết cơ sở ${selected.name || '(chưa đặt tên)'}.` : ''}
      </p>
      <div id="orgs-grid-panel" data-testid="orgs-table" className="overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng Danh sách cơ sở y tế (cuộn ngang)">
        <AppTable
          caption="Danh sách cơ sở y tế"
          columns={[
            { key: 'name', header: 'Tên cơ sở', render: (r: Org) => r.name || '(chưa đặt tên)' },
            {
              key: 'organizeId',
              header: 'Mã cơ sở',
              render: (r: Org) =>
                r.organizeId ? (
                  <span className="break-all font-mono text-[13px]">{r.organizeId}</span>
                ) : (
                  '— (upstream không trả mã)'
                ),
            },
            {
              key: 'detail',
              header: 'Chi tiết',
              render: (r: Org) => (
                <button
                  type="button"
                  id={`org-detail-btn-${(orgs ?? []).indexOf(r)}`}
                  data-testid="org-detail-btn"
                  aria-label={`Xem chi tiết cơ sở ${r.name}`}
                  aria-expanded={selectedIdx === (orgs ?? []).indexOf(r)}
                  aria-controls={selectedIdx === (orgs ?? []).indexOf(r) ? 'org-detail-panel' : undefined}
                  onClick={() => setSelectedIdx((orgs ?? []).indexOf(r))}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100"
                >
                  Xem
                </button>
              ),
            },
          ]}
          rows={filtered}
          getRowKey={(r: Org, i: number) => `${r.organizeId || r.name || 'org'}-${i}`}
          emptyTitle={orgs.length === 0 ? 'Chưa có cơ sở nào' : 'Không tìm thấy cơ sở nào'}
          emptyDescription={
            orgs.length === 0
              ? 'Hệ thống gốc chưa trả cơ sở y tế nào cho tài khoản này.'
              : 'Thử từ khóa khác hoặc xóa bộ lọc tìm kiếm.'
          }
        />
      </div>

      {selected ? (
        <section
          id="org-detail-panel"
          aria-labelledby="org-detail-heading"
          className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-4"
          data-testid="org-detail"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 id="org-detail-heading" className="text-lg font-semibold text-slate-900">{selected.name || '(chưa đặt tên)'}</h2>
            <button
              type="button"
              onClick={() => {
                // dot-2655 (X-21): nút đóng unmount cùng panel —
                // trả focus về nút dòng đã mở, không rơi về BODY.
                // dot-2712: dòng đã bị lọc khỏi lưới thì nút đích
                // không còn mounted — fallback ô tìm.
                setSelectedIdx(null);
                requestAnimationFrame(() =>
                  (document.getElementById(`org-detail-btn-${selectedIdx}`)
                    ?? document.getElementById('orgs-search-input'))?.focus(),
                );
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-100"
            >
              Đóng chi tiết
            </button>
          </div>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-medium text-slate-600">Tên cơ sở</dt>
              <dd className="text-slate-900">{selected.name || '(chưa đặt tên)'}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-600">Mã cơ sở</dt>
              <dd className="break-all font-mono text-[13px] text-slate-900">
                {selected.organizeId || '— (upstream không trả mã)'}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-sm text-slate-600">
            Hệ thống gốc chỉ trả tên và mã cơ sở; địa chỉ/điện thoại/loại cơ sở không có trong dữ liệu trả về nên
            không hiển thị. Chọn/chuyển cơ sở và thêm/sửa cơ sở chưa mở (xem lưu ý trên trang).
          </p>
        </section>
      ) : null}
        </>
      )}
    </div>
  );
}
