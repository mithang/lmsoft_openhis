'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { AppButton, AppTable } from '@his-next/ui-web';
import { objectRows, trimmedCode, uniqueRowKey } from '@/lib/code-match';
import {
  APPLY_STATUS_ENUM,
  APPLY_TYPE_ENUM,
  ClientsDataPayloadSchema,
  applyStatusLabel,
  applyTypeLabel,
  type ClientsDataItemDetailsGroup,
} from '@/lib/clients-data';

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

// MRQC r53 S2: tên trong aria-label ô chọn phê duyệt — rỗng/
// toàn khoảng trắng/sai kiểu hiện fallback tiếng Việt có dấu
// thay "—" trần (mẫu nameLabel ChamDiem/HangMuc vòng 45), giá
// trị thật đệm khoảng trắng cột char trim trước khi ghép nhãn.
// MRQC r61 S2: ô bảng cũng qua nameLabel thay fmt() trần —
// rỗng hiện "(không rõ …)" có dấu, mã loại đơn/trạng thái lạ
// giữ nguyên mã đã trim (như ChamDiem/HangMuc vòng 60).
function nameLabel(v: unknown, fallback: string): string {
  // MRQC r71 S2: trim trước rồi chặn cả gạch dài/gạch ngắn trần
  // (" — "/" - " cột char đệm) như ChamDiem/HangMuc/TinNhan vòng
  // 67 — trước đây so fmt() chưa trim nên gạch đệm lọt thành
  // gạch trần thay fallback tiếng Việt có dấu.
  const text = fmt(v).trim();
  return text === '—' || text === '-' ? fallback : text;
}

// MRQC r48 S2: ô bảng rỗng hiện gạch cho mắt, chữ tiếng Việt có
// dấu cho trình đọc màn hình như SysConfigClient vòng 27 — trước
// đây bảng này còn gạch trần, trình đọc đọc là "gạch ngang" hoặc
// bỏ qua; giá trị thật bọc span bẻ chuỗi liền chống tràn mobile.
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

// mrqc r3 S2: nhãn lấy từ nguồn enum ClientsData typed vòng 2
// (lib/clients-data), không viết cứng tại UI. Tab lọc chỉ gồm giá
// trị BFF /api/qc/don-xin nhận (rỗng/0/1, đúng radio gốc
// Apply/Index); trạng thái còn lại của enum vẫn hiện nhãn ở cột
// Trạng thái + chú giải danh mục bên dưới, không dựng tab lọc giả
// sẽ bị máy chủ từ chối.
const STATUS = [
  { value: '', label: 'Tất cả' },
  ...APPLY_STATUS_ENUM.filter((item) => item.Value === 0 || item.Value === 1).map((item) => ({
    value: String(item.Value),
    label: item.Desc,
  })),
];

/**
 * Đơn xin bệnh án (Apply/Index + GetBlApplyList + ApprovalApply gốc, dot-143):
 * lọc trạng thái, chọn đơn chưa phê duyệt, phê duyệt thật qua BFF.
 * dot-1562: empty chỉ kết luận cho đúng trạng thái đã tải thành công;
 * chưa tải/lỗi tải hiện riêng kèm thử lại, không nhắc khoảng ngày
 * (giao diện không có lọc ngày). dot-1616: race guard khi đổi tab nhanh,
 * HTTP lỗi/body rỗng là lỗi tải, thử lại đúng trạng thái của lần yêu cầu
 * lỗi, tải lại sau phê duyệt theo trạng thái đã tải (không theo tab vừa
 * đổi), thông báo gắn số đơn đã duyệt và xóa khi đổi tab.
 */
export function DonXinClient() {
  const [status, setStatus] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [approving, setApproving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadedStatus, setLoadedStatus] = useState<string | null>(null);
  const [requestedStatus, setRequestedStatus] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  // mrqc r18 S4: itemDetails thật từ /api/qc/clients-data (mục 38);
  // null = chưa tải xong/lỗi (hiện riêng), [] = máy chủ trả rỗng thật.
  const [itemDetails, setItemDetails] = useState<ClientsDataItemDetailsGroup[] | null>(null);
  const [itemDetailsError, setItemDetailsError] = useState<string | null>(null);
  const [itemDetailsLoading, setItemDetailsLoading] = useState(false);
  const seqRef = useRef(0);
  const itemDetailsSeqRef = useRef(0);
  // MRQC r10 S3: phê duyệt xong chuyển focus tới thông báo kết quả.
  // MRQC r13 S3: nút phê duyệt dùng aria-disabled (không disabled/
  // loading tự khóa) để giữ focus + gợi ý tới được khi chưa chọn
  // đơn; approvingRef chặn gửi trùng thay cho disabled.
  const messageRef = useRef<HTMLParagraphElement | null>(null);
  const approvingRef = useRef(false);
  // MRQC r26 S3: hai nút Thử lại (danh sách + chi tiết hạng mục)
  // và đích focus khi thử lại thành công (dòng đếm/summary).
  const loadRetryRef = useRef<HTMLButtonElement | null>(null);
  const resultCountRef = useRef<HTMLParagraphElement | null>(null);
  const itemDetailsRetryRef = useRef<HTMLButtonElement | null>(null);
  const itemDetailsSummaryRef = useRef<HTMLElement | null>(null);
  const itemDetailsCountRef = useRef<HTMLParagraphElement | null>(null);
  // MRQC r67 S3: khung bảng — load() thay toàn bộ dòng, ô kiểm
  // chọn đơn đang focus bị tháo khỏi DOM nếu kích hoạt tab/nút
  // phê duyệt bằng giọng nói/trình đọc màn hình; cứu focus sang
  // dòng đếm status luôn mounted trước khi bật loading.
  const resultAreaRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async (st: string) => {
    const seq = ++seqRef.current;
    // MRQC r67 S3: focus đang ở ô kiểm trong bảng mà tải lại
    // (đổi tab/phê duyệt xong, kích hoạt bằng giọng nói/trình
    // đọc màn hình) thì dòng bị tháo, focus rơi về body —
    // chuyển sang dòng đếm status luôn mounted trước khi bật
    // loading; focus ở tab/nút phê duyệt/nút Thử lại ngoài
    // khung bảng không bị cướp.
    const active = document.activeElement;
    if (active && resultAreaRef.current?.contains(active)) resultCountRef.current?.focus();
    // MRQC r26 S3: không xóa lỗi lúc bắt đầu — khối lỗi kèm nút
    // Thử lại đang focus phải còn mounted suốt lúc thử lại, chỉ
    // xóa khi tải thành công (lỗi lại thì cập nhật chữ tại chỗ).
    setLoading(true);
    setRequestedStatus(st);
    try {
      const res = await fetch(`/api/qc/don-xin?applyStutas=${encodeURIComponent(st)}`);
      const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: Row[]; error?: string } | null;
      if (seq !== seqRef.current) return;
      const dataRows = objectRows<Row>(json?.data); // dot-2145: objectRows phòng thủ FE (BFF applyRows fail-closed dot-2248)
      if (!res.ok || json?.ok !== true || dataRows === null)
        // MRQC r75 S2: error/message gạch trần qua nameLabel như ChamDiem vòng 74.
        throw new Error(nameLabel(json?.error, `Không tải được danh sách đơn xin (HTTP ${res.status})`));
      setRows(dataRows);
      setLoadError(null);
      setLoadedStatus(st);
      setChecked(new Set());
      // MRQC r26 S3: thử lại thành công thì nút Thử lại biến mất
      // theo khối lỗi — focus vẫn ở nút đó thì chuyển tới dòng
      // đếm kết quả; đổi tab/phê duyệt không chuyển focus.
      if (document.activeElement === loadRetryRef.current)
        requestAnimationFrame(() => resultCountRef.current?.focus());
    } catch (e) {
      if (seq !== seqRef.current) return;
      setLoadError(friendlyErrorMessage(e, 'Không kết nối được máy chủ'));
      setLoadedStatus(null);
      setRows([]);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load('');
  }, [load]);

  // mrqc r18 S4: tải payload ClientsData đầy đủ {itemDetails, enums}
  // và kiểm typed fail-closed trước khi hiện; lỗi hiện riêng kèm thử
  // lại, không biến thành danh mục rỗng giả, không chặn bảng đơn xin.
  const loadItemDetails = useCallback(async () => {
    const seq = ++itemDetailsSeqRef.current;
    // MRQC r26 S3: như tải chính — giữ khối lỗi + nút Thử lại
    // đang focus mounted suốt lúc thử lại, chỉ xóa lỗi khi xong.
    setItemDetailsLoading(true);
    try {
      const res = await fetch('/api/qc/clients-data');
      const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
      if (seq !== itemDetailsSeqRef.current) return;
      const parsed = ClientsDataPayloadSchema.safeParse(json?.data);
      if (!res.ok || json?.ok !== true || !parsed.success)
        throw new Error(nameLabel(json?.error, `Không tải được chi tiết hạng mục kiểm soát (HTTP ${res.status})`));
      setItemDetails(parsed.data.itemDetails);
      setItemDetailsError(null);
      // MRQC r26 S3: thử lại thành công thì nút Thử lại biến mất
      // — focus vẫn ở nút đó thì chuyển tới summary danh mục
      // (có mục) hoặc dòng đếm chi tiết (rỗng) thay vì body.
      if (document.activeElement === itemDetailsRetryRef.current)
        requestAnimationFrame(() =>
          (parsed.data.itemDetails.length > 0 ? itemDetailsSummaryRef : itemDetailsCountRef).current?.focus(),
        );
    } catch (e) {
      if (seq !== itemDetailsSeqRef.current) return;
      setItemDetails(null);
      setItemDetailsError(friendlyErrorMessage(e, 'Không kết nối được máy chủ'));
    } finally {
      if (seq === itemDetailsSeqRef.current) setItemDetailsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadItemDetails();
  }, [loadItemDetails]);

  async function approve() {
    if (approvingRef.current) return;
    const shbhlist = [...checked].join(',');
    if (!shbhlist) return;
    approvingRef.current = true;
    setApproving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/qc/don-xin/phe-duyet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shbhlist }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; error?: string } | null;
      // dot-460: HTTP lỗi (vd 409) luôn là thất bại kể cả khi body mâu thuẫn.
      if (!res.ok || json?.ok !== true) throw new Error(nameLabel(json?.error, 'Phê duyệt thất bại'));
      setMessage(`${nameLabel(json.message, 'Phê duyệt thành công')} (số đơn đã duyệt: ${shbhlist})`);
      await load(loadedStatus ?? status);
      messageRef.current?.focus();
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Phê duyệt thất bại'));
    } finally {
      approvingRef.current = false;
      setApproving(false);
    }
  }

  return (
    // MRQC r27 S2: gốc co được; thông báo số đơn nối phẩy, khối
    // lỗi/đếm và ô bảng ngắt chuỗi liền dài, không tràn mobile.
    <div className="mt-4 w-full min-w-0">
      {/* MRQC r31 S2: nút lọc nhãn enum dài co/bẻ dòng, đích chạm 44px hai chiều. */}
      <div className="flex min-w-0 flex-wrap gap-2" role="group" aria-label="Lọc theo trạng thái phê duyệt">
        {STATUS.map((s) => (
          <button
            key={s.value}
            type="button"
            // MRQC r59 S3: tên truy cập kèm ngữ cảnh lọc như
            // TinNhanClient vòng 29/39 — nhãn trạng thái trơ
            // ("Tất cả"…) trong danh sách nút phẳng không nói
            // lọc danh sách nào; tên bắt đầu bằng đúng chữ
            // trạng thái đang hiện (Label-in-Name).
            // MRQC r82 S3: đang tải thì aria-pressed đã nhảy sang
            // trạng thái vừa chọn trong khi bảng vẫn dữ liệu lần
            // tải trước — mô tả trỏ tới vùng status dòng đếm luôn
            // mounted (đích vòng 74, câu đang tải/đang tải lại
            // vòng 67) chỉ khi đang tải, rảnh thì bỏ; nút không
            // khóa để đổi lọc nhanh giữ nguyên (mẫu vòng 81).
            aria-label={`${s.label} — lọc đơn xin theo trạng thái phê duyệt`}
            aria-pressed={status === s.value}
            aria-describedby={loading ? 'mrqc-don-xin-result-status' : undefined}
            onClick={() => {
              setStatus(s.value);
              setMessage(null);
              setError(null);
              void load(s.value);
            }}
            className={`min-h-[44px] min-w-[44px] break-words [overflow-wrap:anywhere] rounded-full border px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] max-w-full ${
              status === s.value ? 'border-[#003087] bg-[#003087] text-white' : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* mrqc r3 S2 + r18 S4: danh mục ClientsData — enum typed và
          itemDetails thật từ máy chủ (mục 38), lỗi/rỗng hiện riêng. */}
      <section
        aria-label="Danh mục loại đơn và trạng thái phê duyệt"
        className="mt-4 w-full min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-slate-200 bg-white p-3 text-sm text-slate-700"
      >
        <p>
          <span className="font-semibold text-[#003087]">Loại đơn: </span>
          {APPLY_TYPE_ENUM.map((item) => item.Desc).join(' · ')}
        </p>
        <p className="mt-1">
          <span className="font-semibold text-[#003087]">Trạng thái phê duyệt: </span>
          {APPLY_STATUS_ENUM.map((item) => item.Desc).join(' · ')}
          {' — mọi trạng thái trong danh mục đều hiện nhãn ở cột Trạng thái, kể cả khi không có tab lọc riêng.'}
        </p>
        {/* MRQC r42 S3: vùng sống chi tiết hạng mục luôn mounted
            (sr-only khi trống) để chữ đổi trong vùng đã hiện diện;
            nút Thử lại ngoài vùng alert, còn suốt lúc thử lại. */}
        {/* MRQC r74 S3: div bọc có id làm đích aria-describedby
            lý do khóa cho nút Thử lại chi tiết hạng mục khi đang
            thử lại (mẫu StaffByDuty vòng 72); thẻ p status cũ
            nguyên vẹn trong div bọc. */}
        <div id="mrqc-don-xin-item-details-status">
        <p className={itemDetailsLoading && itemDetails === null && !itemDetailsError ? 'mt-1' : 'sr-only'} role="status">
          {/* MRQC r67 S3: thử lại điền chữ vào chính vùng status
              đã mounted (sr-only khi có lỗi) — trước đây trống
              suốt lúc thử lại, không thông báo đang xử lý. */}
          {itemDetailsLoading && itemDetailsError
            ? 'Đang thử lại tải chi tiết hạng mục kiểm soát…'
            : itemDetailsLoading && itemDetails === null && !itemDetailsError ? 'Đang tải chi tiết hạng mục kiểm soát (itemDetails) từ máy chủ…' : ''}
        </p>
        </div>
        <div className={itemDetailsError ? 'mt-1 flex flex-wrap items-center gap-2' : 'sr-only'}>
          <span className="min-w-0 break-words [overflow-wrap:anywhere]" role="alert">
            {itemDetailsError ? `Không tải được chi tiết hạng mục kiểm soát (itemDetails): ${itemDetailsError} Danh mục trống ở đây không có nghĩa là máy chủ không có hạng mục nào.` : ''}
          </span>
          {itemDetailsError ? (
            <button
              type="button"
              ref={itemDetailsRetryRef}
              // MRQC r60 S3: Label-in-Name khi bận như vòng 53 —
              // đang thử lại chữ hiện + tên truy cập cùng bắt đầu
              // "Đang xử lý…", không còn "Thử lại" như còn bấm được.
              aria-label={itemDetailsLoading ? 'Đang xử lý… thử lại tải chi tiết hạng mục kiểm soát' : 'Thử lại tải chi tiết hạng mục kiểm soát'}
              aria-disabled={itemDetailsLoading || undefined}
              aria-busy={itemDetailsLoading || undefined}
              aria-describedby={itemDetailsLoading ? 'mrqc-don-xin-item-details-status' : undefined}
              className={`min-h-[44px] rounded-md border border-slate-300 px-3 font-semibold text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere]${itemDetailsLoading ? ' cursor-not-allowed opacity-50' : ''}`}
              onClick={() => { if (!itemDetailsLoading) void loadItemDetails(); }}
            >
              {itemDetailsLoading ? 'Đang xử lý…' : 'Thử lại'}
            </button>
          ) : null}
        </div>
        <p ref={itemDetailsCountRef} tabIndex={-1} role="status" className={itemDetails !== null ? 'mt-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'}>
          {itemDetails !== null ? (
            <>
              <span className="font-semibold text-[#003087]">Chi tiết hạng mục kiểm soát (itemDetails): </span>
              {itemDetails.length === 0
                ? 'máy chủ trả về 0 loại từ điển cho cơ sở hiện tại.'
                : `${itemDetails.length} loại từ điển, ${itemDetails.reduce((sum, g) => sum + g.Items.length, 0)} mục từ máy chủ.`}
            </>
          ) : ''}
        </p>
        {itemDetails !== null && itemDetails.length > 0 ? (
          <details className="mt-1">
            <summary ref={itemDetailsSummaryRef} className="min-h-[44px] cursor-pointer font-semibold text-[#003087] break-words [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] max-w-full min-w-[44px]">
              Xem danh mục hạng mục kiểm soát
            </summary>
            {/* MRQC r24 S3: khung cuộn chuyển sang div vùng
                cuộn có tên + tabIndex 0 (mẫu toàn văn r21) —
                trước đây ul cuộn dọc thuần chữ, bàn phím
                không cuộn xuống phần danh mục bị cắt được;
                ul giữ nguyên ngữ nghĩa danh sách. */}
            <div
              role="region"
              aria-label="Danh mục hạng mục kiểm soát"
              tabIndex={0}
              className="mt-1 max-h-64 overflow-y-auto min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
            >
              <ul className="min-w-0 max-w-full">
                {itemDetails.map((group, groupIndex) => (
                  <li key={`${group.Type}-${groupIndex}`} className="mt-1 min-w-0 break-words [overflow-wrap:anywhere]">
                    {/* MRQC r50 S2: loại/tên/mã rỗng hiện nhãn tiếng
                        Việt có dấu thay "—: — (—)" gạch trần; giá trị
                        thật cắt đệm khoảng trắng cột char. */}
                    <span className="font-semibold">{nameLabel(group.Type, '(không rõ loại hạng mục)')}</span>
                    {group.Items.length === 0
                      ? ': chưa có mục nào'
                      : `: ${group.Items.map((item) => `${nameLabel(item.Name, '(không rõ tên mục)')} (${nameLabel(item.Code, '(không rõ mã mục)')})`).join(' · ')}`}
                  </li>
                ))}
              </ul>
            </div>
          </details>
        ) : null}
      </section>

      {/* MRQC r42 S3: khối lỗi luôn mounted (sr-only khi trống),
          nút Thử lại ngoài vùng alert nhưng còn suốt lúc thử lại. */}
      <div className={loadError ? 'mt-4 flex min-w-0 break-words [overflow-wrap:anywhere] flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>
        <span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">{loadError ? `${loadError} Danh sách trống ở đây không có nghĩa là không có đơn xin nào.` : ''}</span>
        {/* MRQC r60 S3: Label-in-Name khi bận như vòng 53. */}
        {loadError ? (
          <button type="button" ref={loadRetryRef} aria-label={loading ? 'Đang xử lý… thử lại tải danh sách đơn xin' : 'Thử lại tải danh sách đơn xin'} aria-disabled={loading || undefined} aria-busy={loading || undefined} aria-describedby={loading ? 'mrqc-don-xin-result-status' : undefined} className={`min-h-[44px] rounded-md border border-red-300 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-[44px]${loading ? ' cursor-not-allowed opacity-50' : ''}`}
            onClick={() => { if (!loading) void load(requestedStatus); }}>{loading ? 'Đang xử lý…' : 'Thử lại'}</button>
        ) : null}
      </div>
      {/* MRQC r42 S3: lỗi phê duyệt/thông báo/dòng đếm luôn
          mounted, trống sr-only (mẫu vòng 35–41). */}
      <p className={error ? 'mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'} role="alert">
        <span className="block min-w-0 break-words [overflow-wrap:anywhere]">{error ?? ''}</span>
      </p>
      <p ref={messageRef} tabIndex={-1} className={message ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-[#003087] bg-white px-3 py-2 text-sm text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role="status">
        {message ?? ''}
      </p>
      {/* MRQC r74 S3: div bọc có id làm đích aria-describedby lý
          do khóa cho nút Thử lại danh sách đơn xin khi đang thử
          lại (mẫu StaffByDuty vòng 72); thẻ p dòng đếm cũ nguyên
          vẹn trong div bọc. */}
      <div id="mrqc-don-xin-result-status">
      <p ref={resultCountRef} tabIndex={-1} className={loadedStatus !== null && !loadError ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role="status">
        {/* MRQC r67 S3: tải lần đầu/thử lại điền chữ vào chính
            vùng status đã mounted (sr-only vì chưa có kết quả)
            — trước đây trống suốt lúc tải, chỉ nghe kết quả
            cuối hoặc lỗi (mẫu PatientSearch vòng 66). */}
        {loading && loadError
          ? 'Đang thử lại tải danh sách đơn xin…'
          : loading && loadedStatus === null
            ? 'Đang tải danh sách đơn xin…'
            : loadedStatus !== null && !loadError ? <>Số đơn xin trong dữ liệu trả về: {rows.length}{loading ? ' — đang tải lại, danh sách bên dưới là của lần tải trước' : ''}</> : ''}
      </p>
      </div>

      {/* MRQC r67 S3: div bọc không lớp quanh khung bảng cho
          cứu focus ở load() — thẻ/thứ tự cũ giữ nguyên. */}
      <div ref={resultAreaRef}>
      <div className="mt-4 min-w-0 overflow-x-auto">
        <AppTable
          caption="Danh sách đơn xin bệnh án"
          columns={[
            {
              key: 'check',
              header: 'Chọn',
              // dot-1919: khóa chọn là Id đã trim — Id đệm char nguyên
              // văn vào shbhlist bị BFF phe-duyet từ chối (đoạn đệm/
              // trùng sau trim); Id trắng/vắng không chọn được.
              render: (r: Row) => {
                // MRQC r77 S2: Id gạch trần "-"/" — " cũng là
                // placeholder như trắng — qua nameLabel như nhãn
                // truy cập, trước đây trimmedCode cho chọn và gửi
                // shbhlist gạch trần dù nhãn nói không rõ số đơn.
                const id = nameLabel(r.Id, '');
                return trimmedCode(r.ApplyStatus) === '0' && id !== '' ? (
                  // MRQC r1 S3: vùng chạm 44px quanh ô kiểm 20px.
                  <label className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center cursor-pointer">
                    <input
                      type="checkbox"
                      name="don-xin-chon"
                      autoComplete="off"
                      aria-label={`Chọn đơn ${nameLabel(r.Id, '(không rõ số đơn)')} của ${nameLabel(r.PatName, '(không rõ họ tên)')}, hồ sơ ${nameLabel(r.MedicalName, '(không rõ tên hồ sơ)')}`}
                      checked={checked.has(id)}
                      onChange={(e) => {
                        const next = new Set(checked);
                        if (e.target.checked) next.add(id);
                        else next.delete(id);
                        setChecked(next);
                      }}
                      className="h-5 w-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
                    />
                  </label>
                ) : (
                  // MRQC r8 S3: gạch trần chỉ cho mắt; trình đọc màn hình
                  // nghe lý do dòng không chọn phê duyệt được.
                  <>
                    <span aria-hidden="true">—</span>
                    <span className="sr-only">Đơn này không chọn để phê duyệt được</span>
                  </>
                );
              },
            },
            { key: 'id', header: 'Số đơn', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.Id, '(không rõ số đơn)'))}</span> },
            { key: 'dept', header: 'Khoa đăng ký', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.ApplyDeptName, '') || nameLabel(r.ApplyDept, '(không rõ khoa đăng ký)'))}</span> },
            { key: 'bed', header: 'Số giường', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.Bed, '(không rõ số giường)'))}</span> },
            { key: 'name', header: 'Họ tên', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.PatName, '(không rõ họ tên)'))}</span> },
            { key: 'doctor', header: 'Bác sĩ đăng ký', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.ApplyDoctorName, '') || nameLabel(r.ApplyDoctor, '(không rõ bác sĩ đăng ký)'))}</span> },
            { key: 'medical', header: 'Tên hồ sơ đăng ký', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.MedicalName, '(không rõ tên hồ sơ đăng ký)'))}</span> },
            {
              key: 'applyType',
              header: 'Loại đơn',
              // mrqc r3 S2: nhãn ApplyTypeEnum từ ClientsData typed;
              // giá trị lạ/vắng hiện nguyên văn/—, không gán nhãn giả.
              render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(applyTypeLabel(r.ApplyType) ?? nameLabel(r.ApplyType, '(không rõ loại đơn)'))}</span>,
            },
            { key: 'applyDate', header: 'Thời gian đăng ký', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(formatCellValue(r.ApplyDate ?? '', 'ApplyDate'), '(không rõ thời gian đăng ký)'))}</span> },
            { key: 'reason', header: 'Lý do đăng ký', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.ApplyReason, '(không rõ lý do đăng ký)'))}</span> },
            {
              key: 'status',
              header: 'Trạng thái',
              // dot-1969 + mrqc r3 S2: nhãn ApplyStatusEnum từ
              // ClientsData typed, đủ cả giá trị 2; vắng/lạ hiện
              // nguyên văn/—, không gán nhãn giả.
              render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(applyStatusLabel(r.ApplyStatus) ?? nameLabel(r.ApplyStatus, '(không rõ trạng thái)'))}</span>,
            },
            { key: 'approver', header: 'Người phê duyệt', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.ApproverName, '') || nameLabel(r.Approver, '(không rõ người phê duyệt)'))}</span> },
            { key: 'approvalDate', header: 'Thời gian phê duyệt', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(formatCellValue(r.ApprovalDate ?? '', 'ApprovalDate'), '(không rõ thời gian phê duyệt)'))}</span> },
          ]}
          rows={rows}
          loading={loading}
          // dot-1948: Id nullableStr nguyên văn đệm/trắng/trùng — khóa trim + chỉ số, không giấu dòng trùng.
          getRowKey={(r: Row, i: number) => uniqueRowKey(r.Id, i)}
          emptyTitle={
            loadError
              ? 'Chưa tải được danh sách đơn xin'
              : loadedStatus === status
                ? 'Không có đơn xin nào'
                : 'Đang tải danh sách đơn xin…'
          }
          emptyDescription={
            loadError
              ? 'Kiểm tra lỗi phía trên rồi bấm Thử lại.'
              : loadedStatus === status
                ? status === ''
                  ? 'Chưa có đơn xin bệnh án nào trong dữ liệu trả về.'
                  : `Không có đơn xin bệnh án ở trạng thái “${STATUS.find((x) => x.value === status)?.label ?? status}” trong dữ liệu trả về.`
                : 'Danh sách sẽ hiện khi tải xong.'
          }
        />
      </div>
      </div>

      <div className="mt-4 flex min-w-0 flex-wrap items-center gap-3">
        <AppButton type="button" aria-label={approving ? 'Đang xử lý… phê duyệt đơn đã chọn' : `Phê duyệt đơn đã chọn (${checked.size})`} aria-disabled={approving || checked.size === 0 || undefined} aria-busy={approving || undefined} aria-describedby="mrqc-don-xin-approve-hint" className={`${approving || checked.size === 0 ? 'cursor-not-allowed opacity-50' : ''}`} onClick={() => void approve()}>
          {approving ? 'Đang xử lý…' : `Phê duyệt đơn đã chọn (${checked.size})`}
        </AppButton>
        <span id="mrqc-don-xin-approve-hint" className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600">
          {/* MRQC r60 S3: gợi ý describedby nói lý do nút đang
              khóa theo đúng trạng thái (mẫu nút In vòng 59),
              trước câu luồng gốc — aria-disabled trơ không cho
              biết phải chọn đơn hay chờ phê duyệt xong. */}
          {approving
            ? 'Chưa phê duyệt được vì đang phê duyệt các đơn đã chọn; vui lòng chờ kết quả. '
            : checked.size === 0
              ? 'Chưa phê duyệt được vì chưa chọn đơn nào; hãy tích chọn ít nhất một đơn chưa phê duyệt trong bảng. '
              : ''}
          Phê duyệt qua hệ thống trung tâm trước rồi cập nhật trạng thái cục bộ, đúng luồng gốc.
        </span>
      </div>
    </div>
  );
}
