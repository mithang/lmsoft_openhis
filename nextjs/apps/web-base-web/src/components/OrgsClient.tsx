'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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
  // dot-3397: thử tải lại tại chỗ khi lỗi.
  const [reloadSeq, setReloadSeq] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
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
  }, [reloadSeq]);

  // Sau khi bấm thử tải lại: tiêu điểm đi theo trạng thái mới
  // (đang tải → ô tìm kiếm khi xong, hoặc nút thử lại nếu lỗi nữa).
  // Lần tải đầu không tự chiếm tiêu điểm.
  useEffect(() => {
    if (!retryFocusRef.current) return;
    if (error) {
      retryFocusRef.current = false;
      retryRef.current?.focus();
    } else if (orgs) {
      retryFocusRef.current = false;
      searchRef.current?.focus();
    } else {
      loadingRef.current?.focus();
    }
  }, [error, orgs]);

  const filtered = useMemo(() => filterOrgs(orgs ?? [], query), [orgs, query]);
  const selected = selectedIdx !== null ? (orgs ?? [])[selectedIdx] ?? null : null;

  if (error) {
    return (
      <div data-testid="orgs-error" role="alert" className="rounded-[var(--his-radius-md)] border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-800">
        <p>{error}</p>
        <button type="button" ref={retryRef} data-testid="orgs-retry" onClick={() => { retryFocusRef.current = true; setReloadSeq((n) => n + 1); }} className="mt-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-red-700 bg-white px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)]">
          Thử tải lại danh sách
        </button>
      </div>
    );
  }
  if (!orgs)
    return (
      <p ref={loadingRef} tabIndex={-1} data-testid="orgs-loading" role="status" aria-live="polite" className="text-sm font-medium text-[var(--his-ocean-text-muted)] focus:outline-2 focus:outline-offset-2 focus:outline-[var(--his-ocean-primary)]">
        <span aria-hidden="true" className="his-crud-spinner" />
        Đang tải dữ liệu…
      </p>
    );

  return (
    <div className="min-w-0 max-w-full">
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-1 basis-64 flex-col gap-1 text-sm font-semibold text-[var(--his-ocean-deep)]">
          Tìm kiếm cơ sở (tên)
          <input
            ref={searchRef}
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            data-testid="orgs-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ví dụ: Newtouch"
            className="his-input min-h-[44px] w-full min-w-0 rounded-md border border-[var(--his-control-border)] bg-white px-3 text-base text-[var(--his-ocean-text)] outline-none placeholder:text-[var(--his-ocean-text-muted)] focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)]"
          />
        </label>
        {query.trim() ? (
          <button
            type="button"
            data-testid="orgs-clear-search"
            aria-label="Xóa từ khóa tìm kiếm cơ sở"
            onClick={() => { setQuery(''); searchRef.current?.focus(); }}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[var(--his-control-border)] bg-white px-3 text-sm font-semibold text-[var(--his-ocean-header)] transition hover:bg-[var(--his-ocean-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)]"
          >
            Xóa từ khóa
          </button>
        ) : null}
      </div>

      <p role="status" aria-live="polite" className="mb-2 text-sm font-medium text-[var(--his-ocean-text-muted)]" data-testid="orgs-count">
        Tổng số: {filtered.length} / {orgs.length} cơ sở
        {query.trim() ? ` — khớp từ khóa “${query.trim()}”` : ''}
      </p>

      <div data-testid="orgs-table" tabIndex={0} role="region" aria-label="Danh sách cơ sở y tế, cuộn ngang để xem thêm cột" className="his-crud-table his-crud-scroll max-w-full overflow-x-auto rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-white focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
        <AppTable
          caption="Danh sách cơ sở y tế"
          columns={[
            { key: 'name', header: 'Tên cơ sở', render: (r: Org) => <span className="min-w-0 break-words [overflow-wrap:anywhere]">{r.name || '(chưa đặt tên)'}</span> },
            {
              key: 'detail',
              header: 'Chi tiết',
              render: (r: Org) => (
                <button
                  type="button"
                  data-testid="org-detail-btn"
                  aria-label={`Xem chi tiết cơ sở ${r.name || '(chưa đặt tên)'}`}
                  aria-expanded={selected !== null && selected === r}
                  aria-controls="org-detail-panel"
                  onClick={(e) => { detailTriggerRef.current = e.currentTarget; setSelectedIdx((orgs ?? []).indexOf(r)); }}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[var(--his-control-border)] bg-white px-3 text-sm font-semibold text-[var(--his-ocean-header)] transition hover:bg-[var(--his-ocean-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)]"
                >
                  Xem
                </button>
              ),
            },
          ]}
          rows={filtered}
          getRowKey={(r: Org) => r.organizeId || r.name}
          emptyTitle={orgs.length === 0 ? 'Chưa có cơ sở nào' : 'Không tìm thấy cơ sở nào'}
          emptyDescription={
            orgs.length === 0
              ? 'Danh sách đã tải thành công nhưng chưa có cơ sở nào.'
              : 'Thử từ khóa khác hoặc bấm Xóa từ khóa để xem toàn bộ danh sách.'
          }
        />
      </div>

      {selected ? (
        <section
          id="org-detail-panel"
          aria-labelledby="org-detail-title"
          className="mt-6 min-w-0 rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-4 shadow-[0_4px_14px_rgb(7_59_92/0.08)]"
          data-testid="org-detail"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 id="org-detail-title" className="min-w-0 break-words text-lg font-semibold text-[var(--his-ocean-deep)]">{selected.name || '(chưa đặt tên)'}</h2>
            <button
              type="button"
              aria-label={`Đóng chi tiết cơ sở ${selected.name || '(chưa đặt tên)'}`}
              onClick={() => { setSelectedIdx(null); if (detailTriggerRef.current?.isConnected) detailTriggerRef.current.focus(); else searchRef.current?.focus(); }}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-[var(--his-control-border)] bg-white px-3 text-sm font-semibold text-[var(--his-ocean-header)] transition hover:bg-[var(--his-ocean-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)]"
            >
              Đóng chi tiết
            </button>
          </div>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-[var(--his-ocean-text-muted)]">Tên cơ sở</dt>
              <dd className="min-w-0 break-words text-[var(--his-ocean-text)]">{selected.name || '(chưa đặt tên)'}</dd>
            </div>
          </dl>
          <p className="mt-3 text-sm text-[var(--his-ocean-text-muted)]">
            Hệ thống gốc chỉ trả tên cơ sở ở phần đọc này; địa chỉ/điện thoại/loại cơ sở không có trong dữ liệu trả về nên
            không hiển thị. Chọn/chuyển cơ sở và thêm/sửa cơ sở chưa mở (xem lưu ý trên trang).
          </p>
        </section>
      ) : null}
    </div>
  );
}
