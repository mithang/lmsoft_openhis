'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useRef, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { objectRows, trimmedCode, uniqueRowKey } from '@/lib/code-match';

type Row = Record<string, unknown>;

function fmt(v: unknown): string {
  // dot-1860: giá trị toàn khoảng trắng (cột char đệm) hiện '—', không hiện trắng.
  // dot-2047: object/array truoc day String(v) thanh '[object Object]' /
  // 'a,b' mo ho, bool thanh 'true'/'false' (mau String(reason)); nay nhu
  // formatCellValue cu: bool Co/Khong, object JSON (dot-2057 doi '—').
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
// khi hiện, như TinNhanClient/ChamDiem/HangMuc r53–58.
// MRQC r65 S2: gạch trần "-" (kể cả đệm " - ") cũng là
// placeholder như vòng 64 chốt ở BlockedPanel/HangMucTypes —
// trước đây hiện nguyên gạch thay fallback có dấu.
function nameLabel(v: unknown, fallback: string): string {
  const text = fmt(v).trim();
  return text === '—' || text === '-' ? fallback : text;
}

// MRQC r65 S2: tên khoa placeholder "—"/"-" vẫn "không trắng"
// nên firstNonBlank giữ nó, chặn mã khoa thật ở ks và ô hiện
// "(không rõ khoa)" dù có mã — bỏ qua placeholder/rỗng/sai kiểu
// để hiện mã khoa thật đã trim, cả hai không có mới fallback.
function deptLabel(r: Row): string {
  for (const v of [r.ksmc, r.ks]) {
    const label = nameLabel(v, '');
    if (label) return label;
  }
  return '(không rõ khoa)';
}

// MRQC r50 S2: ô trống "—" trần bị trình đọc màn hình đọc là dấu
// gạch hoặc bỏ qua — hiện gạch cho mắt, chữ cho trình đọc, như
// cellValueNode của ManageBrowse/TinNhanClient; giá trị thật bọc
// span bẻ chuỗi liền chống tràn ngang mobile.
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

/**
 * Nhân viên theo chức vụ (SystemManage/Common/GetStaffListByDutyCode gốc,
 * dot-143) — selector hỗ trợ chọn người nhận/phụ trách QC.
 * dot-1576: empty chỉ kết luận cho đúng mã chức vụ/từ khóa đã tải thành
 * công; chưa tìm/lỗi tải/điều kiện đã đổi hiện riêng kèm thử lại.
 * dot-1616: race guard, đếm gắn điều kiện đã tìm.
 */
export function StaffByDuty() {
  const [dutyCode, setDutyCode] = useState('');
  const [keyword, setKeyword] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadedFor, setLoadedFor] = useState<{ dutyCode: string; keyword: string } | null>(null);
  const [requestedFor, setRequestedFor] = useState<{ dutyCode: string; keyword: string } | null>(null);
  const seqRef = useRef(0);
  // MRQC r26 S3: nút Thử lại + dòng đếm — thử lại thành công
  // chuyển focus tới dòng đếm thay vì rơi về body.
  const loadRetryRef = useRef<HTMLButtonElement | null>(null);
  const resultCountRef = useRef<HTMLParagraphElement | null>(null);

  async function load(requested: { dutyCode: string; keyword: string }) {
    const seq = ++seqRef.current;
    // MRQC r26 S3: không xóa lỗi lúc bắt đầu — khối lỗi kèm nút
    // Thử lại đang focus phải còn mounted suốt lúc thử lại, chỉ
    // xóa khi tải thành công (lỗi lại thì cập nhật chữ tại chỗ).
    setLoading(true);
    setRequestedFor(requested);
    try {
      const qs = new URLSearchParams(requested);
      const res = await fetch(`/api/qc/nhan-vien?${qs.toString()}`);
      const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: Row[]; error?: string } | null;
      if (seq !== seqRef.current) return;
      const dataRows = objectRows<Row>(json?.data); // dot-2145
      if (!res.ok || json?.ok !== true || dataRows === null)
        // MRQC r75 S2: error gạch trần qua nameLabel như ChamDiem vòng 74.
        throw new Error(nameLabel(json?.error, `Không tải được danh sách nhân viên (HTTP ${res.status})`));
      setRows(dataRows);
      setError(null);
      setLoadedFor(requested);
      // MRQC r26 S3: thử lại thành công thì nút Thử lại biến mất
      // theo khối lỗi — focus vẫn ở nút đó thì chuyển tới dòng
      // đếm kết quả; tải bằng nút gửi không chuyển focus.
      if (document.activeElement === loadRetryRef.current)
        requestAnimationFrame(() => resultCountRef.current?.focus());
    } catch (err) {
      if (seq !== seqRef.current) return;
      setError(friendlyErrorMessage(err, 'Không kết nối được máy chủ'));
      setLoadedFor(null);
      setRows([]);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  const filtersChanged =
    loadedFor !== null &&
    (trimmedCode(loadedFor.dutyCode) !== trimmedCode(dutyCode) ||
      trimmedCode(loadedFor.keyword) !== trimmedCode(keyword));
  const loadedCurrent = loadedFor !== null && !filtersChanged;

  const inputCls =
    'min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';

  return (
    <section className="mt-6 min-w-0 max-w-full" aria-label="Nhân viên theo chức vụ">
      <h2 className="text-lg font-semibold text-slate-900">Nhân viên theo chức vụ</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (loading) return;
          void load({ dutyCode, keyword });
        }}
        className="mt-2 flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search" aria-label="Biểu mẫu tìm kiếm nhân viên theo chức vụ" aria-busy={loading}>
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Mã chức vụ (để trống = tất cả)
            <input name="dutyCode" enterKeyHint="search" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={dutyCode} onChange={(e) => setDutyCode(e.target.value)} className={inputCls} />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Từ khóa tên/mã nhân viên
            {/* MRQC r81 S2: ô hỗn hợp tên/mã tắt viết hoa/tự sửa/
                kiểm chính tả mobile như ô mã chức vụ — bàn phím
                tự sửa làm đổi mã nhân viên/tên gõ vào im lặng
                trước khi gửi tìm. */}
            <input type="search" name="keyword" enterKeyHint="search" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={keyword} onChange={(e) => setKeyword(e.target.value)} className={inputCls} />
          </label>
        </div>
        <div>
          {/* MRQC r72 S3: nút gửi bị khóa khi đang tải trỏ
              aria-describedby tới vùng status dòng đếm (câu đang
              tải/đang tải lại) — trước đây chỉ nghe tên nút mờ,
              không biết lý do khóa. */}
          <AppButton type="submit" aria-disabled={loading || undefined} aria-busy={loading || undefined} className={loading ? 'cursor-not-allowed opacity-50' : ''} aria-label={loading ? 'Đang xử lý… tìm nhân viên' : 'Tìm nhân viên'} aria-describedby={loading ? 'mrqc-staff-by-duty-status' : undefined}>
            {loading ? 'Đang xử lý…' : 'Tìm nhân viên'}
          </AppButton>
        </div>
      </form>
      {/* MRQC r41 S3: khối lỗi luôn mounted (sr-only khi trống) để
          vùng sống role="alert" hiện diện trước khi có chữ; nút
          Thử lại nằm ngoài vùng sống, chỉ hiện khi có lỗi. MRQC r53 S3: nút Thử lại khi bận đổi chữ hiện + tên truy cập sang "Đang xử lý…" như nút gửi (Label-in-Name), vẫn mounted/focus được. */}
      <div className={error ? 'mt-4 flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>
        <span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">{error ? `${error} Danh sách trống ở đây không có nghĩa là không có nhân viên nào.` : ''}</span>
        {error ? (
          <button type="button" ref={loadRetryRef} aria-label={loading ? 'Đang xử lý… thử lại tải danh sách nhân viên' : 'Thử lại tải danh sách nhân viên'} aria-describedby={loading ? 'mrqc-staff-by-duty-status' : undefined} aria-disabled={loading || undefined} aria-busy={loading || undefined} className={`min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-red-300 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]${loading ? ' cursor-not-allowed opacity-50' : ''}`}
            onClick={() => { if (!loading) void load(requestedFor ?? { dutyCode, keyword }); }}>{loading ? 'Đang xử lý…' : 'Thử lại'}</button>
        ) : null}
      </div>
      {/* MRQC r41 S3: dòng đếm role="status" luôn mounted (sr-only
          khi chưa tìm/lỗi) để thông báo kết quả tin cậy. */}
      {/* MRQC r55 S3: vùng status thông báo cả lúc tải lần đầu/
          thử lại (sr-only, chữ nhìn thấy không đổi) — trước đây
          trống suốt lúc tải, trình đọc chỉ nghe kết quả cuối. */}
      {/* MRQC r72 S3: div bọc mang id đích aria-describedby lý
          do khóa của nút gửi/Thử lại; thẻ p status nguyên vẹn. */}
      <div id="mrqc-staff-by-duty-status">
      <p ref={resultCountRef} tabIndex={-1} className={loadedFor !== null && !error ? 'mt-4 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role="status" aria-busy={loading || undefined}>
        {loading && error
          ? 'Đang thử lại tải danh sách nhân viên…'
          : loading && loadedFor === null
            ? 'Đang tải danh sách nhân viên…'
            : loadedFor !== null && !error ? (
          <>
            Số nhân viên trong dữ liệu trả về cho điều kiện đã tìm: {rows.length}
            {filtersChanged ? ' (điều kiện trên biểu mẫu đã thay đổi nhưng chưa được tìm)' : ''}
            {loading ? ' — đang tải lại, danh sách bên dưới là của lần tìm trước' : ''}
          </>
        ) : ''}
      </p>
      </div>
      <div className="mt-4 min-w-0 max-w-full" aria-busy={loading}>
        <AppTable
          caption="Nhân viên theo chức vụ"
          columns={[
            { key: 'name', header: 'Họ tên', render: (r: Row) => cellValueNode(nameLabel(r.StaffName, '(không rõ họ tên)')) },
            { key: 'gh', header: 'Mã nhân viên', render: (r: Row) => cellValueNode(nameLabel(r.StaffGh, '(không rõ mã nhân viên)')) },
            { key: 'dept', header: 'Khoa', render: (r: Row) => cellValueNode(deptLabel(r)) },
          ]}
          rows={rows}
          loading={loading}
          // dot-1948: StaffGh nullableStr nguyên văn đệm/trắng/trùng — khóa trim + chỉ số, không giấu dòng trùng.
          getRowKey={(r: Row, i: number) => uniqueRowKey(r.StaffGh, i)}
          emptyTitle={
            error
              ? 'Chưa tải được danh sách nhân viên'
              : loading
                ? 'Đang tải danh sách nhân viên…'
                : loadedCurrent
                  ? 'Không tìm thấy nhân viên nào'
                  : filtersChanged
                    ? 'Điều kiện tìm kiếm đã thay đổi'
                    : 'Chưa tìm nhân viên'
          }
          emptyDescription={
            error
              ? 'Kiểm tra lỗi phía trên rồi bấm Thử lại.'
              : loading
                ? 'Danh sách sẽ hiện khi tải xong.'
                : loadedCurrent
                  ? trimmedCode(loadedFor?.dutyCode) || trimmedCode(loadedFor?.keyword)
                    ? 'Không có nhân viên nào khớp điều kiện đã tìm trong dữ liệu trả về.'
                    : 'Chưa có nhân viên nào trong dữ liệu trả về.'
                  : filtersChanged
                    ? 'Bấm Tìm nhân viên để tải theo điều kiện mới; danh sách trống đang thuộc lần tìm trước.'
                    : 'Nhập mã chức vụ hoặc từ khóa rồi bấm Tìm nhân viên.'
          }
        />
      </div>
    </section>
  );
}
