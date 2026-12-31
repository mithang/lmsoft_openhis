'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { errorText } from '@/lib/identity-text';
import { AppTable } from '@his-next/ui-web';
import { mau3EmptyTableCls } from '@/components/Mau3States';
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
  // Vòng 95 S3 a11y (residual vòng 94 ở cặp song sinh
  // SystemAppsClient): parser chỉ chặn trùng organizeId
  // không trống nên nhiều dòng organizeId='' + name=''
  // cùng hợp lệ, nhưng khóa dòng cũ `organizeId || name`
  // thành '' trùng nhau (React tái dùng sai DOM,
  // aria-expanded/tiêu điểm nút Xem gắn nhầm dòng), hai
  // dòng trùng tên cũng trùng khóa, data-testid nút Xem
  // hằng số mọi dòng và tên truy cập nút Xem/Đóng của
  // mọi dòng chưa đặt tên giống hệt nhau. Nay dòng không
  // mã khóa/testid kèm chỉ số như vòng 94, dòng chưa đặt
  // tên phân biệt bằng vị trí dòng trong danh sách gốc
  // (không bịa tên, không hiện GUID organizeId dot-1410);
  // dòng có tên giữ nguyên nhãn cũ.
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
      if (!isFocusableTarget(retryRef.current)) focusMain();
      else retryRef.current?.focus();
    } else if (orgs) {
      retryFocusRef.current = false;
      if (!isFocusableTarget(searchRef.current)) focusMain();
      else searchRef.current?.focus();
    } else {
      if (!isFocusableTarget(loadingRef.current)) focusMain();
      else loadingRef.current?.focus();
    }
  }, [error, orgs]);

  const filtered = useMemo(() => filterOrgs(orgs ?? [], query), [orgs, query]);
  const selected = selectedIdx !== null ? (orgs ?? [])[selectedIdx] ?? null : null;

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
      <div data-testid="orgs-error" className="w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-4 text-left text-sm font-bold forced-colors:border-l-[Highlight] leading-relaxed text-red-800 shadow-none [overflow-wrap:anywhere] [&_[role=alert]]:!border-l-0 [&_[role=alert]]:!pl-0">
        <p role="alert">{error}</p>
        <button type="button" ref={retryRef} data-testid="orgs-retry" onClick={() => { retryFocusRef.current = true; setReloadSeq((n) => n + 1); }} className="mt-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-3 py-2 text-sm font-semibold text-[#003087] transition hover:bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:forced-colors:outline-[Highlight]">
          Thử tải lại danh sách
        </button>
      </div>
    );
  }
  // Vòng 86 S3 a11y: hộp tải nhận tiêu điểm chương trình khi thử tải lại thêm lớp kiểu viền solid ở nhánh focus: — lớp độ dày/màu sẵn có không tự vẽ viền khi không phải focus-visible, kể cả forced-colors.
  if (!orgs)
    return (
      <p ref={loadingRef} tabIndex={-1} data-testid="orgs-loading" role="status" aria-live="polite" className="flex min-h-[96px] w-full min-w-0 max-w-none items-center gap-3 rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white px-4 py-4 text-left text-sm font-medium text-[#003087] shadow-none focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight] focus:outline">
        <span aria-hidden="true" className="his-crud-spinner shrink-0" />
        {/* Chữ trong span tối: màu chữ của hộp là #003087 để vạch trái globals.css (currentColor) đúng một xanh. */}
        <span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Đang tải dữ liệu…</span>
      </p>
    );

  return (
    <div className="w-full min-w-0 max-w-none bg-white text-left">
      <div className="mb-4 flex w-full min-w-0 max-w-none flex-wrap items-end gap-2 bg-white text-left">
        <label className="flex min-w-0 flex-1 basis-64 flex-col gap-1 text-sm font-semibold text-[#212b32]">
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
            className="his-input min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white px-3 text-base text-[#212b32] outline-none placeholder:text-[#4c6272] forced-colors:placeholder:text-[GrayText] focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]"
          />
        </label>
        {query.trim() ? (
          <button
            type="button"
            data-testid="orgs-clear-search"
            aria-label="Xóa từ khóa tìm kiếm cơ sở"
            onClick={() => { setQuery(''); if (!isFocusableTarget(searchRef.current)) focusMain(); else searchRef.current?.focus(); }}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-sm border border-[#768692] bg-white px-3 text-sm font-semibold text-[#212b32] transition hover:bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:forced-colors:outline-[Highlight]"
          >
            Xóa từ khóa
          </button>
        ) : null}
      </div>

      <p role="status" aria-live="polite" className="mb-2 w-full min-w-0 max-w-none bg-white text-left text-sm font-medium text-[#4c6272]" data-testid="orgs-count">
        Tổng số: {filtered.length} / {orgs.length} cơ sở
        {query.trim() ? ` — khớp từ khóa “${query.trim()}”` : ''}
      </p>

      {/* Vòng 50 S2 mẫu 3: bảng trắng một viền, đầu bảng xám nhạt #f0f4f5 chữ tối, bỏ khung slate bo góc của AppTable dùng chung lồng trong khung ngoài (hai viền) như lưới BaseCrud/ChargeFee/ServerPaged; không đổi dữ liệu, nhãn truy cập hay data-testid. */}
      <div data-testid="orgs-table" tabIndex={0} role="region" aria-label="Danh sách cơ sở y tế, cuộn ngang để xem thêm cột" className={`his-crud-table his-crud-scroll min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#d8dde0] bg-white text-left focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] w-full shadow-none [&_table]:w-full [&_table]:!bg-white [&_thead_th]:!bg-[#f0f4f5] [&_thead_th]:![background-image:none] [&_thead_th]:!text-[#212b32] [&_thead_th]:!border-b [&_thead_th]:!border-[#d8dde0] [&_tbody_tr]:!bg-white [&_tbody_tr:hover]:!bg-[#f0f4f5] [&_tbody_tr:focus-within_td]:!bg-[#f0f4f5] [&_tbody_td]:!border-b [&_tbody_td]:!border-[#e5e9ec] [&_tbody_td]:!text-[#212b32] [&>div]:!rounded-none [&>div]:!border-0 focus-visible:forced-colors:outline-[Highlight] ${mau3EmptyTableCls}`}>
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
                  data-testid={r.organizeId ? `org-detail-btn-${r.organizeId}` : `org-detail-btn-chua-co-ma-${(orgs ?? []).indexOf(r)}`}
                  aria-label={r.name ? `Xem chi tiết cơ sở ${r.name}` : `Xem chi tiết cơ sở (chưa đặt tên) — dòng ${(orgs ?? []).indexOf(r) + 1} trong danh sách cơ sở`}
                  aria-expanded={selected !== null && selected === r}
                  aria-controls={selected !== null && selected === r ? 'org-detail-panel' : undefined}
                  onClick={(e) => { detailTriggerRef.current = e.currentTarget; const idx = (orgs ?? []).indexOf(r); setSelectedIdx((prev) => (prev === idx ? null : idx)); }}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-3 text-sm font-semibold text-[#212b32] transition hover:bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:forced-colors:outline-[Highlight]"
                >
                  Xem
                </button>
              ),
            },
          ]}
          rows={filtered}
          getRowKey={(r: Org) => r.organizeId || `chua-co-ma-${(orgs ?? []).indexOf(r)}`}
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
          className="mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white p-4 forced-colors:border-l-[Highlight] text-left shadow-none sm:p-5"
          data-testid="org-detail"
        >
          <div className="flex w-full min-w-0 max-w-none flex-col items-start gap-2 bg-white text-left">
            <h2 id="org-detail-title" className="min-w-0 break-words text-lg font-semibold text-[#212b32]">{selected.name || `(chưa đặt tên) — dòng ${(selectedIdx ?? 0) + 1} trong danh sách cơ sở`}</h2>
            <button
              type="button"
              aria-label={selected.name ? `Đóng chi tiết cơ sở ${selected.name}` : `Đóng chi tiết cơ sở (chưa đặt tên) — dòng ${(selectedIdx ?? 0) + 1} trong danh sách cơ sở`}
              onClick={() => { setSelectedIdx(null); if (detailTriggerRef.current && (getComputedStyle(detailTriggerRef.current).visibility === 'hidden' || getComputedStyle(detailTriggerRef.current).visibility === 'collapse' || detailTriggerRef.current.getClientRects().length === 0 || detailTriggerRef.current.closest('[inert],[aria-hidden="true"]'))) detailTriggerRef.current = null; if (!detailTriggerRef.current && !isFocusableTarget(searchRef.current)) focusMain(); else if (detailTriggerRef.current?.isConnected) detailTriggerRef.current.focus(); else searchRef.current?.focus(); }}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-sm border border-[#768692] bg-white px-3 text-sm font-semibold text-[#212b32] transition hover:bg-[#f0f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:forced-colors:outline-[Highlight]"
            >
              Đóng chi tiết
            </button>
          </div>
          <dl className="mt-3 grid w-full min-w-0 max-w-none grid-cols-1 gap-x-6 gap-y-2 bg-white text-left text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-[#4c6272]">Tên cơ sở</dt>
              <dd className="min-w-0 break-words text-[#212b32]">{selected.name || '(chưa đặt tên)'}</dd>
            </div>
          </dl>
          <p className="mt-3 w-full min-w-0 max-w-none bg-white text-left text-sm text-[#4c6272]">
            Hệ thống gốc chỉ trả tên cơ sở ở phần đọc này; địa chỉ/điện thoại/loại cơ sở không có trong dữ liệu trả về nên
            không hiển thị. Chọn/chuyển cơ sở và thêm/sửa cơ sở chưa mở (xem lưu ý trên trang).
          </p>
        </section>
      ) : null}
    </div>
  );
}
