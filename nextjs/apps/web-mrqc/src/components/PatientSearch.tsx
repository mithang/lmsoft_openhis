'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { ContentLink } from '@/components/ContentLink';
import { AppButton, AppTable } from '@his-next/ui-web';
import { objectRows, uniqueRowKey } from '@/lib/code-match';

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

// MRQC r54 S2: họ tên/số nhập viện trong aria-label + tiêu đề hồ
// sơ đang chọn — rỗng/toàn khoảng trắng/sai kiểu hiện fallback
// tiếng Việt có dấu thay vì "—" trần (tiêu đề trước đây thành
// "Hồ sơ — — số nhập viện …"), giá trị thật đệm khoảng trắng
// (cột char) trim trước khi ghép nhãn, như ChamDiem/HangMuc r53.
// MRQC r61 S2: ô bảng cũng qua nameLabel thay fmt() trần —
// rỗng hiện "(không rõ …)" có dấu, giá trị thật trim đệm.
function nameLabel(v: unknown, fallback: string): string {
  // MRQC r71 S2: trim trước rồi chặn cả gạch dài/gạch ngắn trần
  // (" — "/" - " cột char đệm) như ChamDiem/HangMuc/TinNhan vòng
  // 67 — trước đây so fmt() chưa trim nên gạch đệm lọt thành
  // gạch trần thay fallback tiếng Việt có dấu.
  const text = fmt(v).trim();
  return text === '—' || text === '-' ? fallback : text;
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
 * Worklist trung tâm QC (MedicalCenter/Index gốc, dot-143): danh sách hồ sơ
 * thật từ /api/qc/patients (MedicalCenterPatInfo), chọn hồ sơ để mở cây văn
 * bản / chẩn đoán / y lệnh / cận lâm sàng / chấm điểm / gửi tin với cùng zyh.
 * dot-1576: empty chỉ kết luận cho đúng bộ lọc đã tải thành công; chưa tải/
 * lỗi tải/điều kiện đã đổi hiện riêng kèm thử lại, bỏ khẳng định tĩnh tổ
 * chức mẫu có 1 bệnh nhân nội trú. dot-1616: race guard (phản hồi về muộn
 * không ghi đè lần tìm mới), đếm gắn điều kiện đã tìm, hồ sơ đang chọn
 * ghi rõ thuộc lần tìm trước khi bộ lọc đã đổi.
 */
export function PatientSearch() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [selected, setSelected] = useState<Row | null>(null);
  const [filters, setFilters] = useState({ brbz: '1', ksrq: '2024-10-01', jsrq: '2024-12-31', srz: '' });
  const [loadedFilters, setLoadedFilters] = useState<typeof filters | null>(null);
  const [requestedFilters, setRequestedFilters] = useState<typeof filters | null>(null);
  const seqRef = useRef(0);
  // MRQC r26 S3: nút Thử lại + dòng đếm — thử lại thành công
  // chuyển focus tới dòng đếm thay vì rơi về body.
  const loadRetryRef = useRef<HTMLButtonElement | null>(null);
  // MRQC r41 S3: ô Từ ngày — khoảng ngày ngược thì focus về ô
  // sai đầu tiên này thay vì gửi yêu cầu chắc chắn bị trả 400.
  const fromDateRef = useRef<HTMLInputElement | null>(null);
  const resultCountRef = useRef<HTMLParagraphElement | null>(null);
  // MRQC r66 S3: vùng đếm + bảng + hồ sơ đang chọn — tải lại thay
  // bảng bằng LoadingState và link hồ sơ chọn đổi key theo zyh,
  // focus đang trong vùng này phải được cứu trước khi tháo DOM.
  const resultAreaRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async (f: typeof filters) => {
    const seq = ++seqRef.current;
    // MRQC r66 S3: focus đang ở nút Chọn hồ sơ/link hồ sơ đang
    // chọn mà tải lại (kích hoạt Tìm bằng trình đọc màn hình/
    // giọng nói hoặc chuột không đưa focus vào nút gửi) thì bảng
    // và link bị tháo khỏi DOM, focus rơi về body — chuyển sang
    // dòng đếm status luôn mounted trước khi bật loading; focus
    // ở nút gửi/nút Thử lại/ô nhập không bị cướp.
    const active = document.activeElement;
    if (active && resultAreaRef.current?.contains(active)) resultCountRef.current?.focus();
    // MRQC r26 S3: không xóa lỗi lúc bắt đầu — khối lỗi kèm nút
    // Thử lại đang focus phải còn mounted suốt lúc thử lại, chỉ
    // xóa khi tải thành công (lỗi lại thì cập nhật chữ tại chỗ).
    setLoading(true);
    // MRQC r85 S2: srz gạch trần "-"/" — " chuẩn hóa thành rỗng
    // (không lọc) một lần tại biên tải qua nameLabel như Zyh
    // vòng 80 — trước đây đi nguyên văn vào query string và bộ
    // lọc đã tải/đã yêu cầu, so sánh coi gạch trần khác rỗng nên
    // cảnh báo bộ lọc đã đổi hiện sai; giá trị thật chỉ trim hai
    // đầu, nội dung bên trong giữ nguyên.
    const effectiveFilters = { ...f, srz: nameLabel(f.srz, '') };
    setRequestedFilters(effectiveFilters);
    try {
      const qs = new URLSearchParams(Object.fromEntries(Object.entries(effectiveFilters).filter(([, v]) => v !== '')));
      const res = await fetch(`/api/qc/patients?${qs.toString()}`);
      const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: Row[]; error?: string } | null;
      if (seq !== seqRef.current) return;
      const dataRows = objectRows<Row>(json?.data); // dot-2145: objectRows phòng thủ FE (BFF typedRows fail-closed dot-2248)
      if (!res.ok || json?.ok !== true || dataRows === null)
        // MRQC r75 S2: error gạch trần qua nameLabel như ChamDiem vòng 74.
        throw new Error(nameLabel(json?.error, `Không tải được danh sách hồ sơ (HTTP ${res.status})`));
      setRows(dataRows);
      setError(null);
      setLoadedFilters(effectiveFilters);
      setSelected(dataRows[0] ?? null);
      // MRQC r26 S3: thử lại thành công thì nút Thử lại biến mất
      // theo khối lỗi — focus vẫn ở nút đó thì chuyển tới dòng
      // đếm kết quả; tải bằng nút gửi không chuyển focus.
      if (document.activeElement === loadRetryRef.current)
        requestAnimationFrame(() => resultCountRef.current?.focus());
    } catch (e) {
      if (seq !== seqRef.current) return;
      setError(friendlyErrorMessage(e, 'Không kết nối được máy chủ, vui lòng thử lại'));
      setLoadedFilters(null);
      setRows([]);
      setSelected(null);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load({ brbz: '1', ksrq: '2024-10-01', jsrq: '2024-12-31', srz: '' });
  }, [load]);

  // dot-1928: Zyh nullableStr nguyên văn (CenterPatientSchema) đệm
  // char trước đây đi nguyên văn vào link đích + tiêu đề, Zyh toàn
  // khoảng trắng vẫn truthy nên hiện section/link mã trắng; đích
  // cham-diem/patients BFF đều trim zyh/srz nên mã chuẩn là mã trim.
  // MRQC r80 S2: Zyh gạch trần "-"/" — " cũng như vắng mặt qua
  // nameLabel như ô bảng "(không rõ số nhập viện)" — trimmedCode
  // cũ cho qua nên mục hồ sơ đang chọn ghi "số nhập viện -" kèm
  // liên kết ?zyh=- và aria-label đọc gạch trần (họ vòng 77).
  const zyh = nameLabel(selected?.Zyh, '');
  const filtersChanged =
    loadedFilters !== null &&
    (loadedFilters.brbz !== filters.brbz ||
      loadedFilters.ksrq !== filters.ksrq ||
      loadedFilters.jsrq !== filters.jsrq ||
      loadedFilters.srz !== nameLabel(filters.srz, ''));
  const loadedCurrent = loadedFilters !== null && !filtersChanged;
  // MRQC r11 S3: khoảng ngày ngược máy chủ trả 400 — đánh dấu cả hai
  // ô ngày aria-invalid/describedby ngay khi nhập. MRQC r41 S3: bấm
  // Tìm khi đã biết ngược thì không gửi yêu cầu chắc chắn bị trả
  // 400, chuyển focus về ô sai đầu tiên (Từ ngày).
  const dateRangeInvalid = filters.ksrq !== '' && filters.jsrq !== '' && filters.ksrq > filters.jsrq;

  return (
    <div className="mt-4 min-w-0 max-w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (loading) return;
          if (dateRangeInvalid) {
            fromDateRef.current?.focus();
            return;
          }
          void load(filters);
        }}
        className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"
        role="search"
        aria-label="Biểu mẫu tìm kiếm hồ sơ chờ kiểm soát chất lượng"
        aria-busy={loading}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Loại bệnh nhân
            <select
              name="brbz"
              autoComplete="off"
              value={filters.brbz}
              onChange={(e) => setFilters({ ...filters, brbz: e.target.value })}
              className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
            >
              <option value="1">1 — Đang nằm viện</option>
              <option value="2">2 — Xuất viện</option>
              <option value="3">3 — Ngoại trú</option>
            </select>
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Từ khóa tìm kiếm
            {/* MRQC r66 S3: placeholder đang hiện đưa vào tên truy
                cập sau nhãn (Label-in-Name, mẫu vòng 48/63/64) —
                giọng nói theo chữ đang hiện khớp tên truy cập. */}
            {/* MRQC r82 S2: ô srz hỗn hợp tên/số nhập viện/số
                giường tắt viết hoa/tự sửa/kiểm chính tả như các
                ô mã đã làm — mobile không tự sửa mã/tên gõ vào. */}
            <input
              type="search"
              name="srz"
              enterKeyHint="search"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-label="Từ khóa tìm kiếm (Tên / số nhập viện / số giường…)"
              value={filters.srz}
              onChange={(e) => setFilters({ ...filters, srz: e.target.value })}
              placeholder="Tên / số nhập viện / số giường…"
              className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
            />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Từ ngày
            <input
              ref={fromDateRef}
              type="date"
              name="ksrq"
              autoComplete="off"
              aria-invalid={dateRangeInvalid ? true : undefined}
              aria-describedby={dateRangeInvalid ? 'mrqc-patient-date-range-error' : undefined}
              value={filters.ksrq}
              onChange={(e) => setFilters({ ...filters, ksrq: e.target.value })}
              className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
            />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Đến ngày
            <input
              type="date"
              name="jsrq"
              autoComplete="off"
              aria-invalid={dateRangeInvalid ? true : undefined}
              aria-describedby={dateRangeInvalid ? 'mrqc-patient-date-range-error' : undefined}
              value={filters.jsrq}
              onChange={(e) => setFilters({ ...filters, jsrq: e.target.value })}
              className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
            />
          </label>
        </div>
        {/* MRQC r41 S3: đoạn mô tả lỗi luôn mounted (sr-only khi
            hợp lệ) để aria-describedby không trỏ tới id vắng mặt.
            MRQC r53 S3: thêm role="alert" — chữ lỗi nạp vào khi
            đang focus ở ô ngày thì phải được thông báo ngay,
            describedby chỉ đọc khi focus lại (mẫu SysConfig). */}
        <p id="mrqc-patient-date-range-error" role="alert" className={dateRangeInvalid ? 'text-sm text-red-700' : 'sr-only'}>
          {dateRangeInvalid ? 'Từ ngày phải trước hoặc bằng Đến ngày — sửa khoảng ngày rồi bấm Tìm hồ sơ.' : ''}
        </p>
        <div>
          {/* MRQC r73 S3: nút khóa aria-disabled khi đang tải kèm
              aria-describedby tới gợi ý sr-only luôn mounted nói
              lý do khóa (đang tải/thử lại/tải lại) như LoginForm/
              LogoutButton vòng 70 — trước đây aria-disabled trơ,
              trình đọc màn hình chỉ nghe tên nút đổi mà không
              biết vì sao bấm không phản hồi. */}
          <AppButton type="submit" aria-disabled={loading || undefined} aria-busy={loading || undefined} className={loading ? 'cursor-not-allowed opacity-50' : ''} aria-describedby={loading ? 'mrqc-patient-search-lock-hint' : undefined} aria-label={loading ? 'Đang xử lý… tìm hồ sơ' : 'Tìm hồ sơ'}>
            {loading ? 'Đang xử lý…' : 'Tìm hồ sơ'}
          </AppButton>
        </div>
      </form>

      {/* MRQC r41 S3: khối lỗi luôn mounted (sr-only khi trống) để
          vùng sống role="alert" hiện diện trước khi có chữ; nút
          Thử lại nằm ngoài vùng sống, chỉ hiện khi có lỗi. MRQC r53 S3: nút Thử lại khi bận đổi chữ hiện + tên truy cập sang "Đang xử lý…" như nút gửi (Label-in-Name), vẫn mounted/focus được. */}
      <div className={error ? 'mt-4 flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>
        <span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">{error ? `${error} Danh sách trống ở đây không có nghĩa là không có hồ sơ nào.` : ''}</span>
        {error ? (
          <button type="button" ref={loadRetryRef} aria-label={loading ? 'Đang xử lý… thử lại tìm hồ sơ' : 'Thử lại tìm hồ sơ'} aria-disabled={loading || undefined} aria-busy={loading || undefined} className={`min-h-[44px] rounded-md border border-red-300 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere]${loading ? ' cursor-not-allowed opacity-50' : ''}`}
            aria-describedby={loading ? 'mrqc-patient-search-lock-hint' : undefined} onClick={() => { if (!loading) void load(requestedFilters ?? filters); }}>{loading ? 'Đang xử lý…' : 'Thử lại'}</button>
        ) : null}
      </div>

      {/* MRQC r66 S3: div bọc không lớp gom dòng đếm + bảng + hồ
          sơ đang chọn cho cứu focus ở load() — thẻ/thứ tự cũ giữ
          nguyên, không đổi bố cục. */}
      <div ref={resultAreaRef}>
      {/* MRQC r41 S3: dòng đếm role="status" luôn mounted (sr-only
          khi chưa tải/lỗi) để thông báo kết quả tin cậy. MRQC r66
          S3: điền chữ đang tải lần đầu/thử lại vào chính vùng đã
          mounted (sr-only, mẫu StaffByDuty vòng 55) — trước đây
          trống suốt lúc tải, LoadingState mount kèm chữ chung
          không thông báo tin cậy. */}
      {/* MRQC r73 S3: gợi ý sr-only luôn mounted nói lý do khóa
          theo đúng trạng thái tải để nút Tìm/Thử lại đang khóa
          aria-describedby tới đây; trống khi không bận. */}
      <span id="mrqc-patient-search-lock-hint" className="sr-only">
        {loading
          ? error
            ? 'Chưa bấm được vì đang thử lại tải danh sách hồ sơ.'
            : loadedFilters === null
              ? 'Chưa bấm được vì đang tải danh sách hồ sơ.'
              : 'Chưa bấm được vì đang tải lại danh sách hồ sơ; danh sách bên dưới là của lần tìm trước.'
          : ''}
      </span>
      <p ref={resultCountRef} tabIndex={-1} className={loadedFilters !== null && !error ? 'mt-4 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role="status">
        {loading && error
          ? 'Đang thử lại tìm hồ sơ…'
          : loading && loadedFilters === null
            ? 'Đang tải danh sách hồ sơ…'
            : loadedFilters !== null && !error ? (
          <>
            Số hồ sơ trong dữ liệu trả về cho điều kiện đã tìm: {rows.length}
            {filtersChanged ? ' (bộ lọc trên biểu mẫu đã thay đổi nhưng chưa được tìm)' : ''}
            {loading ? ' — đang tải lại, danh sách bên dưới là của lần tìm trước' : ''}
          </>
        ) : ''}
      </p>
      <div className="mt-4" data-testid="patient-search-result" aria-busy={loading}>
        <AppTable
          caption="Danh sách hồ sơ chờ kiểm soát chất lượng"
          columns={[
            { key: 'name', header: 'Họ tên', render: (r: Row) => cellValueNode(nameLabel(r.Xm, '(không rõ họ tên)')) },
            { key: 'zyh', header: 'Số nhập viện', render: (r: Row) => cellValueNode(nameLabel(r.Zyh, '(không rõ số nhập viện)')) },
            { key: 'bed', header: 'Số giường', render: (r: Row) => cellValueNode(nameLabel(r.BedName, '') || nameLabel(r.BedCode, '(không rõ số giường)')) },
            { key: 'dept', header: 'Khoa', render: (r: Row) => cellValueNode(nameLabel(r.DeptName, '') || nameLabel(r.DeptCode, '(không rõ khoa)')) },
            { key: 'ryrq', header: 'Ngày nhập viện', render: (r: Row) => cellValueNode(nameLabel(formatCellValue(r.Ryrq ?? '', 'Ryrq'), '(không rõ ngày nhập viện)')) },
            {
              key: 'pick',
              header: 'Chọn',
              render: (r: Row) => (
                <button
                  type="button"
                  aria-pressed={selected === r}
                  aria-label={`${selected === r ? 'Đang chọn' : 'Chọn hồ sơ'} ${nameLabel(r.Xm, '(không rõ họ tên)')}, số nhập viện ${nameLabel(r.Zyh, '(không rõ số nhập viện)')}`}
                  onClick={() => setSelected(r)}
                  className="min-h-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-[#003087] px-3 text-sm font-medium text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
                >
                  {/* dot-1969: so identity dòng đang chọn — hai dòng
                      trùng Zyh sau trim trước đây cùng hiện 'Đang chọn'
                      dù chỉ một dòng được chọn. */}
                  {selected === r ? 'Đang chọn' : 'Chọn hồ sơ'}
                </button>
              ),
            },
          ]}
          rows={rows}
          loading={loading}
          // dot-1948: Zyh nullableStr nguyên văn đệm/trắng/trùng — khóa trim + chỉ số, không giấu dòng trùng.
          getRowKey={(r: Row, i: number) => uniqueRowKey(r.Zyh, i)}
          emptyTitle={
            error
              ? 'Chưa tải được danh sách hồ sơ'
              : loading
                ? 'Đang tải danh sách hồ sơ…'
                : loadedCurrent
                  ? 'Không tìm thấy hồ sơ nào'
                  : filtersChanged
                    ? 'Điều kiện tìm kiếm đã thay đổi'
                    : 'Chưa tải danh sách hồ sơ'
          }
          emptyDescription={
            error
              ? 'Kiểm tra lỗi phía trên rồi bấm Thử lại.'
              : loading
                ? 'Danh sách sẽ hiện khi tải xong.'
                : loadedCurrent
                  ? 'Không có hồ sơ nào khớp loại bệnh nhân, khoảng ngày và từ khóa đã tìm trong dữ liệu trả về. Thử nới khoảng ngày hoặc đổi loại bệnh nhân.'
                  : filtersChanged
                    ? 'Bấm Tìm hồ sơ để tải theo điều kiện mới; danh sách trống đang thuộc lần tìm trước.'
                    : 'Danh sách sẽ hiện khi tải xong.'
          }
        />
      </div>

      {/* MRQC r53 S3: vùng status này phải luôn mounted NGOÀI
          khối {selected && zyh} (vòng 47 mới luôn mounted trong
          khối) — khối tháo khi tải lỗi rồi lắp lại kèm sẵn chữ
          cảnh báo thì vùng sống mount kèm nội dung, không thông
          báo tin cậy. Trống sr-only, chỉ hiện chữ khi có hồ sơ
          chọn và bộ lọc đã đổi. */}
      <p className={selected && zyh && filtersChanged ? 'mt-4 text-sm text-amber-800' : 'sr-only'} role="status">
        {selected && zyh && filtersChanged ? 'Hồ sơ đang chọn thuộc lần tìm trước; bộ lọc đã thay đổi nhưng chưa được tìm lại.' : ''}
      </p>
      {selected && zyh ? (
        <section className="mt-4 min-w-0 max-w-full rounded-md border border-slate-200 bg-white p-4" aria-label="Hồ sơ đang chọn">
          <h2 className="break-words [overflow-wrap:anywhere] text-base font-semibold text-slate-900">
            Hồ sơ {nameLabel(selected.Xm, '(không rõ họ tên)')} — số nhập viện {zyh}
          </h2>
          <p className="mt-1 break-words [overflow-wrap:anywhere] text-sm text-slate-600">
            {/* MRQC r55 S2: dòng chi tiết bỏ fmt() trần — rỗng/toàn
                khoảng trắng/sai kiểu hiện fallback tiếng Việt có dấu
                thay vì "Khoa — · Giường — …", giá trị thật trim đệm. */}
            Khoa {nameLabel(selected.DeptName, '') || nameLabel(selected.DeptCode, '(không rõ khoa)')} · Giường {nameLabel(selected.BedName, '') || nameLabel(selected.BedCode, '(không rõ giường)')} · Bác sĩ{' '}
            {/* dot-1969: ZYYS toàn khoảng trắng chặn RyysGh qua ?? (sót dot-1960). */}
            {nameLabel(selected.ZYYS, '') || nameLabel(selected.RyysGh, '(không rõ bác sĩ)')} · Trạng thái bệnh án {nameLabel(selected.Bazt, '(không rõ trạng thái)')}
          </p>
          <nav className="mt-3 flex flex-wrap gap-2" aria-label="Chức năng theo hồ sơ">
            {[
              { href: `/cay-benh-an?zyh=${encodeURIComponent(zyh)}`, label: 'Cây văn bản bệnh án' },
              { href: `/ho-so/xem-truoc?zyh=${encodeURIComponent(zyh)}`, label: 'Xem trước hồ sơ' },
              { href: `/chan-doan?zyh=${encodeURIComponent(zyh)}`, label: 'Chẩn đoán' },
              { href: `/y-lenh?zyh=${encodeURIComponent(zyh)}`, label: 'Y lệnh' },
              { href: `/can-lam-sang?jzh=${encodeURIComponent(zyh)}`, label: 'Cận lâm sàng' },
              { href: `/ho-so/cham-diem?zyh=${encodeURIComponent(zyh)}`, label: 'Chấm điểm QC' },
              {
                // dot-1969: Xm đệm char nguyên văn vào form tin nhắn (BFF gui
                // không trim xm) — trim như zyh, khoảng trắng trong tên giữ nguyên.
                // MRQC r80 S2: Xm gạch trần qua nameLabel thành rỗng
                // thay xm=- điền sẵn tên gạch trần vào biểu mẫu.
                href: `/tin-nhan?jzh=${encodeURIComponent(zyh)}&xm=${encodeURIComponent(nameLabel(selected.Xm, ''))}`,
                label: 'Gửi tin kiểm soát chất lượng',
              },
            ].map((l) => (
              <ContentLink
                key={l.href}
                href={l.href}
                aria-label={`${l.label} cho hồ sơ ${nameLabel(selected.Xm, '(không rõ họ tên)')}, số nhập viện ${zyh}`}
                className="inline-flex min-h-[44px] max-w-full items-center break-words [overflow-wrap:anywhere] rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
              >
                {l.label}
              </ContentLink>
            ))}
          </nav>
        </section>
      ) : null}
      </div>
    </div>
  );
}
