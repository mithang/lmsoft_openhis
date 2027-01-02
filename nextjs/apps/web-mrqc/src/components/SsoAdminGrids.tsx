'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppTable, LoadingState } from '@his-next/ui-web';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import type { RoleRow, SsoAdminGrid, SysLogRow } from '@/lib/sso-admin';
import { uniqueRowKey } from '@/lib/code-match';
import { ssoAdminGridState } from '@/lib/sso-admin-grid';

/**
 * Lưới nhật ký hệ thống + vai trò chỉ-đọc (dot-162) qua BFF /api/sso-admin
 * (BaseAPI api/ssoadmin GetSysLogGridJson/GetRoleGridJson, danh tính từ
 * session server-side). Tìm theo từ khóa + phân trang server-side; lỗi/rỗng
 * hiển thị trung thực, không dữ liệu giả. dot-1592: khi đang tải lại, lưới
 * cũ được ghi rõ là kết quả lần tải trước (không trình bày như điều kiện
 * hiện tại); rỗng phân biệt có/không từ khóa đã tìm; biểu mẫu luôn hiện để
 * sửa điều kiện khi lỗi; phản hồi về muộn không ghi đè lần yêu cầu mới.
 * dot-1624: nhãn đếm/rỗng gắn từ khóa ĐÃ tải thành công (loadedApplied)
 * — trước đây từ khóa mới gắn ngay vào số của lưới cũ khi đang tải lại.
 */

const inputCls =
  'min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';
const btnCls =
  // MRQC r17 S3: nút Tìm kiếm dùng aria-disabled (không disabled
  // thật) như mọi nút gửi anh em — lớp mờ/con trỏ theo
  // aria-disabled thay lớp chết theo thuộc tính disabled thật.
  'inline-flex min-h-[44px] min-w-[44px] max-w-full items-center justify-center break-words [overflow-wrap:anywhere] rounded-md bg-[#003087] px-4 py-2 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] aria-disabled:cursor-not-allowed aria-disabled:opacity-50';
const ghostCls =
  // MRQC r10 S3: nút Trước/Sau đích ngang 44px; trạng thái khóa dùng
  // aria-disabled (không disabled) để focus không rơi về body khi
  // đang tải/tới trang biên — lớp mờ theo aria-disabled.
  'inline-flex min-h-[44px] min-w-[44px] max-w-full items-center justify-center break-words [overflow-wrap:anywhere] rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] aria-disabled:cursor-not-allowed aria-disabled:opacity-50';
const PAGE_ROWS = 20;

function text(v: unknown): string {
  // dot-1860: giá trị toàn khoảng trắng (cột char đệm) hiện '—', không hiện trắng.
  // dot-2047: object/bool như fmt anh em (không '[object Object]'/'true').
  if (v === null || v === undefined) return '—';
  // dot-2057: cột tên/mã/điểm/trạng thái mã hóa ở đây không có nhãn
  // bool/object — sai kiểu thành '—' như formatCellValue dùng chung,
  // không hiện JSON thô/Có-Không dưới nhãn không khớp.
  if (typeof v === 'boolean' || typeof v === 'object') return '—';
  if (typeof v === 'number' && !Number.isFinite(v)) return '—';
  if (typeof v === 'string' && /^[+-]?(Infinity|NaN)$/.test(v.trim())) return '—';
  return String(v).trim() === '' ? '—' : String(v);
}

// MRQC r59 S2: ô bảng qua nameLabel — rỗng/toàn khoảng
// trắng/sai kiểu hiện fallback tiếng Việt có dấu thay "—"
// trần, giá trị thật đệm khoảng trắng (cột char) trim trước
// khi hiện, như TinNhanClient/ChamDiem/HangMuc r53–58; mã
// trạng thái vai trò lạ vẫn giữ nguyên mã đã trim.
// MRQC r65 S2: gạch trần "-" (kể cả đệm " - ") cũng là
// placeholder như vòng 64 chốt ở BlockedPanel/HangMucTypes —
// trước đây hiện nguyên gạch thay fallback có dấu.
function nameLabel(v: unknown, fallback: string): string {
  const value = text(v).trim();
  return value === '—' || value === '-' ? fallback : value;
}

// MRQC r27 S3: ô trống dấu gạch trần bị trình đọc màn hình đọc là
// "gạch ngang" hoặc bỏ qua — hiện gạch cho mắt, chữ cho trình đọc,
// như cellValueNode của ManageBrowse (vòng 4).
// MRQC r37 S2: giá trị thật bọc span bẻ chuỗi liền như ManageBrowse
// vòng 29 — trước đây trả chuỗi thô vào AppTable (ô td dùng chung
// không có lớp bẻ chuỗi), tài khoản/mô tả chuỗi liền dài ép cột,
// đẩy cột còn lại ra ngoài màn mobile.
function cellValueNode(s: string) {
  return s === '—' ? (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">Không có dữ liệu</span>
    </>
  ) : (
    <span className="break-words [overflow-wrap:anywhere]">{s}</span>
  );
}

function useSsoGrid<T>(action: string) {
  const [grid, setGrid] = useState<SsoAdminGrid<T> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [applied, setApplied] = useState('');
  const [loadedApplied, setLoadedApplied] = useState('');
  const [page, setPage] = useState(1);
  const seqRef = useRef(0);
  // MRQC r27 S3: khóa tải trùng (nút Thử lại của ErrorState không
  // có aria-disabled) + đích focus khi khối lỗi/lưới tháo khỏi DOM.
  const loadingRef = useRef(false);
  const errorRef = useRef<HTMLDivElement | null>(null);
  const countRef = useRef<HTMLParagraphElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    const seq = ++seqRef.current;
    // MRQC r27 S3: không xóa lỗi lúc bắt đầu — khối lỗi kèm nút
    // Thử lại đang focus phải còn mounted suốt lúc thử lại, chỉ
    // xóa khi tải thành công (lỗi lại thì cập nhật chữ tại chỗ).
    setLoading(true);
    try {
      const r = await fetch('/api/sso-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, keyword: applied, page, rows: PAGE_ROWS }),
      });
      const json = (await r.json().catch(() => null)) as
        | { ok?: boolean; data?: SsoAdminGrid<T>; error?: string }
        | null;
      // dot-2132: envelope ok===true + chốt shape lưới (lọc dòng
      // rác, total/page/records nguyên an toàn) — trước đây chỉ
      // kiểm rows là mảng rồi setGrid trần, count âm-lẻ hiện thô.
      const gridState = r.ok && json?.ok === true ? ssoAdminGridState<T>(json.data, page) : null;
      if (!gridState) {
        // MRQC r75 S2: error gạch trần qua nameLabel như BllxTree vòng 74.
        throw new Error(nameLabel(json?.error, `Không tải được dữ liệu (HTTP ${r.status})`));
      }
      if (seq !== seqRef.current) return;
      // MRQC r27 S3: thử lại thành công thì khối lỗi biến mất —
      // focus đang ở nút Thử lại trong khối lỗi thì chuyển tới
      // dòng đếm kết quả thay vì rơi về body; tải bằng nút tìm
      // kiếm/phân trang không chuyển focus.
      const focusInError = errorRef.current?.contains(document.activeElement) ?? false;
      setGrid(gridState);
      setError(null);
      setLoadedApplied(applied);
      if (focusInError) requestAnimationFrame(() => countRef.current?.focus());
    } catch (e) {
      if (seq !== seqRef.current) return;
      // MRQC r27 S3: lỗi khi đang phân trang/tải lại làm lưới +
      // nút Trước/Sau tháo khỏi DOM — focus đang trong lưới thì
      // chuyển tới khối lỗi thay vì rơi về body.
      const focusInGrid = gridRef.current?.contains(document.activeElement) ?? false;
      setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      setGrid(null);
      if (focusInGrid) requestAnimationFrame(() => errorRef.current?.focus());
    } finally {
      if (seq === seqRef.current) { loadingRef.current = false; setLoading(false); }
    }
  }, [action, applied, page]);

  useEffect(() => { void load(); }, [load]);
  return { grid, error, loading, keyword, setKeyword, applied, loadedApplied, setApplied, page, setPage, load, errorRef, countRef, gridRef };
}

function GridChrome<T>({
  testId, searchLabel, searchPlaceholder, gridLabel, state, children,
}: {
  testId: string;
  searchLabel: string;
  searchPlaceholder: string;
  // MRQC r4 S3: tên lưới cho landmark phân trang/nút trang — hai lưới
  // cùng trang không còn trùng tên "Phân trang"/"Trước"/"Sau".
  gridLabel: string;
  state: ReturnType<typeof useSsoGrid<T>>;
  children: React.ReactNode;
}) {
  const { grid, error, loading, keyword, setKeyword, applied, loadedApplied, setApplied, page, setPage, load, errorRef, countRef, gridRef } = state;
  const keywordChanged = keyword.trim() !== applied;
  return (
    <div data-testid={testId}>
      <form
        role="search"
        aria-label={searchLabel}
        aria-busy={loading || undefined}
        className="mb-4 flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          // MRQC r17 S3: nút aria-disabled giữ focus khi đang tải —
          // chặn gửi trùng tại handler như biểu mẫu anh em (r14).
          if (loading) return;
          const kw = keyword.trim();
          // (dot-1608) Tìm lại đúng điều kiện/trang hiện tại vẫn phải tải lại,
          // nếu không nút bấm không có tác dụng vì state không đổi.
          if (kw === applied && page === 1) void load();
          else { setPage(1); setApplied(kw); }
        }}
      >
        {/* MRQC r32 S2: basis-56 thay bề ngang tối thiểu cứng tràn màn hẹp. */}
        <label className="flex min-w-0 grow basis-56 flex-col gap-1 text-sm font-medium text-slate-800">
          {searchLabel}
          <input
            type="search"
            name={`${testId}-keyword`}
            enterKeyHint="search"
            autoComplete="off"
            data-testid={`${testId}-search`}
            className={inputCls}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder={searchPlaceholder}
            // MRQC r63 S3: placeholder là chữ đang hiện — đưa vào
            // tên truy cập (Label in Name) để nói theo placeholder
            // vẫn khớp ô, như ManageBrowse vòng 48.
            aria-label={`${searchLabel} (${searchPlaceholder})`}
          />
        </label>
        {/* MRQC r71 S3: nút bị khóa khi đang tải trỏ aria-describedby
            tới vùng đang chứa lý do — thử lại sau lỗi câu lý do ở
            vùng status trong khối lỗi, còn lại ở dòng đếm; trước
            đây chỉ nghe "mờ" không biết lý do khóa (mẫu vòng 70). */}
        <button type="submit" className={btnCls} aria-disabled={loading || undefined} aria-busy={loading || undefined} aria-label={loading ? `Đang xử lý… tìm kiếm ${gridLabel}` : `Tìm kiếm ${gridLabel}`} aria-describedby={loading ? (error ? `${testId}-retry-status` : `${testId}-count-status`) : undefined}>{loading ? 'Đang xử lý…' : 'Tìm kiếm'}</button>
      </form>
      {/* MRQC r37 S3: vùng sống luôn mounted, trống sr-only —
          trước đây chỉ mount kèm nội dung khi sửa ô từ khóa nên
          trình đọc màn hình không thông báo tin cậy. */}
      <p className={keywordChanged ? 'mb-2 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600' : 'sr-only'} role="status">
        {keywordChanged
          ? `Từ khóa trên biểu mẫu đã thay đổi nhưng chưa được tìm; kết quả bên dưới vẫn thuộc lần tìm trước${applied ? ` với từ khóa “${applied}”` : ' (không lọc từ khóa)'}. Bấm Tìm kiếm để áp dụng.`
          : ''}
      </p>
      {/* MRQC r63 S3: khối lỗi tự vẽ luôn mounted (trống sr-only
          khi không lỗi) thay ErrorState dùng chung mount có điều
          kiện — role="alert" chèn kèm nội dung không thông báo
          tin cậy, nút Thử lại của ErrorState chỉ tên trơ, không
          aria-disabled/aria-busy (mẫu ManageBrowse vòng 33). Nút
          Thử lại nằm ngoài vùng sống, chỉ hiện khi có lỗi và còn
          mounted suốt lúc thử lại (lỗi không xóa lúc bắt đầu tải
          vòng 27); khi bận chữ hiện + tên truy cập sang "Đang xử
          lý…" kèm ngữ cảnh lưới (Label-in-Name, mẫu vòng 53/55). */}
      <div data-testid={`${testId}-error`} ref={errorRef} tabIndex={-1} className={error ? 'mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'}>
        <div className="flex flex-wrap items-center gap-2">
          <span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">
            {error ? `Không tải được dữ liệu: ${error} Danh sách trống ở đây không có nghĩa là chưa có dữ liệu; thử lại sẽ tải đúng từ khóa và trang của lần yêu cầu trước.` : ''}
          </span>
          {error ? (
            <button type="button" aria-label={loading ? `Đang xử lý… thử lại tải ${gridLabel}` : `Thử lại tải ${gridLabel}`} aria-disabled={loading || undefined} aria-busy={loading || undefined} aria-describedby={loading ? `${testId}-retry-status` : undefined} className={`min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-red-300 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]${loading ? ' cursor-not-allowed opacity-50' : ''}`}
              onClick={() => { if (!loading) void load(); }}>{loading ? 'Đang xử lý…' : 'Thử lại'}</button>
          ) : null}
        </div>
        {/* MRQC r47 S3 + r63 S3: vùng status luôn mounted trong
            khối lỗi luôn mounted, trống sr-only — chỉ hiện chữ
            khi thật sự có lỗi và đang thử lại, không thông báo
            "đang tải lại" khi tải lại lưới bình thường. */}
        {/* MRQC r71 S3: div bọc mang id lý do khóa cho nút Tìm
            kiếm/Thử lại aria-describedby lúc thử lại sau lỗi —
            thẻ p status cũ giữ nguyên văn. */}
        <div id={`${testId}-retry-status`}><p role="status" className={error && loading ? 'pb-4 text-center text-sm text-slate-600' : 'sr-only'}>
          {error && loading ? <>Đang tải lại {gridLabel}…</> : ''}
        </p></div>
      </div>
      {/* MRQC r63 S3: dòng đang tải lại + dòng đếm luôn mounted
          ngoài nhánh điều kiện lỗi/lưới, trống sr-only khi chưa
          có lưới/đang lỗi — trước đây tháo/mount lại mỗi lần đổi
          trạng thái nên chữ mới không thông báo tin cậy và đích
          focus dòng đếm vòng 27 phụ thuộc nhánh vẽ. MRQC r30 S3:
          aria-busy dòng đếm khi đang tải lại giữ nguyên. */}
      <p className={loading && grid && !error ? 'mb-2 text-sm text-slate-600' : 'sr-only'} role="status" data-testid={`${testId}-reloading`}>
        {loading && grid && !error ? 'Đang tải lại… Bảng bên dưới là kết quả của lần tải trước, chưa phải điều kiện đang yêu cầu.' : ''}
      </p>
      {/* MRQC r71 S3: dòng đếm mang id lý do khóa + câu "Đang tải…"
          sr-only ở lần tải đầu (trước đây trống suốt lúc đó nên
          nút Tìm kiếm bị khóa không nghe lý do). */}
      <p ref={countRef} tabIndex={-1} className={grid && !error ? 'mb-2 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} aria-busy={loading || undefined} role="status" data-testid={`${testId}-count`} id={`${testId}-count-status`}>
        {grid && !error ? (
          <>
            Tổng số: {grid.records} dòng · trang {grid.page}/{Math.max(1, grid.total)}
            {loadedApplied ? ` — khớp từ khóa đã tải “${loadedApplied}”` : ''}
            {loading ? ' — đang tải lại, số này là của lần tải trước' : ''}
          </>
        ) : loading && !grid && !error ? `Đang tải ${gridLabel}…` : ''}
      </p>
      {error ? null : !grid ? (
        <div data-testid={`${testId}-loading`}>
          <LoadingState label="Đang tải dữ liệu thật…" />
        </div>
      ) : (
        <div ref={gridRef} aria-busy={loading || undefined}>
          {children}
          <nav aria-label={`Phân trang ${gridLabel}`} className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700">
            {/* MRQC r71 S3: span bọc mang id lý do khóa biên trang
                cho nút Trước/Sau aria-describedby — span chữ cũ
                giữ nguyên văn. */}
            <span id={`${testId}-page-status`} className="min-w-0 max-w-full"><span className="min-w-0 break-words [overflow-wrap:anywhere]">Trang {grid.page} trên {Math.max(1, grid.total)}</span></span>
            <span className="flex gap-2">
              <button type="button" className={ghostCls} aria-disabled={loading || page <= 1 || undefined} aria-busy={loading || undefined} aria-label={page > 1 ? `Trước — trang trước ${gridLabel}, tới trang ${page - 1}` : `Trước — trang trước ${gridLabel}`} aria-describedby={loading ? `${testId}-count-status` : page <= 1 ? `${testId}-page-status` : undefined} onClick={() => { if (!loading && page > 1) setPage(page - 1); }}>Trước</button>
              <button type="button" className={ghostCls} aria-disabled={loading || page >= Math.max(1, grid.total) || undefined} aria-busy={loading || undefined} aria-label={page < Math.max(1, grid.total) ? `Sau — trang sau ${gridLabel}, tới trang ${page + 1}` : `Sau — trang sau ${gridLabel}`} aria-describedby={loading ? `${testId}-count-status` : page >= Math.max(1, grid.total) ? `${testId}-page-status` : undefined} onClick={() => { if (!loading && page < Math.max(1, grid.total)) setPage(page + 1); }}>Sau</button>
            </span>
          </nav>
        </div>
      )}
    </div>
  );
}

// (dot-1608) Trang vượt tổng (records > 0 nhưng trang này 0 dòng) không
// có nghĩa là chưa có dữ liệu/không khớp từ khóa.
function emptyProps(grid: SsoAdminGrid<unknown> | null, loadedApplied: string, noun: string) {
  if (grid && grid.records > 0 && grid.rows.length === 0) {
    return {
      emptyTitle: `Trang này không có ${noun} nào`,
      emptyDescription: `Điều kiện đã tìm có tổng ${grid.records} dòng nhưng trang ${grid.page} không có dòng nào. Quay lại trang trước để xem.`,
    };
  }
  return {
    emptyTitle: loadedApplied ? `Không tìm thấy ${noun} nào` : `Chưa có ${noun} nào`,
    emptyDescription: loadedApplied
      ? `Không có ${noun} nào khớp từ khóa đã tải “${loadedApplied}” trong dữ liệu trả về. Thử từ khóa khác.`
      : `Chưa có ${noun} nào trong dữ liệu trả về của tổ chức này.`,
  };
}

/** Nhật ký hệ thống Sys_Log (lọc keyword theo Account như lưới gốc). */
export function SysLogGrid() {
  const state = useSsoGrid<SysLogRow>('GetSysLogGridJson');
  return (
    <GridChrome
      testId="sys-log"
      searchLabel="Tìm theo tài khoản"
      searchPlaceholder="Ví dụ: 000000"
      gridLabel="nhật ký hệ thống"
      state={state}
    >
      <AppTable
        caption="Nhật ký hệ thống"
        columns={[
          // MRQC r65 S2: date đệm/gạch trần (" - ") truthy nên
          // formatCellValue trả nguyên đệm + gạch — qua nameLabel
          // như ô anh em, rỗng/gạch thành fallback có dấu.
          { key: 'date', header: 'Thời gian', render: (r: SysLogRow) => cellValueNode(nameLabel(r.date ? formatCellValue(r.date, 'date') : '—', '(không rõ thời gian)')) },
          { key: 'account', header: 'Tài khoản', render: (r: SysLogRow) => cellValueNode(nameLabel(r.account, '(không rõ tài khoản)')) },
          { key: 'nickName', header: 'Họ tên', render: (r: SysLogRow) => cellValueNode(nameLabel(r.nickName, '(không rõ họ tên)')) },
          { key: 'moduleName', header: 'Mô-đun', render: (r: SysLogRow) => cellValueNode(nameLabel(r.moduleName, '(không rõ mô-đun)')) },
          { key: 'type', header: 'Loại', render: (r: SysLogRow) => cellValueNode(nameLabel(r.type, '(không rõ loại)')) },
          { key: 'ip', header: 'Địa chỉ IP', render: (r: SysLogRow) => cellValueNode(nameLabel(r.ipAddress, '(không rõ địa chỉ IP)')) },
          { key: 'result', header: 'Kết quả', render: (r: SysLogRow) => cellValueNode(r.result === true ? 'Thành công' : r.result === false ? 'Thất bại' : '(không rõ kết quả)') },
          { key: 'desc', header: 'Mô tả', render: (r: SysLogRow) => cellValueNode(nameLabel(r.description, '(không rõ mô tả)')) },
        ]}
        rows={state.grid?.rows ?? []}
        // dot-1948: id normalize String(pick ?? '') nguyên văn đệm/trắng ('   ' truthy chặn fallback chỉ số)/trùng chung khóa — khóa trim + chỉ số, không giấu dòng trùng.
        getRowKey={(r: SysLogRow, i: number) => uniqueRowKey(r.id, i)}
        {...emptyProps(state.grid, state.loadedApplied, 'dòng nhật ký')}
      />
    </GridChrome>
  );
}

/** Vai trò hệ thống chỉ-đọc (thêm/sửa/xóa + gán quyền ở cổng SSO). */
export function RoleGrid() {
  const state = useSsoGrid<RoleRow>('GetRoleGridJson');
  return (
    <GridChrome
      testId="role-grid"
      searchLabel="Tìm vai trò (tên / mã)"
      searchPlaceholder="Ví dụ: Quản trị"
      gridLabel="danh sách vai trò hệ thống"
      state={state}
    >
      <AppTable
        caption="Danh sách vai trò hệ thống"
        columns={[
          { key: 'name', header: 'Tên vai trò', render: (r: RoleRow) => cellValueNode(nameLabel(r.name, '(không rõ tên vai trò)')) },
          { key: 'code', header: 'Mã', render: (r: RoleRow) => cellValueNode(nameLabel(r.code, '(không rõ mã vai trò)')) },
          { key: 'desc', header: 'Mô tả', render: (r: RoleRow) => cellValueNode(nameLabel(r.description, '(không rõ mô tả)')) },
          { key: 'px', header: 'Thứ tự', render: (r: RoleRow) => cellValueNode(nameLabel(r.px, '(không rõ thứ tự)')) },
          { key: 'zt', header: 'Trạng thái', render: (r: RoleRow) => cellValueNode(typeof r.zt === 'string' && r.zt.trim() === '1' ? 'Đang hoạt động' : typeof r.zt === 'string' && r.zt.trim() === '0' ? 'Ngừng' : nameLabel(r.zt, '(không rõ trạng thái)')) },
        ]}
        rows={state.grid?.rows ?? []}
        getRowKey={(r: RoleRow, i: number) => uniqueRowKey(r.id, i)}
        {...emptyProps(state.grid, state.loadedApplied, 'vai trò')}
      />
    </GridChrome>
  );
}
