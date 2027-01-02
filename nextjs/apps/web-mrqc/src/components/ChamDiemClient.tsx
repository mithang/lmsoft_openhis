'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { dedupeDropdownOptions } from '@/lib/dropdown-options';
import { dedupeRowsByTrimmedCode, objectRows, qxsInputValue, scalarFormText, scalarNumber, trimmedCode, uniqueRowKey } from '@/lib/code-match';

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

// MRQC r45 S2: tên trong nhãn dropdown loại mẫu — rỗng/toàn
// khoảng trắng/sai kiểu hiện fallback tiếng Việt có dấu thay
// vì "—"/mã thô trần, tên đệm khoảng trắng (cột char) trim
// trước khi hiện để nhãn ô chọn không dài đệm trên mobile.
// MRQC r60 S2: ô bảng cũng qua nameLabel thay fmt() trần —
// rỗng hiện fallback có dấu, giá trị thật trim đệm cột char.
// MRQC r67 S2: gạch trần "-"/"—" đệm khoảng trắng cũng là
// placeholder như StaffByDuty vòng 65 — trước đây trim thành
// gạch trần hiện nguyên thay fallback có dấu; placeholder ở
// Bllx/Blmc/Id cũng không còn chặn mã/tên thật phía sau trong
// nhãn dropdown và mã placeholder không thành option chọn được.
function nameLabel(v: unknown, fallback: string): string {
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
    // Thứ tự lớp đảo để không đổi số đếm span ô bảng vòng 9.
    <span className="[overflow-wrap:anywhere] break-words">{s}</span>
  );
}

/**
 * Chấm điểm QC (MedicalCenter/ScoreFrom + Getybbxbldata + SaveScoreDate
 * gốc, dot-143): tải hạng mục theo loại mẫu + điểm đã chấm của hồ sơ,
 * nhập số lỗi (qxs) từng hạng mục, lưu thật qua MRQC.API. dot-1562: empty
 * chỉ kết luận cho đúng loại mẫu + số nhập viện đã tải thành công; chưa
 * tải/lỗi tải (kể cả lỗi tải danh sách loại mẫu) hiện riêng kèm thử lại,
 * và tải lại sau khi lưu không xóa thông báo lưu thành công. dot-1616:
 * race guard tải bảng + danh sách loại mẫu, HTTP lỗi/body rỗng là lỗi,
 * thử lại đúng điều kiện của lần yêu cầu lỗi, lưu theo loại mẫu + hồ sơ
 * ĐÃ TẢI (loadedFor) chứ không theo ô nhập vừa sửa chưa tải lại — tránh
 * ghi điểm của bảng này sang hồ sơ/loại mẫu khác.
 */
export function ChamDiemClient({ initialZyh }: { initialZyh?: string }) {
  const [types, setTypes] = useState<{ value: string; label: string }[]>([]);
  const [bllx, setBllx] = useState('');
  const [blmc, setBlmc] = useState('');
  // MRQC r42 S2: initialZyh trắng/rỗng từ URL như vắng mặt, lùi
  // mặc định — trước đây ô hiện trắng nhưng giữ giá trị đệm.
  // MRQC r60 S2: initialZyh đệm khoảng trắng hai đầu cũng trim
  // trước khi vào ô, không giữ đệm trong ô Số nhập viện.
  // MRQC r74 S2: initialZyh gạch trần "-"/" — " cũng như vắng
  // mặt lùi mặc định, không vào ô thành số nhập viện giả.
  const [zyh, setZyh] = useState(nameLabel(initialZyh, '') || '01000');
  const [rows, setRows] = useState<Row[]>([]);
  const [qxs, setQxs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  // MRQC r14 S3: ref khóa lưu điểm — nút aria-disabled giữ focus
  // nên chặn gửi trùng tại handler thay disabled tự khóa.
  const savingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  // MRQC r7 S3: khóa dòng có ô Số lỗi đang sai — gắn aria-invalid +
  // aria-describedby tới lỗi chung đúng dòng đó, không đánh dấu cả bảng.
  const [invalidQxsKey, setInvalidQxsKey] = useState<string | null>(null);
  // MRQC r8 S3: ô điều kiện tải đang thiếu (loại mẫu/số nhập viện) —
  // gắn aria-invalid + describedby tới lỗi tải; lỗi máy chủ không giữ dấu.
  const [loadFieldError, setLoadFieldError] = useState<'bllx' | 'zyh' | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [typesError, setTypesError] = useState<string | null>(null);
  // MRQC r25 S3: trạng thái đang tải danh mục loại mẫu + ref chặn
  // gửi trùng và ô chọn để trả focus khi thử lại thành công.
  const [typesLoading, setTypesLoading] = useState(false);
  const typesLoadingRef = useRef(false);
  const typesSelectRef = useRef<HTMLSelectElement | null>(null);
  // MRQC r26 S3: nút Thử lại tải bảng + dòng đếm kết quả — thử lại
  // thành công chuyển focus tới dòng đếm thay vì rơi về body.
  const loadRetryRef = useRef<HTMLButtonElement | null>(null);
  const resultCountRef = useRef<HTMLParagraphElement | null>(null);
  // MRQC r68 S3: vùng bảng + nút Lưu để cứu focus khi tải lại
  // thay bảng bằng LoadingState (mẫu PatientSearch vòng 66).
  const resultAreaRef = useRef<HTMLDivElement | null>(null);
  // MRQC r51 S3: thông báo lưu thành công nhận focus sau lưu —
  // nút Lưu chỉ mount khi còn dòng, tải lại rỗng/lỗi thì nút
  // đang focus tháo khỏi DOM và focus rơi về body.
  const messageRef = useRef<HTMLParagraphElement | null>(null);
  // MRQC r35 S3: ô số nhập viện + từng ô Số lỗi theo khóa dòng
  // — lỗi nhập chuyển focus về ô sai đầu tiên thay vì để focus
  // ở nút gửi; ô loại mẫu dùng chung typesSelectRef.
  const zyhRef = useRef<HTMLInputElement | null>(null);
  const qxsRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [loadedFor, setLoadedFor] = useState<{ bllx: string; zyh: string } | null>(null);
  const [requestedFor, setRequestedFor] = useState<{ bllx: string; zyh: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const seqRef = useRef(0);
  const typesSeqRef = useRef(0);

  const loadTypes = useCallback(async (fromRetry = false) => {
    // MRQC r25 S3: không xóa lỗi lúc bắt đầu — khối lỗi kèm nút
    // Thử lại đang focus phải còn mounted suốt lúc thử lại, chỉ
    // xóa khi tải thành công (lỗi lại thì cập nhật chữ tại chỗ).
    if (typesLoadingRef.current) return;
    typesLoadingRef.current = true;
    setTypesLoading(true);
    const seq = ++typesSeqRef.current;
    try {
      const res = await fetch('/api/qc/cay-loai-mau');
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        data?: { types?: Row[]; templates?: Row[] };
        error?: string;
      } | null;
      if (seq !== typesSeqRef.current) return;
      // dot-1642: ok:true nhưng data/types/templates sai shape là lỗi tải
      // (như BllxTree/HangMucTypes dot-1629), không nuốt thành danh sách
      // loại mẫu trống / crash for..of khi types là object.
      const data = json?.data;
      const typeRows = objectRows<Row>(data?.types); // dot-2145
      const templateRows = objectRows<Row>(data?.templates);
      if (!res.ok || json?.ok !== true || typeRows === null || templateRows === null)
        throw new Error(nameLabel(json?.error, `Không tải được danh sách loại mẫu bệnh án (HTTP ${res.status})`));
      const opts: { value: string; label: string }[] = [];
      for (const t of typeRows) {
        // dot-2053: Id object/bool không thành option '[object Object]'.
        const id = nameLabel(t.Id, '');
        if (id) opts.push({ value: id, label: `${nameLabel(t.Bllxmc, '(không rõ tên loại mẫu)')} (${nameLabel(t.Bllx, '') || id})` });
      }
      for (const t of templateRows) {
        // dot-1960: Id trắng chặn MbId thật qua ??, mẫu mất khỏi dropdown.
        const id = nameLabel(t.Id, '') || nameLabel(t.MbId, '');
        if (id) opts.push({ value: id, label: `Mẫu: ${nameLabel(t.Blmc, '') || nameLabel(t.Mbmc, `(không rõ tên mẫu, mã ${id})`)}` }); // dot-2053
      }
      // dot-1912: dedupe mã loại mẫu đã trim (types/templates đệm char
      // trùng nhau thành option trùng; BFF cham-diem trim bllx).
      setTypes(dedupeDropdownOptions(opts));
      setTypesError(null);
      // MRQC r25 S3: thử lại thành công thì nút Thử lại biến mất
      // theo khối lỗi — chuyển focus tới ô chọn vừa có dữ liệu
      // thay vì rơi về body; lần tải đầu không chuyển focus.
      if (fromRetry) requestAnimationFrame(() => typesSelectRef.current?.focus());
    } catch (e) {
      if (seq !== typesSeqRef.current) return;
      setTypesError(friendlyErrorMessage(e, 'Không tải được danh sách loại mẫu bệnh án'));
      setTypes([]);
    } finally {
      if (seq === typesSeqRef.current) {
        typesLoadingRef.current = false;
        setTypesLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadTypes();
  }, [loadTypes]);

  async function load(target?: { bllx: string; zyh: string }) {
    const requested = target ?? { bllx, zyh };
    // dot-1676: chưa chọn loại mẫu (mặc định '')/xóa trống số nhập
    // viện mà Tải thì trước đây bảng rỗng giả + loadedFor rỗng; chặn
    // tại client kèm hướng dẫn, BFF GET cũng chặn 400.
    // MRQC r77 S2: mã gạch trần "-"/" — " nhập trực tiếp cũng như
    // trống — qua nameLabel như nhãn dropdown vòng 67, trước đây
    // trim() cho tải và thành đích lưu BlmbId/Zyh gạch trần.
    if (!nameLabel(requested.bllx, '') || !nameLabel(requested.zyh, '')) {
      setLoadFieldError(!nameLabel(requested.bllx, '') ? 'bllx' : 'zyh');
      setLoadError('Vui lòng chọn loại mẫu bệnh án và nhập số nhập viện trước khi tải bảng chấm điểm');
      setLoadedFor(null);
      setRows([]);
      requestAnimationFrame(() => (!nameLabel(requested.bllx, '') ? typesSelectRef.current : zyhRef.current)?.focus());
      return;
    }
    const seq = ++seqRef.current;
    // MRQC r68 S3: tải lại thay bảng bằng LoadingState, tải lỗi
    // tháo luôn nút Lưu — focus đang ở ô Số lỗi/nút Lưu chuyển
    // sang dòng đếm status luôn mounted trước khi bật loading,
    // không rơi về body; focus ở biểu mẫu/nút Thử lại giữ nguyên.
    const active = document.activeElement;
    if (active && resultAreaRef.current?.contains(active)) resultCountRef.current?.focus();
    // MRQC r26 S3: không xóa lỗi lúc bắt đầu — khối lỗi kèm nút
    // Thử lại đang focus phải còn mounted suốt lúc thử lại, chỉ
    // xóa khi tải thành công (lỗi lại thì cập nhật chữ tại chỗ).
    setLoading(true);
    setRequestedFor(requested);
    try {
      const res = await fetch(`/api/qc/cham-diem?bllx=${encodeURIComponent(requested.bllx)}&zyh=${encodeURIComponent(requested.zyh)}`);
      const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: Row[]; error?: string } | null;
      if (seq !== seqRef.current) return;
      const dataRows = objectRows<Row>(json?.data); // dot-2145
      if (!res.ok || json?.ok !== true || dataRows === null)
        throw new Error(nameLabel(json?.error, `Không tải được bảng chấm điểm (HTTP ${res.status})`));
      // dot-1919: dedupe dòng theo Code đã trim giữ dòng đầu — hai
      // dòng '1'/'1   ' trước đây hai ô qxs riêng rồi BFF trim Code +
      // kiểm trùng sau trim từ chối cả lần lưu.
      // dot-1952: dedupe giữ mọi dòng Code trắng/vắng (ScoreItemSchema
      // Code nullableStr) nhưng qxs khóa theo Code đã trim nên các
      // dòng đó chung khóa '' — init ghi đè nhau, gõ số lỗi một dòng
      // gương sang mọi dòng trắng, entity gửi cùng qxs. Nay khóa qxs
      // là uniqueRowKey(Code, chỉ số) gắn lúc tải (__qxsKey, không
      // vào entity vì entity map tường minh từng trường); Code gửi
      // đi vẫn là mã trim như dot-1919, dòng trùng vẫn hiện.
      // dot-1996: spread Row (Record<string, unknown>) làm TS mất index
      // signature, deduped chỉ còn {__qxsKey: string} nên r.qxs TS2339;
      // annotate tường minh giữ cả trường gốc lẫn khóa qxs.
      const deduped: Array<Row & { __qxsKey: string }> = dedupeRowsByTrimmedCode(dataRows, 'Code').map((r, i) => ({
        ...r,
        __qxsKey: uniqueRowKey(r.Code, i),
      }));
      setRows(deduped);
      setInvalidQxsKey(null);
      setLoadError(null);
      setLoadFieldError(null);
      setLoadedFor(requested);
      // MRQC r26 S3: thử lại thành công thì nút Thử lại biến mất
      // theo khối lỗi — focus vẫn ở nút đó thì chuyển tới dòng
      // đếm kết quả; tải bằng nút gửi không chuyển focus.
      if (document.activeElement === loadRetryRef.current)
        requestAnimationFrame(() => resultCountRef.current?.focus());
      const init: Record<string, string> = {};
      // dot-2053: qxs mảng [2]/bool/object không điền số lỗi giả;
      // vắng -> 0 như cũ, rác -> '' để validate chặn + người dùng nhập lại.
      for (const r of deduped)
        init[r.__qxsKey] =
          r.qxs === null || r.qxs === undefined ? '0' : scalarNumber(r.qxs) === null ? '' : String(scalarNumber(r.qxs));
      setQxs(init);
    } catch (e) {
      if (seq !== seqRef.current) return;
      // MRQC r26 S3: lỗi máy chủ không giữ dấu trường (mẫu vòng 8).
      setLoadFieldError(null);
      setLoadError(friendlyErrorMessage(e, 'Không kết nối được máy chủ'));
      setLoadedFor(null);
      setRows([]);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  async function save() {
    if (savingRef.current) return;
    // dot-321: ô Số lỗi nằm ngoài form nên min/max gốc không chặn khi bấm nút; chặn trống/âm/vượt 20 tiếng Việt, không gọi API.
    // dot-2101: Number(v) trần nhận hex/scientific ("0x10"/"1e1")
    // thành số lỗi giả — qxsInputValue chỉ nguyên thập phân 0..20
    // đúng spec gốc int? + BFF zod (xem code-match).
    const bad = rows.find((r) => qxsInputValue(qxs[String(r.__qxsKey)]) === null);
    if (bad) { setInvalidQxsKey(String(bad.__qxsKey)); setError(`Trường Số lỗi hạng mục ${nameLabel(bad.Code, '(không rõ mã hạng mục)')} phải là số nguyên từ 0 đến 20`); setMessage(null); requestAnimationFrame(() => qxsRefs.current[String(bad.__qxsKey)]?.focus()); return; }
    if (!loadedFor) { setError('Chưa tải bảng chấm điểm thành công — tải bảng rồi mới lưu được'); setMessage(null); return; }
    // dot-2053: Name/Remark/Score echo dòng gốc mà rác (object/
    // bool/mảng) thì chặn lưu thay vì gửi '[object Object]'/điểm
    // NaN-null ghi đè hạng mục thật.
    const badText = (v: unknown) =>
      v !== null && v !== undefined && typeof v !== 'string' && !(typeof v === 'number' && Number.isFinite(v));
    const badEcho = rows.find(
      (r) => badText(r.Name) || badText(r.Remark) || scalarNumber(r.Score ?? 0) === null,
    );
    if (badEcho) { setError(`Dữ liệu hạng mục ${nameLabel(badEcho.Code, '(không rõ mã hạng mục)')} không hợp lệ — tải lại bảng rồi thử lại`); setMessage(null); return; }
    // dot-1616: đích ghi là loại mẫu + hồ sơ của bảng đã tải, không phải ô nhập hiện tại.
    const { bllx: saveBllx, zyh: saveZyh } = loadedFor;
    savingRef.current = true;
    setSaving(true);
    setInvalidQxsKey(null);
    setError(null);
    setMessage(null);
    try {
      const entity = rows.map((r) => ({
        // MRQC r77 S2: mã hạng mục gạch trần echo thành trống như
        // mã trắng/vắng, không gửi mã placeholder "-".
        Code: nameLabel(r.Code, ''),
        Name: scalarFormText(r.Name),
        Remark: scalarFormText(r.Remark),
        Score: scalarNumber(r.Score ?? 0) ?? 0,
        qxs: qxsInputValue(qxs[String(r.__qxsKey)]) ?? 0,
        BlmbId: saveBllx,
        Zyh: saveZyh,
      }));
      const res = await fetch('/api/qc/cham-diem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity, bllx: saveBllx, blmc, zyh: saveZyh }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; error?: string } | null;
      if (!res.ok || json?.ok !== true) throw new Error(nameLabel(json?.error, 'Lưu điểm chấm thất bại'));
      setMessage(`${nameLabel(json.message, 'Đã lưu điểm chấm')} (loại mẫu ${trimmedCode(saveBllx)}, số nhập viện ${trimmedCode(saveZyh)})`);
      await load(loadedFor);
      // MRQC r51 S3: như HangMuc/DonXin — focus về thông báo kết
      // quả, không phụ thuộc nút Lưu còn mounted sau tải lại.
      messageRef.current?.focus();
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Lưu điểm chấm thất bại'));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  // MRQC r9 S2: w-full + min-w-0 + max-w-full — ô chọn loại mẫu không
  // còn lấy bề rộng nội tại theo nhãn option dài nhất ép tràn ngang
  // mobile 53px (vòng 8); vẫn đích chạm 44px, chữ text-base.
  const inputCls =
    'min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';

  return (
    <div className="mt-4 min-w-0 max-w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (loading) return;
          setMessage(null);
          setError(null);
          void load();
        }}
        className="flex min-w-0 max-w-full flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"
        role="search"
        aria-label="Biểu mẫu tải bảng chấm điểm kiểm soát chất lượng"
      >
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Loại mẫu bệnh án
            <select ref={typesSelectRef} name="bllx" autoComplete="off" value={bllx} onChange={(e) => { setBllx(e.target.value); if (loadFieldError === 'bllx') { setLoadFieldError(null); setLoadError(null); } }} aria-invalid={loadFieldError === 'bllx' ? true : undefined} aria-describedby={loadFieldError === 'bllx' ? 'mrqc-cham-diem-load-error' : undefined} className={inputCls}>
              <option value="">— Chọn loại mẫu —</option>
              {types.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Hoặc nhập mã loại mẫu trực tiếp
            <input name="bllxDirect" autoComplete="off" enterKeyHint="search" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={bllx} onChange={(e) => { setBllx(e.target.value); if (loadFieldError === 'bllx') { setLoadFieldError(null); setLoadError(null); } }} aria-invalid={loadFieldError === 'bllx' ? true : undefined} aria-describedby={loadFieldError === 'bllx' ? 'mrqc-cham-diem-load-error' : undefined} placeholder="Mã loại mẫu bệnh án" aria-label="Hoặc nhập mã loại mẫu trực tiếp (Mã loại mẫu bệnh án)" className={inputCls} />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Số nhập viện
            <input ref={zyhRef} name="zyh" autoComplete="off" enterKeyHint="search" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={zyh} onChange={(e) => { setZyh(e.target.value); if (loadFieldError === 'zyh') { setLoadFieldError(null); setLoadError(null); } }} aria-invalid={loadFieldError === 'zyh' ? true : undefined} aria-describedby={loadFieldError === 'zyh' ? 'mrqc-cham-diem-load-error' : undefined} className={inputCls} />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Tên hồ sơ
            <input name="blmc" autoComplete="off" enterKeyHint="search" value={blmc} onChange={(e) => setBlmc(e.target.value)} placeholder="Tên văn bản hồ sơ" aria-label="Tên hồ sơ (Tên văn bản hồ sơ)" className={inputCls} />
          </label>
        </div>
        {/* MRQC r31 S2: khối bọc nút co theo bề ngang mobile. */}
        <div className="min-w-0 max-w-full">
          {/* MRQC r51 S3: Label-in-Name khi bận — aria-label bắt
              đầu bằng chữ đang hiện + ngữ cảnh tải (mẫu vòng 49).
              MRQC r76 S3: nút khóa khi đang tải kèm
              aria-describedby tới vùng status dòng đếm nói lý do
              khóa (đang tải/thử lại/tải lại) như SysConfigClient
              vòng 75 — trước đây aria-disabled trơ, chỉ nghe tên
              nút đổi + "mờ". */}
          <AppButton type="submit" aria-disabled={loading || undefined} aria-busy={loading || undefined} className={loading ? 'cursor-not-allowed opacity-50' : ''} aria-describedby={loading ? 'mrqc-cham-diem-result-status' : undefined} aria-label={loading ? 'Đang xử lý… tải bảng chấm điểm' : undefined}>
            {loading ? 'Đang xử lý…' : 'Tải bảng chấm điểm'}
          </AppButton>
        </div>
      </form>

      {/* MRQC r46 S3: khối lỗi tải luôn mounted (sr-only khi
          trống) như DonXinClient vòng 42 — vùng role="alert"
          chèn kèm nội dung không thông báo tin cậy; nút Thử lại
          ngoài vùng alert, chỉ hiện khi có lỗi nên không focus
          được lúc khối đang ẩn, và còn mounted suốt lúc thử lại
          vì lỗi không bị xóa lúc bắt đầu tải. */}
      {/* MRQC r62 S3: nút Thử lại còn mounted + đang focus suốt
          lúc thử lại — khi bận chữ hiện + tên truy cập đổi sang
          "Đang xử lý… thử lại …" (Label-in-Name, mẫu vòng
          53/55/60), không còn hiện "Thử lại" như còn bấm được. */}
      {/* MRQC r76 S3: vùng status sr-only luôn mounted nói lý do
          khóa nút Thử lại loại mẫu (khối lỗi giữ nguyên thông điệp
          cũ suốt lúc thử lại nên không nói được đang chờ gì) và
          thông báo tải đầu danh sách loại mẫu; nút bị khóa trỏ
          aria-describedby tới đây, rảnh thì bỏ (mẫu vòng 70/75). */}
      <span id="mrqc-cham-diem-types-status" role="status" className="sr-only">
        {typesLoading ? (typesError ? 'Đang thử lại tải danh sách loại mẫu bệnh án, vui lòng chờ…' : 'Đang tải danh sách loại mẫu bệnh án…') : ''}
      </span>
      <div className={typesError ? 'mt-4 flex min-w-0 break-words [overflow-wrap:anywhere] flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>
        <span role="alert">{typesError ? `${typesError} Danh sách loại mẫu trống ở đây không có nghĩa là chưa có loại mẫu nào — vẫn nhập mã trực tiếp được.` : ''}</span>
        {typesError ? (
          <button type="button" aria-label={typesLoading ? 'Đang xử lý… thử lại tải danh sách loại mẫu bệnh án' : 'Thử lại tải danh sách loại mẫu bệnh án'} aria-disabled={typesLoading || undefined} aria-busy={typesLoading || undefined} aria-describedby={typesLoading ? 'mrqc-cham-diem-types-status' : undefined} className={`min-h-[44px] rounded-md border border-red-300 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-[44px] max-w-full${typesLoading ? ' cursor-not-allowed opacity-50' : ''}`}
            onClick={() => { if (!typesLoading) void loadTypes(true); }}>{typesLoading ? 'Đang xử lý…' : 'Thử lại'}</button>
        ) : null}
      </div>
      <div className={loadError ? 'mt-4 flex min-w-0 break-words [overflow-wrap:anywhere] flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>
        <span role="alert"><span id="mrqc-cham-diem-load-error">{loadError ? `${loadError} Bảng trống ở đây không có nghĩa là loại mẫu chưa có hạng mục chấm điểm.` : ''}</span></span>
        {loadError ? (
          <button type="button" ref={loadRetryRef} aria-label={loading ? 'Đang xử lý… thử lại tải bảng chấm điểm' : 'Thử lại tải bảng chấm điểm'} aria-disabled={loading || undefined} aria-busy={loading || undefined} aria-describedby={loading ? 'mrqc-cham-diem-result-status' : undefined} className={`min-h-[44px] rounded-md border border-red-300 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-[44px] max-w-full${loading ? ' cursor-not-allowed opacity-50' : ''}`}
            onClick={() => { if (!loading) void load(requestedFor ?? undefined); }}>{loading ? 'Đang xử lý…' : 'Thử lại'}</button>
        ) : null}
      </div>
      {/* MRQC r35 S3: vùng sống luôn mounted, trống sr-only. */}
      <p id="mrqc-cham-diem-error" className={error ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'} role="alert">
        {error ?? ''}
      </p>
      <p ref={messageRef} tabIndex={-1} className={message ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-[#003087] bg-white px-3 py-2 text-sm text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role="status">
        {message ?? ''}
      </p>
      <p className={loadedFor && (trimmedCode(loadedFor.bllx) !== trimmedCode(bllx) || trimmedCode(loadedFor.zyh) !== trimmedCode(zyh)) ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-amber-800' : 'sr-only'} role="status">
        {loadedFor && (trimmedCode(loadedFor.bllx) !== trimmedCode(bllx) || trimmedCode(loadedFor.zyh) !== trimmedCode(zyh)) ? `Ô loại mẫu/số nhập viện đã thay đổi nhưng chưa tải lại; bảng bên dưới và nút Lưu vẫn thuộc loại mẫu ${trimmedCode(loadedFor.bllx)}, số nhập viện ${trimmedCode(loadedFor.zyh)} đã tải.` : ''}
      </p>

      {/* MRQC r68 S3: dòng đếm luôn mounted điền chữ đang tải/
          thử lại (sr-only) thay vì trống suốt lúc chờ. MRQC r76
          S3: div bọc có id làm đích aria-describedby lý do khóa
          cho nút Tải bảng/Thử lại, thẻ p cũ nguyên văn. */}
      <div id="mrqc-cham-diem-result-status">
      <p ref={resultCountRef} tabIndex={-1} className={loadedFor && !loadError ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role="status">
        {loading && loadError
          ? 'Đang thử lại tải bảng chấm điểm…'
          : loading && loadedFor === null
            ? 'Đang tải bảng chấm điểm…'
            : loadedFor && !loadError ? <>Số hạng mục chấm điểm trong dữ liệu trả về cho loại mẫu {trimmedCode(loadedFor.bllx)}, số nhập viện {trimmedCode(loadedFor.zyh)}: {rows.length}{loading ? ' — đang tải lại, bảng bên dưới là của lần tải trước' : ''}</> : ''}
      </p>
      </div>

      {/* MRQC r68 S3: div bọc không lớp cho cứu focus ở load() —
          thẻ khung bảng/nút Lưu cũ nguyên văn, không đổi bố cục. */}
      <div ref={resultAreaRef}>
      {/* MRQC r9 S2: khung cuộn ngang riêng, bảng không đẩy trang tràn mobile. */}
      <div className="mt-4 min-w-0 max-w-full overflow-x-auto">
        <AppTable
          caption="Bảng chấm điểm kiểm soát chất lượng"
          columns={[
            { key: 'code', header: 'Mã hạng mục', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.Code, '(không rõ mã hạng mục)'))}</span> },
            { key: 'name', header: 'Tên hạng mục', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.Name, '(không rõ tên hạng mục)'))}</span> },
            { key: 'score', header: 'Điểm trừ mỗi lỗi', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.Score, '(không rõ điểm trừ mỗi lỗi)'))}</span> },
            {
              key: 'qxs',
              header: 'Số lỗi',
              render: (r: Row) => (
                <input
                  ref={(el) => { qxsRefs.current[String(r.__qxsKey)] = el; }}
                  name={`qxs-${String(r.__qxsKey)}`} autoComplete="off" enterKeyHint="done"
                  required
                  type="number"
                  min="0"
                  max="20"
                  step="1"
                  inputMode="numeric"
                  aria-label={`Số lỗi hạng mục ${nameLabel(r.Code, '(không rõ mã hạng mục)')} ${nameLabel(r.Name, '(không rõ tên hạng mục)')}, nhập từ 0 đến 20`}
                  value={qxs[String(r.__qxsKey)] ?? '0'}
                  onChange={(e) => { setQxs({ ...qxs, [String(r.__qxsKey)]: e.target.value }); if (invalidQxsKey === String(r.__qxsKey)) { setInvalidQxsKey(null); setError(null); } }}
                  aria-invalid={invalidQxsKey === String(r.__qxsKey) ? true : undefined}
                  aria-describedby={invalidQxsKey === String(r.__qxsKey) ? 'mrqc-cham-diem-error' : undefined}
                  className="min-h-[44px] w-24 rounded-md border border-slate-300 px-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] max-w-full min-w-0"
                />
              ),
            },
            { key: 'remark', header: 'Ghi chú', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.Remark, '(không rõ ghi chú)'))}</span> },
          ]}
          rows={rows}
          loading={loading}
          // dot-1948: dedupe giữ mọi dòng Code trắng; khóa cũ row-i còn đụng Code thật 'row-i' — khóa trim + chỉ số.
          getRowKey={(r: Row, i: number) => uniqueRowKey(r.Code, i)}
          emptyTitle={
            loadError
              ? 'Chưa tải được bảng chấm điểm'
              : loadedFor !== null && trimmedCode(loadedFor.bllx) === trimmedCode(bllx) && trimmedCode(loadedFor.zyh) === trimmedCode(zyh) && trimmedCode(bllx) !== ''
                ? 'Chưa có hạng mục chấm điểm'
                : 'Chưa tải bảng chấm điểm'
          }
          emptyDescription={
            loadError
              ? 'Kiểm tra lỗi phía trên rồi bấm Thử lại hoặc Tải bảng chấm điểm.'
              : loadedFor !== null && trimmedCode(loadedFor.bllx) === trimmedCode(bllx) && trimmedCode(loadedFor.zyh) === trimmedCode(zyh) && trimmedCode(bllx) !== ''
                ? 'Loại mẫu và hồ sơ đã chọn chưa có hạng mục chấm điểm trong dữ liệu trả về. Loại mẫu chưa có hạng mục thì thêm ở trang Hạng mục QC trước.'
                : 'Chọn loại mẫu bệnh án và số nhập viện rồi bấm Tải bảng chấm điểm.'
          }
        />
      </div>

      {/* MRQC r76 S3: vùng status sr-only luôn mounted (ngoài điều
          kiện rows) nói lý do khóa nút Lưu — thông báo đã lưu bị
          xóa khi bắt đầu lưu nên không còn câu nào để trỏ tới;
          nút bị khóa aria-describedby tới đây, rảnh thì bỏ (mẫu
          SysConfigClient vòng 75). */}
      <span id="mrqc-cham-diem-save-status" role="status" className="sr-only">
        {saving ? 'Đang lưu điểm chấm, vui lòng chờ…' : ''}
      </span>
      {rows.length > 0 ? (
        <div className="mt-4 min-w-0 max-w-full">
          <AppButton type="button" aria-label={saving ? 'Đang xử lý… lưu điểm chấm' : undefined} aria-disabled={saving || undefined} aria-busy={saving || undefined} aria-describedby={saving ? 'mrqc-cham-diem-save-status' : undefined} className={saving ? 'cursor-not-allowed opacity-50' : ''} onClick={() => void save()}>
            {saving ? 'Đang xử lý…' : 'Lưu điểm chấm'}
          </AppButton>
        </div>
      ) : null}
      </div>
    </div>
  );
}
