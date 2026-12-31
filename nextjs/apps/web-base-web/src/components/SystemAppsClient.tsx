'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { errorText } from '@/lib/identity-text';
import { AppTable } from '@his-next/ui-web';
import { mau3EmptyTableCls } from '@/components/Mau3States';
import { authTypeLabel, filterRegApps, regAppRowsState, type RegApp } from '@/lib/reg-apps';

/**
 * Bảng ứng dụng hệ thống chỉ-đọc — dot-123 #135 (mẫu SSO AppsClient dot-53,
 * rút gọn: không link trang chi tiết SSO). Dữ liệu qua BFF
 * GET /api/applications; tìm kiếm + chi tiết inline phía client (12 dòng).
 * Không nút thêm/sửa/xóa — ghi chờ quyết #1. dot-1410: nhãn 'bản gốc'
 * (quét sót) -> 'Mã ứng dụng' (appId là mã nghiệp vụ giữ nguyên), ẩn
 * authId GUID thô, Host -> 'Địa chỉ máy chủ'.
 */
// Vòng 87 S3 a11y: ô trống hiện dấu gạch cho mắt nhưng trình
// đọc màn hình đọc rõ "Chưa có…" (mẫu vòng 45/85 S3) thay vì
// ô rỗng/dấu câu bị bỏ qua; chữ thật giữ nguyên.
function EmptyCellText({ text, srText }: { text: string; srText: string }) {
  if (text === '—' || text === '') {
    return (
      <>
        <span aria-hidden="true">—</span>
        <span className="sr-only">{srText}</span>
      </>
    );
  }
  return <>{text}</>;
}

export function SystemAppsClient() {
  const [apps, setApps] = useState<RegApp[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  // dot-3397: thử tải lại tại chỗ khi lỗi.
  const [reloadSeq, setReloadSeq] = useState(0);
  // Vòng 94 S3 a11y (residual vòng 93): chọn chi tiết theo
  // chỉ số dòng như OrgsClient, không khóa theo appId —
  // parser cho phép appId rỗng, trước đây bấm Xem dòng rỗng
  // mã đặt selectedId='' rồi bị coi là chưa chọn nên panel
  // không bao giờ mở dù nút hứa disclosure; nhiều dòng rỗng
  // mã còn trùng khóa chọn. Chi tiết dòng có thật độc lập
  // với appId nên mở panel trung thực (mã rỗng vẫn hiện dấu
  // gạch + sr-only vòng 93), không vô hiệu hóa nút.
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  // Vòng 66 S3 a11y: nút Xem là nút mở/đóng (disclosure,
  // aria-expanded) nên bấm lại chính dòng đang mở phải đóng
  // panel — trước đây bấm lại vẫn giữ nguyên panel trong khi
  // aria-expanded=true hứa hẹn trạng thái đóng/mở hai chiều,
  // người dùng bàn phím/trình đọc màn hình chỉ đóng được bằng
  // nút Đóng ở panel phía dưới bảng. Đóng bằng chính nút Xem
  // thì tiêu điểm ở nguyên nút đó, aria-expanded về false.
  // Viền tiêu điểm màu tác giả #003087 trong tệp này cũng ép
  // về Highlight hệ thống ở forced-colors như vòng 64/65 S3.
  // Vòng 73 S3 a11y: vạch trái hộp lỗi/tải/panel chi tiết
  // lấy Highlight, placeholder ô tìm kiếm lấy GrayText ở
  // forced-colors; đóng chi tiết chỉ trả tiêu điểm về nút
  // Xem khi nút còn nhận được (không ẩn/inert/aria-hidden),
  // không thì lùi về ô tìm kiếm thay vì rơi về đầu trang.
  // Vòng 20 S4 a11y: giữ tiêu điểm bàn phím khi nút đang giữ tiêu
  // điểm bị gỡ khỏi DOM (xóa từ khóa, đóng chi tiết, thử tải lại) —
  // không để tiêu điểm rơi về đầu trang.
  const searchRef = useRef<HTMLInputElement>(null);
  const detailTriggerRef = useRef<HTMLButtonElement | null>(null);
  const loadingRef = useRef<HTMLParagraphElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const retryFocusRef = useRef(false);

  // Vòng 81 S3 a11y: tiền kiểm đích trả tiêu điểm như
  // BaseCrudClient vòng 77/vòng 80 — đích còn trong DOM nhưng
  // ẩn (visibility hidden/collapse, display:none) hoặc trong
  // cây inert/aria-hidden thì focus() lặng lẽ thất bại/đưa
  // tiêu điểm vào cây aria-hidden, tiêu điểm rơi về đầu
  // trang; không dùng được thì lùi main tabIndex -1.
  function isFocusableTarget(el: HTMLElement | null | undefined): el is HTMLElement {
    if (!el?.isConnected) return false;
    const style = getComputedStyle(el);
    if (style.visibility === 'hidden' || style.visibility === 'collapse' || style.display === 'none') return false;
    if (el.closest('[inert],[aria-hidden="true"]')) return false;
    return true;
  }
  function focusMain() {
    document.querySelector<HTMLElement>('main[tabindex="-1"]')?.focus();
  }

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
      if (!isFocusableTarget(retryRef.current)) focusMain();
      else retryRef.current?.focus();
    } else if (apps) {
      retryFocusRef.current = false;
      if (!isFocusableTarget(searchRef.current)) focusMain();
      else searchRef.current?.focus();
    } else {
      if (!isFocusableTarget(loadingRef.current)) focusMain();
      else loadingRef.current?.focus();
    }
  }, [error, apps]);

  const filtered = useMemo(() => filterRegApps(apps ?? [], query), [apps, query]);
  const selected = selectedIdx !== null ? (apps ?? [])[selectedIdx] ?? null : null;

  // Vòng 51 S3 a11y: role="alert" chỉ bọc câu chữ lỗi, nút thử tải lại nằm ngoài vùng live assertive.
  // Vòng 57 S2 mẫu 3: hộp lỗi trắng trải hết chiều ngang, vạch trái đỏ như
  // Mau3ErrorState; vạch globals.css gắn cho [role='alert'] trong hộp được
  // gỡ bằng variant trên hộp ngoài để không thành vạch đỏ thứ hai lồng nhau.
  // Vòng 69 S2 mẫu 3: hộp lỗi/tải/chi tiết, khung gốc, hàng tìm
  // kiếm, dòng đếm và khung bảng khai tường minh trắng trải hết
  // chiều ngang, căn trái; khung bảng bỏ max-w-full mâu thuẫn
  // với w-full. Xám #f0f4f5 còn lại chỉ ở đầu bảng/di chuột
  // đúng mẫu 3 vòng 50/65, không nền xám tĩnh phủ khối.
  // Trạng thái tải cũng thành hộp trắng vạch trái một xanh #003087 như
  // Mau3LoadingState (trước là dòng chữ xám trần) — giữ nguyên chữ,
  // data-testid, ref/tiêu điểm và nút thử lại.
  if (error) {
    return (
      <div data-testid="apps-error" className="w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-4 text-left text-sm font-bold forced-colors:border-l-[Highlight] leading-relaxed text-red-800 shadow-none [overflow-wrap:anywhere] [&_[role=alert]]:!border-l-0 [&_[role=alert]]:!pl-0">
        <p role="alert">{error}</p>
        <button type="button" ref={retryRef} data-testid="apps-retry" onClick={() => { retryFocusRef.current = true; setReloadSeq((n) => n + 1); }} className="mt-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-3 py-2 text-sm font-semibold text-[#003087] transition hover:bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:forced-colors:outline-[Highlight]">
          Thử tải lại danh sách
        </button>
      </div>
    );
  }
  // Vòng 86 S3 a11y: hộp tải nhận tiêu điểm chương trình khi thử tải lại thêm lớp kiểu viền solid ở nhánh focus: — lớp độ dày/màu sẵn có không tự vẽ viền khi không phải focus-visible, kể cả forced-colors.
  if (!apps)
    return (
      <p ref={loadingRef} tabIndex={-1} data-testid="apps-loading" role="status" aria-live="polite" className="flex min-h-[96px] w-full min-w-0 max-w-none items-center gap-3 rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-left text-sm font-medium text-[#003087] shadow-none focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight] focus:outline">
        <span aria-hidden="true" className="his-crud-spinner shrink-0" />
        {/* Chữ trong span tối: màu chữ của hộp là #003087 để vạch trái globals.css (currentColor) đúng một xanh. */}
        <span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Đang tải dữ liệu…</span>
      </p>
    );

  return (
    <div className="w-full min-w-0 max-w-none bg-white text-left">
      <div className="mb-4 flex w-full min-w-0 max-w-none flex-wrap items-end gap-2 bg-white text-left">
        <label className="flex min-w-0 flex-1 basis-64 flex-col gap-1 text-sm font-semibold text-[#212b32]">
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
            className="his-input min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white px-3 text-base text-[#212b32] outline-none placeholder:text-[#4c6272] forced-colors:placeholder:text-[GrayText] focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
          />
        </label>
        {query.trim() ? (
          <button
            type="button"
            data-testid="apps-clear-search"
            aria-label="Xóa từ khóa tìm kiếm ứng dụng"
            onClick={() => { setQuery(''); if (!isFocusableTarget(searchRef.current)) focusMain(); else searchRef.current?.focus(); }}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-sm border border-[#768692] bg-white px-3 text-sm font-semibold text-[#212b32] transition hover:bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:forced-colors:outline-[Highlight]"
          >
            Xóa từ khóa
          </button>
        ) : null}
      </div>

      <p role="status" aria-live="polite" className="mb-2 w-full min-w-0 max-w-none bg-white text-left text-sm font-medium text-[#4c6272]" data-testid="apps-count">
        Tổng số: {filtered.length} / {apps.length} ứng dụng
        {query.trim() ? ` — khớp từ khóa “${query.trim()}”` : ''}
      </p>

      {/* Vòng 50 S2 mẫu 3: bảng trắng một viền, đầu bảng xám nhạt #f0f4f5 chữ tối, bỏ khung slate bo góc của AppTable dùng chung lồng trong khung ngoài (hai viền) như lưới BaseCrud/ChargeFee/ServerPaged; không đổi dữ liệu, nhãn truy cập hay data-testid. */}
      <div data-testid="apps-table" tabIndex={0} role="region" aria-label="Danh sách ứng dụng hệ thống, cuộn ngang để xem thêm cột" className={`his-crud-table his-crud-scroll min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#d8dde0] bg-white text-left focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] w-full shadow-none [&_table]:w-full [&_table]:!bg-white [&_thead_th]:!bg-[#f0f4f5] [&_thead_th]:![background-image:none] [&_thead_th]:!text-[#212b32] [&_thead_th]:!border-b [&_thead_th]:!border-[#d8dde0] [&_tbody_tr]:!bg-white [&_tbody_tr:hover]:!bg-[#f0f4f5] [&_tbody_tr:focus-within_td]:!bg-[#f0f4f5] [&_tbody_td]:!border-b [&_tbody_td]:!border-[#e5e9ec] [&_tbody_td]:!text-[#212b32] [&>div]:!rounded-none [&>div]:!border-0 focus-visible:forced-colors:outline-[Highlight] ${mau3EmptyTableCls}`}>
        <AppTable
          caption="Danh sách ứng dụng hệ thống đã đăng ký"
          columns={[
            // Vòng 99 S3 a11y (residual vòng 98): nhiều dòng
            // appName + appId cùng rỗng vẫn hợp lệ (parser chỉ
            // chặn trùng mã không trống) nên ô tên, nút Xem/Đóng
            // và tiêu đề panel của chúng giống hệt nhau; phân
            // biệt bằng vị trí dòng trong danh sách gốc như
            // OrgsClient vòng 95, không bịa tên/mã. Dòng có tên
            // hoặc có mã (mã không trống đã duy nhất) giữ nguyên.
            { key: 'appName', header: 'Tên ứng dụng', render: (r: RegApp) => <span className="min-w-0 break-words [overflow-wrap:anywhere]">{r.appName || '(chưa đặt tên)'}{!r.appName && !r.appId ? <span> — dòng {(apps ?? []).indexOf(r) + 1} trong danh sách ứng dụng</span> : null}</span> },
            {
              key: 'appId',
              header: 'Mã ứng dụng',
              // Vòng 93 S3 a11y: mã ứng dụng rỗng (parser cho phép)
              // trước đây là ô trắng trơn; dấu gạch aria-hidden kèm
              // sr-only nêu rõ thiếu gì như tên miền/máy chủ vòng 87.
              render: (r: RegApp) => <span className="break-all font-mono text-sm">{r.appId}{!r.appId ? <><span aria-hidden="true">—</span><span className="sr-only">Chưa có mã ứng dụng</span></> : null}</span>,
            },
            { key: 'authType', header: 'Loại', render: (r: RegApp) => authTypeLabel(r.authType) },
            { key: 'domain', header: 'Tên miền', render: (r: RegApp) => <EmptyCellText text={r.domain || '—'} srText="Chưa có tên miền" /> },
            { key: 'zt', header: 'Trạng thái', render: () => 'Đang hoạt động' },
            {
              key: 'detail',
              header: 'Chi tiết',
              render: (r: RegApp) => (
                <button
                  type="button"
                  data-testid={r.appId ? `app-detail-btn-${r.appId}` : `app-detail-btn-chua-co-ma-${(apps ?? []).indexOf(r)}`}
                  aria-label={r.appName || r.appId ? `Xem chi tiết ứng dụng ${r.appName || r.appId}` : `Xem chi tiết ứng dụng (chưa đặt tên) — dòng ${(apps ?? []).indexOf(r) + 1} trong danh sách ứng dụng`}
                  aria-expanded={selected !== null && selected === r}
                  aria-controls={selected !== null && selected === r ? 'app-detail-panel' : undefined}
                  onClick={(e) => { detailTriggerRef.current = e.currentTarget; const idx = (apps ?? []).indexOf(r); setSelectedIdx((prev) => (prev === idx ? null : idx)); }}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-3 text-sm font-semibold text-[#212b32] transition hover:bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:forced-colors:outline-[Highlight]"
                >
                  Xem
                </button>
              ),
            },
          ]}
          rows={filtered}
          getRowKey={(r: RegApp) => r.appId || r.authId || `chua-co-ma-${(apps ?? []).indexOf(r)}`}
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
          className="mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white p-4 forced-colors:border-l-[Highlight] text-left shadow-none sm:p-5"
          data-testid="app-detail"
        >
          <div className="flex w-full min-w-0 max-w-none flex-col items-start gap-2 bg-white text-left">
            <h2 id="app-detail-title" className="min-w-0 break-words text-lg font-semibold text-[#212b32]">{selected.appName || (selected.appId ? '(chưa đặt tên)' : `(chưa đặt tên) — dòng ${(selectedIdx ?? 0) + 1} trong danh sách ứng dụng`)}</h2>
            <button
              type="button"
              aria-label={selected.appName || selected.appId ? `Đóng chi tiết ứng dụng ${selected.appName || selected.appId}` : `Đóng chi tiết ứng dụng (chưa đặt tên) — dòng ${(selectedIdx ?? 0) + 1} trong danh sách ứng dụng`}
              onClick={() => { setSelectedIdx(null); if (detailTriggerRef.current && (getComputedStyle(detailTriggerRef.current).visibility === 'hidden' || getComputedStyle(detailTriggerRef.current).visibility === 'collapse' || detailTriggerRef.current.getClientRects().length === 0 || detailTriggerRef.current.closest('[inert],[aria-hidden="true"]'))) detailTriggerRef.current = null; if (!detailTriggerRef.current && !isFocusableTarget(searchRef.current)) focusMain(); else if (detailTriggerRef.current?.isConnected) detailTriggerRef.current.focus(); else searchRef.current?.focus(); }}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-sm border border-[#768692] bg-white px-3 text-sm font-semibold text-[#212b32] transition hover:bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:forced-colors:outline-[Highlight]"
            >
              Đóng chi tiết
            </button>
          </div>
          <dl className="mt-3 grid w-full min-w-0 max-w-none grid-cols-1 gap-x-6 gap-y-2 bg-white text-left text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-[#4c6272]">Mã ứng dụng</dt>
              {/* Vòng 93 S3 a11y: mã ứng dụng rỗng ở chi tiết cũng
                  có dấu gạch + sr-only như ô bảng, không để trống. */}
              <dd className="break-all font-mono text-sm text-[#212b32]">{selected.appId}{!selected.appId ? <><span aria-hidden="true">—</span><span className="sr-only">Chưa có mã ứng dụng</span></> : null}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#4c6272]">Tên ứng dụng</dt>
              <dd className="min-w-0 break-words text-[#212b32]">{selected.appName || '(chưa đặt tên)'}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#4c6272]">Loại cấp quyền</dt>
              <dd className="min-w-0 break-words text-[#212b32]">
                {authTypeLabel(selected.authType)}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[#4c6272]">Trạng thái</dt>
              <dd className="min-w-0 break-words text-[#212b32]">Đang hoạt động (chỉ liệt kê ứng dụng đang hoạt động)</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#4c6272]">Tên miền</dt>
              <dd className="break-all text-[#212b32]"><EmptyCellText text={selected.domain || '—'} srText="Chưa có tên miền" /></dd>
            </div>
            <div>
              <dt className="font-semibold text-[#4c6272]">Địa chỉ máy chủ</dt>
              <dd className="break-all text-[#212b32]"><EmptyCellText text={selected.host || '—'} srText="Chưa có địa chỉ máy chủ" /></dd>
            </div>
          </dl>
        </section>
      ) : null}
    </div>
  );
}
