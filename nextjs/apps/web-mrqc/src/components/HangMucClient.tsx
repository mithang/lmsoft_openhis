'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { dedupeDropdownOptions } from '@/lib/dropdown-options';
import { isActionableRowId, isScorePrecisionLost, objectRows, scalarNumber, trimmedCode, uniqueRowKey } from '@/lib/code-match';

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
    <span className="break-words [overflow-wrap:anywhere]">{s}</span>
  );
}

interface TypeOption {
  value: string;
  label: string;
}

/**
 * Bảo trì hạng mục QC (SysItem/Index + Form gốc, dot-143): chọn loại mẫu
 * bệnh án (cây loại thật), danh sách hạng mục GetZkxmList, thêm/sửa
 * SubmitForm, xóa ZkDetailDel — ghi thật qua MRQC.API. dot-1550: empty chỉ
 * kết luận cho loại mẫu đã tải thành công; chưa tải/lỗi tải hiện riêng,
 * không khẳng định tĩnh dữ liệu mẫu chưa có hạng mục. dot-1616: lỗi tải
 * danh sách loại mẫu không bị nuốt (kèm thử lại), race guard, HTTP lỗi/
 * body rỗng là lỗi ở mọi thao tác, thử lại đúng lần yêu cầu lỗi, lưu/xóa
 * tải lại theo loại mẫu đã tải (không theo ô vừa đổi chưa tải lại), xóa
 * có xác nhận nêu tên hạng mục và chặn bấm đúp.
 */
export function HangMucClient() {
  const [types, setTypes] = useState<TypeOption[]>([]);
  const [blmbId, setBlmbId] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  // MRQC r14 S3: ref khóa lưu hạng mục — nút aria-disabled giữ
  // focus nên chặn gửi trùng (Enter/bấm đúp) tại handler.
  const savingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [requestedFor, setRequestedFor] = useState<string | null>(null);
  const [typesError, setTypesError] = useState<string | null>(null);
  // MRQC r25 S3: trạng thái đang tải danh mục loại mẫu + ref chặn
  // gửi trùng và ô chọn để trả focus khi thử lại thành công.
  const [typesLoading, setTypesLoading] = useState(false);
  const typesLoadingRef = useRef(false);
  const typesSelectRef = useRef<HTMLSelectElement | null>(null);
  // MRQC r26 S3: nút Thử lại tải danh sách + dòng đếm kết quả —
  // thử lại thành công chuyển focus tới dòng đếm thay vì body.
  const loadRetryRef = useRef<HTMLButtonElement | null>(null);
  const resultCountRef = useRef<HTMLParagraphElement | null>(null);
  // MRQC r68 S3: vùng bảng để cứu focus khi tải lại thay bảng
  // bằng LoadingState (mẫu PatientSearch vòng 66).
  const resultAreaRef = useRef<HTMLDivElement | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  // dot-1969: dòng đang xóa theo identity — hai dòng trùng Id trước
  // đây cùng hiện 'Đang xóa…' dù chỉ một dòng bị xóa.
  const [removingRow, setRemovingRow] = useState<Row | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const seqRef = useRef(0);
  const typesSeqRef = useRef(0);
  const [form, setForm] = useState({ Id: '', Name: '', Bllmbmc: '', zklx: '', Score: '0', Remark: '', Px: '' });
  // MRQC r7 S3: trường đang sai khi kiểm tra tại chỗ — gắn aria-invalid
  // + aria-describedby tới lỗi chung; lỗi máy chủ không đánh dấu trường.
  const [fieldError, setFieldError] = useState<string | null>(null);
  // MRQC r9 S3: nút Sửa của dòng + tiêu đề biểu mẫu sửa — bấm Sửa
  // chuyển focus tới tiêu đề (thông báo đang sửa hạng mục nào),
  // Hủy sửa trả focus về nút Sửa thay vì rơi về body.
  const editTriggerRef = useRef<HTMLButtonElement | null>(null);
  // MRQC r10 S3: lưu/xóa xong nút đang focus bị disabled/biến mất
  // theo dòng đã xóa — chuyển focus tới thông báo kết quả.
  const messageRef = useRef<HTMLParagraphElement | null>(null);
  const editHeadingRef = useRef<HTMLHeadingElement | null>(null);
  // MRQC r35 S3: ref từng ô biểu mẫu + lỗi kiểm tra tại chỗ
  // chuyển focus về ô sai đầu tiên (sau khi aria-invalid/
  // describedby đã gắn) thay vì để focus ở nút gửi; ô loại mẫu
  // dùng chung typesSelectRef của ô chọn ở biểu mẫu tải.
  const fieldRefs = useRef<Record<string, HTMLInputElement | HTMLSelectElement | null>>({});
  const focusField = (field: string) => {
    requestAnimationFrame(() => (field === 'blmbId' ? typesSelectRef.current : fieldRefs.current[field])?.focus());
  };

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
      // dot-1642: như ChamDiemClient — data sai shape là lỗi tải, không
      // nuốt thành danh sách loại mẫu trống / crash for..of.
      const data = json?.data;
      const typeRows = objectRows<Row>(data?.types); // dot-2145
      const templateRows = objectRows<Row>(data?.templates);
      if (!res.ok || json?.ok !== true || typeRows === null || templateRows === null)
        throw new Error(nameLabel(json?.error, `Không tải được danh sách loại mẫu bệnh án (HTTP ${res.status})`));
      const opts: TypeOption[] = [];
      for (const t of typeRows) {
        const id = nameLabel(t.Id, ''); // dot-2053
        if (id) opts.push({ value: id, label: `${nameLabel(t.Bllxmc, '(không rõ tên loại mẫu)')} (${nameLabel(t.Bllx, '') || id})` });
      }
      for (const t of templateRows) {
        // dot-1960: Id trắng chặn MbId thật qua ??, mẫu mất khỏi dropdown.
        const id = nameLabel(t.Id, '') || nameLabel(t.MbId, '');
        if (id) opts.push({ value: id, label: `Mẫu: ${nameLabel(t.Blmc, '') || nameLabel(t.Mbmc, `(không rõ tên mẫu, mã ${id})`)}` }); // dot-2053
      }
      // dot-1912: dedupe mã loại mẫu đã trim (types/templates đệm char
      // trùng nhau thành option trùng; BFF hang-muc trim blmbId/BlmbId).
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

  const load = useCallback(async (id: string) => {
    // MRQC r77 S2: mã loại mẫu trống/gạch trần "-"/" — " nhập
    // trực tiếp chặn tại client như ChamDiemClient — trước đây
    // vẫn bắn fetch và loadedFor gạch trần thành đích lưu/xóa
    // BlmbId gạch trần; mã thật giữ nguyên đã trim ở BFF.
    if (nameLabel(id, '') === '') {
      setFieldError('blmbId');
      setLoadError('Vui lòng chọn loại mẫu bệnh án trước khi tải hạng mục');
      setLoadedFor(null);
      setRows([]);
      requestAnimationFrame(() => typesSelectRef.current?.focus());
      return;
    }
    const seq = ++seqRef.current;
    // MRQC r68 S3: tải lại thay bảng bằng LoadingState — focus
    // đang ở nút Sửa/Xóa trong bảng chuyển sang dòng đếm status
    // luôn mounted trước khi bật loading, không rơi về body;
    // focus ở biểu mẫu/nút Thử lại/biểu mẫu sửa giữ nguyên.
    const active = document.activeElement;
    if (active && resultAreaRef.current?.contains(active)) resultCountRef.current?.focus();
    // MRQC r26 S3: không xóa lỗi lúc bắt đầu — khối lỗi kèm nút
    // Thử lại đang focus phải còn mounted suốt lúc thử lại, chỉ
    // xóa khi tải thành công (lỗi lại thì cập nhật chữ tại chỗ).
    setLoading(true);
    setRequestedFor(id);
    try {
      const res = await fetch(`/api/qc/hang-muc?blmbId=${encodeURIComponent(id)}`);
      const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: Row[]; error?: string } | null;
      if (seq !== seqRef.current) return;
      const dataRows = objectRows<Row>(json?.data); // dot-2145
      if (!res.ok || json?.ok !== true || dataRows === null)
        throw new Error(nameLabel(json?.error, `Không tải được hạng mục QC (HTTP ${res.status})`));
      setRows(dataRows);
      setLoadError(null);
      setLoadedFor(id);
      // MRQC r26 S3: thử lại thành công thì nút Thử lại biến mất
      // theo khối lỗi — focus vẫn ở nút đó thì chuyển tới dòng
      // đếm kết quả; tải bằng nút gửi không chuyển focus.
      if (document.activeElement === loadRetryRef.current)
        requestAnimationFrame(() => resultCountRef.current?.focus());
    } catch (e) {
      if (seq !== seqRef.current) return;
      setLoadError(friendlyErrorMessage(e, 'Không kết nối được máy chủ'));
      setLoadedFor(null);
      setRows([]);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (savingRef.current) return;
    // dot-289: chặn trống/số âm bằng thông báo tiếng Việt (form noValidate).
    const required: [string, string, string][] = [
      ['Name', form.Name, 'Tên hạng mục'], ['Bllmbmc', form.Bllmbmc, 'Tên loại mẫu'],
      ['zklx', form.zklx, 'Loại kiểm soát'], ['Score', form.Score, 'Điểm trừ'],
      ['Remark', form.Remark, 'Ghi chú'],
    ];
    // MRQC r78 S2: trường bắt buộc gõ trực tiếp chỉ là gạch
    // trần "-"/" — " qua nameLabel như mã vòng 77 (vòng 74 mới
    // chặn điền sẵn từ máy chủ) — kiểm trim() cũ lưu tên hạng
    // mục/tên loại mẫu/ghi chú gạch trần thành dữ liệu thật.
    const missing = required.find(([, v]) => !nameLabel(v, ''));
    if (missing) { setFieldError(missing[0]); setError(`Vui lòng nhập ${missing[2]}`); setMessage(null); focusField(missing[0]); return; }
    // dot-2098: echo "0x10"->16 qua Number() trần thành điểm/thứ
    // tự giả (prefill/state sửa); chỉ thập phân thuần, 1e2=100 ô
    // type=number là giá trị thật giữ như SSO dot-2094.
    const badNum = ([['Score', form.Score, 'Điểm trừ'], ['Px', form.Px, 'Thứ tự hiển thị']] as [string, string, string][])
      .find(([, v]) => v.trim() !== '' && (!/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(v.trim()) || !Number.isFinite(Number(v)) || Number(v) < 0));
    if (badNum) { setFieldError(badNum[0]); setError(`Trường ${badNum[2]} phải là số không âm`); setMessage(null); focusField(badNum[0]); return; }
    // dot-1681: Px là thứ tự hiển thị (ô step=1, form noValidate nên
    // gõ 1.5 vẫn qua) — BFF nay đòi số nguyên, chặn tại client kèm
    // hướng dẫn thay vì lỗi 400 chung.
    // dot-2094: Px int? gốc (ZkxmEntityVo) trần int32 + Score
    // decimal trần 7.9e28 như BFF dot-1804 — client finite/safe-
    // integer cho qua rồi BFF 400 chung; chặn tại client kèm nhãn.
    if (form.Px.trim() !== '' && (!Number.isSafeInteger(Number(form.Px)) || Number(form.Px) > 2147483647)) {
      setFieldError('Px'); setError('Trường Thứ tự hiển thị phải là số nguyên không âm'); setMessage(null); focusField('Px'); return;
    }
    if (Number(form.Score) > 7.9e28) {
      setFieldError('Score'); setError('Trường Điểm trừ vượt giới hạn số thập phân'); setMessage(null); focusField('Score'); return;
    }
    // dot-2123 (partial-fix77): Score decimal (ZkxmEntityVo.cs)
    // dưới trần 7.9e28 vẫn mất chính xác qua Number() ở payload
    // (9007199254740993 -> ...992) ghi điểm trừ sai lặng lẽ —
    // chặn kèm nhãn như decimal base-web dot-1914.
    if (isScorePrecisionLost(form.Score)) {
      setFieldError('Score'); setError('Trường Điểm trừ có quá nhiều chữ số thập phân, hệ thống không giữ đúng giá trị đã nhập'); setMessage(null); focusField('Score'); return;
    }
    // dot-1659: chưa chọn/tải loại mẫu mà lưu thì BlmbId rỗng tạo hạng
    // mục mồ côi không hiện ở danh sách nào (gốc chỉ thêm từ dòng loại
    // mẫu đã chọn); chặn tại client kèm hướng dẫn, BFF cũng chặn 400.
    // MRQC r77 S2: mã gạch trần cũng như chưa chọn — kiểm
    // nameLabel thay trim() để không lưu BlmbId "-".
    if (nameLabel(loadedFor ?? blmbId, '') === '') { setFieldError('blmbId'); setError('Vui lòng chọn loại mẫu bệnh án trước khi lưu hạng mục'); setMessage(null); focusField('blmbId'); return; }
    savingRef.current = true;
    setSaving(true);
    setFieldError(null);
    setError(null);
    setMessage(null);
    // dot-1616: hạng mục đang sửa thuộc loại mẫu đã tải; chưa tải lần nào
    // thì theo ô đang chọn (luồng thêm mới gốc).
    // MRQC r84 S2: mã đích lưu chuẩn hóa một lần qua nameLabel
    // như mã người nhận TinNhan vòng 82 — loadedFor từ ô nhập mã
    // trực tiếp đệm khoảng trắng trước đây đi nguyên văn vào
    // payload BlmbId và lần tải lại sau lưu, chỉ thông báo mới
    // trim; mã thật giữ nguyên đã trim, kiểm gạch trần ở trên
    // đã chặn mã placeholder nên đích không thành rỗng.
    const saveBlmbId = nameLabel(loadedFor ?? blmbId, '');
    try {
      // dot-2123 (partial-fix77): Id/Px int? (ZkxmEntityVo.cs) —
      // echo khoảng trắng qua validate trim rồi Number(' ')=0 ghi
      // Id/thứ tự 0 giả + czlx update thay insert/null (mẫu px
      // sso/pds dot-2121); trim trước Number/czlx.
      // MRQC r84 S2: payload chuẩn hóa Name/Bllmbmc/Remark qua
      // nameLabel như TinNhan vòng 83 — kiểm bắt buộc đã trim từ
      // vòng 78 và điền sẵn khi Sửa đã trim từ vòng 74, nhưng tên
      // hạng mục/tên loại mẫu/ghi chú gõ tay đệm khoảng trắng hai
      // đầu trước đây ghi nguyên đệm vào dữ liệu thật (BFF chỉ
      // trim BlmbId/Code, ba trường chữ chỉ refine không rỗng);
      // nay trim hai đầu, nội dung thật bên trong giữ nguyên, ô
      // nhập vẫn giữ nguyên văn người dùng đang gõ. zklx (ô chọn
      // 1/2) và Score/Px (số) ràng buộc sẵn, giữ đường cũ.
      const item = {
        Id: form.Id.trim() ? Number(form.Id.trim()) : null,
        BlmbId: saveBlmbId,
        Bllmbmc: nameLabel(form.Bllmbmc, ''),
        zklx: form.zklx,
        Name: nameLabel(form.Name, ''),
        Remark: nameLabel(form.Remark, ''),
        Score: Number(form.Score || 0),
        Px: form.Px.trim() ? Number(form.Px.trim()) : null,
        czlx: form.Id.trim() ? 'update' : 'insert',
      };
      const res = await fetch('/api/qc/hang-muc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; error?: string } | null;
      if (!res.ok || json?.ok !== true) throw new Error(nameLabel(json?.error, 'Lưu hạng mục thất bại'));
      setMessage(`${nameLabel(json.message, 'Đã lưu hạng mục')} (loại mẫu ${trimmedCode(saveBlmbId)})`);
      setForm({ Id: '', Name: '', Bllmbmc: '', zklx: '', Score: '0', Remark: '', Px: '' });
      await load(saveBlmbId);
      messageRef.current?.focus();
    } catch (err) {
      setError(friendlyErrorMessage(err, 'Lưu hạng mục thất bại'));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function remove(row: Row) {
    const id = row.Id;
    if (removingId !== null) return;
    // dot-1952: Id vắng/0/âm/lẻ/vượt int (nullableNum) không xóa được
    // — BFF DELETE isCanonicalPositiveId chắc chắn 400; nút Xóa cũng
    // không hiện cho dòng này, guard này chặn đường gọi còn lại.
    if (!isActionableRowId(id)) return;
    if (!window.confirm(`Xóa hạng mục “${nameLabel(row.Name, '(không rõ tên hạng mục)')}” (mã ${nameLabel(row.Code, '(không rõ mã hạng mục)')})? Thao tác ghi vào dữ liệu thật.`)) return;
    setRemovingId(String(id));
    setRemovingRow(row);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/qc/hang-muc?id=${encodeURIComponent(String(id))}`, { method: 'DELETE' });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; error?: string } | null;
      if (!res.ok || json?.ok !== true) throw new Error(nameLabel(json?.error, 'Xóa hạng mục thất bại'));
      setMessage(`${nameLabel(json.message, 'Đã xóa hạng mục')} (hạng mục ${nameLabel(row.Name, '(không rõ tên hạng mục)')})`);
      await load(loadedFor ?? blmbId);
      messageRef.current?.focus();
    } catch (err) {
      setError(friendlyErrorMessage(err, 'Xóa hạng mục thất bại'));
    } finally {
      setRemovingId(null);
      setRemovingRow(null);
    }
  }

  // MRQC r24 S2: w-full + min-w-0 + max-w-full như ChamDiemClient
  // vòng 9 — select loại mẫu lấy bề rộng nội tại theo nhãn option
  // dài nhất (tên loại mẫu từ dữ liệu gốc) ép tràn ngang mobile;
  // nhãn bọc kèm min-w-0 để flex item không tràn theo.
  const inputCls =
    'min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';

  return (
    // MRQC r27 S2: gốc co được + khối thông báo/ô bảng ngắt chuỗi
    // liền dài (mã gõ tay, tên/ghi chú) như ChamDiemClient vòng 9.
    <div className="mt-4 min-w-0 max-w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (loading) return;
          void load(blmbId);
        }}
        className="flex min-w-0 max-w-full flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"
        role="search"
        aria-label="Biểu mẫu tải hạng mục theo loại mẫu bệnh án"
      >
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
          Loại mẫu bệnh án
          <select ref={typesSelectRef} name="blmbId" autoComplete="off" value={blmbId} onChange={(e) => { setBlmbId(e.target.value); if (fieldError === 'blmbId') { setFieldError(null); setError(null); } }} aria-invalid={fieldError === 'blmbId' ? true : undefined} aria-describedby={fieldError === 'blmbId' ? 'mrqc-hang-muc-error' : undefined} className={inputCls}>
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
          <input name="blmbIdDirect" autoComplete="off" enterKeyHint="search" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={blmbId} onChange={(e) => { setBlmbId(e.target.value); if (fieldError === 'blmbId') { setFieldError(null); setError(null); } }} aria-invalid={fieldError === 'blmbId' ? true : undefined} aria-describedby={fieldError === 'blmbId' ? 'mrqc-hang-muc-error' : undefined} placeholder="Mã loại mẫu bệnh án" aria-label="Hoặc nhập mã loại mẫu trực tiếp (Mã loại mẫu bệnh án)" className={inputCls} />
        </label>
        {/* MRQC r45 S2: khối bọc nút co theo bề ngang mobile như ChamDiemClient r31. */}
        <div className="min-w-0 max-w-full">
          {/* MRQC r51 S3: Label-in-Name khi bận — aria-label bắt
              đầu bằng chữ đang hiện + ngữ cảnh tải (mẫu vòng 49).
              MRQC r79 S3: nút khóa aria-describedby tới vùng status
              dòng đếm nói lý do khóa, rảnh thì bỏ (mẫu vòng 76). */}
          <AppButton type="submit" aria-disabled={loading || undefined} aria-busy={loading || undefined} className={loading ? 'cursor-not-allowed opacity-50' : ''} aria-describedby={loading ? 'mrqc-hang-muc-result-status' : undefined} aria-label={loading ? 'Đang xử lý… tải hạng mục' : undefined}>
            {loading ? 'Đang xử lý…' : 'Tải hạng mục'}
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
      {/* MRQC r79 S3: vùng status sr-only luôn mounted nói lý do
          khóa nút Thử lại loại mẫu (khối lỗi giữ nguyên thông điệp
          cũ suốt lúc thử lại nên không nói được đang chờ gì) và
          thông báo tải đầu danh sách loại mẫu; nút bị khóa trỏ
          aria-describedby tới đây, rảnh thì bỏ (mẫu vòng 76). */}
      <span id="mrqc-hang-muc-types-status" role="status" className="sr-only">
        {typesLoading ? (typesError ? 'Đang thử lại tải danh sách loại mẫu bệnh án, vui lòng chờ…' : 'Đang tải danh sách loại mẫu bệnh án…') : ''}
      </span>
      <div className={typesError ? 'mt-4 flex min-w-0 break-words [overflow-wrap:anywhere] flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>
        <span role="alert">{typesError ? `${typesError} Danh sách loại mẫu trống ở đây không có nghĩa là chưa có loại mẫu nào — vẫn nhập mã trực tiếp được.` : ''}</span>
        {typesError ? (
          <button type="button" aria-label={typesLoading ? 'Đang xử lý… thử lại tải danh sách loại mẫu bệnh án' : 'Thử lại tải danh sách loại mẫu bệnh án'} aria-disabled={typesLoading || undefined} aria-busy={typesLoading || undefined} aria-describedby={typesLoading ? 'mrqc-hang-muc-types-status' : undefined} className={`min-h-[44px] rounded-md border border-red-300 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-[44px] max-w-full${typesLoading ? ' cursor-not-allowed opacity-50' : ''}`}
            onClick={() => { if (!typesLoading) void loadTypes(true); }}>{typesLoading ? 'Đang xử lý…' : 'Thử lại'}</button>
        ) : null}
      </div>
      {/* MRQC r35 S3: vùng sống luôn mounted, trống sr-only. */}
      <p className={loadedFor !== null && trimmedCode(loadedFor) !== trimmedCode(blmbId) ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-amber-800' : 'sr-only'} role="status">
        {loadedFor !== null && trimmedCode(loadedFor) !== trimmedCode(blmbId) ? `Ô loại mẫu đã thay đổi nhưng chưa tải lại; danh sách bên dưới và thao tác lưu/xóa vẫn thuộc loại mẫu ${trimmedCode(loadedFor)} đã tải.` : ''}
      </p>
      <div className={loadError ? 'mt-4 flex min-w-0 break-words [overflow-wrap:anywhere] flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>
        <span role="alert">{loadError ? `${loadError} Danh sách trống ở đây không có nghĩa là loại mẫu chưa có hạng mục.` : ''}</span>
        {loadError ? (
          <button type="button" ref={loadRetryRef} aria-label={loading ? 'Đang xử lý… thử lại tải danh sách hạng mục' : 'Thử lại tải danh sách hạng mục'} aria-disabled={loading || undefined} aria-busy={loading || undefined} aria-describedby={loading ? 'mrqc-hang-muc-result-status' : undefined} className={`min-h-[44px] rounded-md border border-red-300 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-[44px] max-w-full${loading ? ' cursor-not-allowed opacity-50' : ''}`}
            onClick={() => { if (!loading) void load(requestedFor ?? blmbId); }}>{loading ? 'Đang xử lý…' : 'Thử lại'}</button>
        ) : null}
      </div>
      <p id="mrqc-hang-muc-error" className={error ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'} role="alert">
        {error ?? ''}
      </p>
      <p ref={messageRef} tabIndex={-1} className={message ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-[#003087] bg-white px-3 py-2 text-sm text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role="status">
        {message ?? ''}
      </p>

      {/* MRQC r68 S3: dòng đếm luôn mounted điền chữ đang tải/
          thử lại (sr-only) thay vì trống suốt lúc chờ. MRQC r79
          S3: div bọc có id làm đích aria-describedby lý do khóa
          cho nút Tải hạng mục/Thử lại, thẻ p cũ nguyên văn. */}
      <div id="mrqc-hang-muc-result-status">
      <p ref={resultCountRef} tabIndex={-1} className={loadedFor !== null && !loadError ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role="status">
        {loading && loadError
          ? 'Đang thử lại tải danh sách hạng mục…'
          : loading && loadedFor === null
            ? 'Đang tải danh sách hạng mục…'
            : loadedFor !== null && !loadError ? <>Số hạng mục kiểm soát chất lượng trong dữ liệu trả về{loadedFor.trim() ? ` cho loại mẫu ${trimmedCode(loadedFor)}` : ''}: {rows.length}{loading ? ' — đang tải lại, danh sách bên dưới là của lần tải trước' : ''}</> : ''}
      </p>
      </div>
      {/* MRQC r79 S3: vùng status sr-only luôn mounted nói lý do
          khóa nút Xóa mọi dòng khi một dòng đang xóa, kèm tên/mã
          hạng mục đang xóa qua nameLabel như tên truy cập nút
          Xóa — trước đây các dòng khác chỉ mờ đi, không nghe được
          đang khóa vì đang xóa hạng mục nào; nút bị khóa trỏ
          aria-describedby tới đây, rảnh thì bỏ (mẫu vòng 76). */}
      <span id="mrqc-hang-muc-remove-status" role="status" className="sr-only">
        {removingRow ? `Đang xóa hạng mục ${nameLabel(removingRow.Name, '(không rõ tên hạng mục)')}, mã ${nameLabel(removingRow.Code, '(không rõ mã hạng mục)')}, vui lòng chờ…` : ''}
      </span>

      {/* MRQC r68 S3: div bọc không lớp cho cứu focus ở load() —
          thẻ khung bảng cũ nguyên văn, không đổi bố cục. */}
      <div ref={resultAreaRef}>
      <div className="mt-4 min-w-0 max-w-full">
        <AppTable
          caption="Hạng mục kiểm soát chất lượng"
          columns={[
            { key: 'code', header: 'Mã', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.Code, '(không rõ mã hạng mục)'))}</span> },
            { key: 'name', header: 'Tên hạng mục', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.Name, '(không rõ tên hạng mục)'))}</span> },
            {
              key: 'type',
              header: 'Loại kiểm soát',
              // dot-1969: zklx nullableStr đệm ('1   ') hiện raw 1/2 —
              // nhãn như select form; mã lạ giữ nguyên văn.
              render: (r: Row) => (
                <span className="break-words [overflow-wrap:anywhere]">
                  {cellValueNode(
                    trimmedCode(r.zklx) === '1'
                      ? '1 — Loại bệnh án'
                      : trimmedCode(r.zklx) === '2'
                        ? '2 — Mẫu bệnh án'
                        : nameLabel(r.zklx, '(không rõ loại kiểm soát)'),
                  )}
                </span>
              ),
            },
            { key: 'score', header: 'Điểm trừ', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.Score, '(không rõ điểm trừ)'))}</span> },
            { key: 'px', header: 'Thứ tự', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.Px, '(không rõ thứ tự)'))}</span> },
            { key: 'remark', header: 'Ghi chú', render: (r: Row) => <span className="break-words [overflow-wrap:anywhere]">{cellValueNode(nameLabel(r.Remark, '(không rõ ghi chú)'))}</span> },
            {
              key: 'actions',
              header: 'Thao tác',
              // dot-1952: Id không nguyên dương trong miền int gốc thì
              // không Sửa/Xóa (Sửa Id vắng thành insert nhân đôi, Xóa
              // chắc chắn 400) — dòng vẫn hiện, thao tác hiện '—'.
              render: (r: Row) =>
                !isActionableRowId(r.Id) ? (
                  // MRQC r8 S3: gạch trần chỉ cho mắt; trình đọc màn hình
                  // nghe lý do dòng không sửa/xóa được.
                  <>
                    <span aria-hidden="true">—</span>
                    <span className="sr-only">Hạng mục này không sửa hoặc xóa được</span>
                  </>
                ) : (
                <span className="flex min-w-0 max-w-full flex-wrap gap-2">
                  <button
                    type="button"
                    aria-label={`Sửa hạng mục ${nameLabel(r.Name, '(không rõ tên hạng mục)')}, mã ${nameLabel(r.Code, '(không rõ mã hạng mục)')}`}
                    className="min-h-[44px] min-w-[44px] rounded-md border border-slate-300 px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] max-w-full break-words [overflow-wrap:anywhere]"
                    onClick={(e) => {
                      editTriggerRef.current = e.currentTarget;
                      setForm({
                        // dot-2053: preload form scalar — object/bool
                        // thành rỗng để required chặn, không lưu đè
                        // '[object Object]'/'true' lên hạng mục thật.
                        // MRQC r74 S2: qua nameLabel như ô bảng —
                        // đệm khoảng trắng trim, gạch trần thành
                        // trống để required chặn thay vì lưu tên/
                        // ghi chú "-"; zklx gạch trần cũng trống.
                        Id: trimmedCode(r.Id),
                        Name: nameLabel(r.Name, ''),
                        Bllmbmc: nameLabel(r.Bllmbmc, ''),
                        // dot-1919: zklx đệm char điền nguyên văn làm
                        // select 1/2 trống + BFF enum không trim 400.
                        zklx: nameLabel(r.zklx, ''),
                        Score: scalarNumber(r.Score ?? 0) === null ? '' : String(scalarNumber(r.Score ?? 0)),
                        Remark: nameLabel(r.Remark, ''),
                        Px: scalarNumber(r.Px) === null ? '' : String(scalarNumber(r.Px)),
                      });
                      // Chờ tiêu đề đổi sang "Sửa hạng mục #..." rồi
                      // mới chuyển focus để trình đọc màn hình đọc
                      // đúng tiêu đề mới.
                      requestAnimationFrame(() => {
                        editHeadingRef.current?.focus();
                      });
                    }}
                  >
                    Sửa
                  </button>
                  <button
                    type="button"
                    // MRQC r51 S3: đang xóa hiện "Đang xóa…" nên tên
                    // truy cập phải bắt đầu đúng chữ đó (Label-in-
                    // Name), kèm aria-busy đúng dòng đang xóa.
                    aria-label={removingRow === r ? `Đang xóa… hạng mục ${nameLabel(r.Name, '(không rõ tên hạng mục)')}, mã ${nameLabel(r.Code, '(không rõ mã hạng mục)')}` : `Xóa hạng mục ${nameLabel(r.Name, '(không rõ tên hạng mục)')}, mã ${nameLabel(r.Code, '(không rõ mã hạng mục)')}`}
                    aria-busy={removingRow === r || undefined}
                    aria-disabled={removingId !== null || undefined}
                    aria-describedby={removingId !== null ? 'mrqc-hang-muc-remove-status' : undefined}
                    className={`min-h-[44px] min-w-[44px] rounded-md border border-red-300 px-3 text-sm text-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] max-w-full break-words [overflow-wrap:anywhere]${removingId !== null ? ' cursor-not-allowed opacity-50' : ''}`}
                    onClick={() => void remove(r)}
                  >
                    {removingRow === r ? 'Đang xóa…' : 'Xóa'}
                  </button>
                </span>
                ),
            },
          ]}
          rows={rows}
          loading={loading}
          // dot-1948: Id nullableNum không đệm nhưng dòng trùng Id/vắng vẫn chung khóa — khóa + chỉ số, không giấu dòng trùng.
          getRowKey={(r: Row, i: number) => uniqueRowKey(r.Id, i)}
          emptyTitle={
            loadError
              ? 'Chưa tải được hạng mục'
              : loadedFor !== null && trimmedCode(loadedFor) === trimmedCode(blmbId) && trimmedCode(blmbId) !== ''
                ? 'Chưa có hạng mục nào cho loại mẫu này'
                : 'Chưa tải hạng mục'
          }
          emptyDescription={
            loadError
              ? 'Kiểm tra lỗi phía trên rồi bấm Thử lại hoặc Tải hạng mục.'
              : loadedFor !== null && trimmedCode(loadedFor) === trimmedCode(blmbId) && trimmedCode(blmbId) !== ''
                ? 'Loại mẫu đã chọn chưa có hạng mục trong dữ liệu trả về — thêm mới bằng biểu mẫu bên dưới.'
                : 'Chọn loại mẫu bệnh án rồi bấm Tải hạng mục.'
          }
        />
      </div>
      </div>

      <form noValidate onSubmit={save} className="mt-4 flex min-w-0 max-w-full flex-col gap-4 rounded-md border border-slate-200 bg-white p-4">
        <h2 ref={editHeadingRef} tabIndex={-1} className="text-base font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-0 break-words [overflow-wrap:anywhere]">
          {form.Id ? `Sửa hạng mục #${form.Id}` : 'Thêm hạng mục kiểm soát chất lượng'}
        </h2>
        {/* MRQC r31 S2: lưới form co được như ChamDiemClient; ô số có inputMode. */}
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Tên hạng mục<span aria-hidden="true"> *</span><span className="sr-only"> (bắt buộc)</span>
            <input ref={(el) => { fieldRefs.current.Name = el; }} name="Name" autoComplete="off" enterKeyHint="done" required value={form.Name} onChange={(e) => { setForm({ ...form, Name: e.target.value }); if (fieldError === 'Name') { setFieldError(null); setError(null); } }} aria-invalid={fieldError === 'Name' ? true : undefined} aria-describedby={fieldError === 'Name' ? 'mrqc-hang-muc-error' : undefined} className={inputCls} />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Tên loại mẫu<span aria-hidden="true"> *</span><span className="sr-only"> (bắt buộc)</span>
            <input ref={(el) => { fieldRefs.current.Bllmbmc = el; }} name="Bllmbmc" autoComplete="off" enterKeyHint="done" required value={form.Bllmbmc} onChange={(e) => { setForm({ ...form, Bllmbmc: e.target.value }); if (fieldError === 'Bllmbmc') { setFieldError(null); setError(null); } }} aria-invalid={fieldError === 'Bllmbmc' ? true : undefined} aria-describedby={fieldError === 'Bllmbmc' ? 'mrqc-hang-muc-error' : undefined} className={inputCls} />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Loại kiểm soát<span aria-hidden="true"> *</span><span className="sr-only"> (bắt buộc)</span>
            <select ref={(el) => { fieldRefs.current.zklx = el; }} name="zklx" autoComplete="off" required value={form.zklx} onChange={(e) => { setForm({ ...form, zklx: e.target.value }); if (fieldError === 'zklx') { setFieldError(null); setError(null); } }} aria-invalid={fieldError === 'zklx' ? true : undefined} aria-describedby={fieldError === 'zklx' ? 'mrqc-hang-muc-error' : undefined} className={inputCls}>
              <option value="">— Chọn loại kiểm soát —</option>
              <option value="1">1 — Loại bệnh án</option>
              <option value="2">2 — Mẫu bệnh án</option>
            </select>
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Điểm trừ<span aria-hidden="true"> *</span><span className="sr-only"> (bắt buộc)</span>
            <input required type="number" min="0" step="0.01" value={form.Score} inputMode="decimal" ref={(el) => { fieldRefs.current.Score = el; }} name="Score" autoComplete="off" enterKeyHint="done" onChange={(e) => { setForm({ ...form, Score: e.target.value }); if (fieldError === 'Score') { setFieldError(null); setError(null); } }} aria-invalid={fieldError === 'Score' ? true : undefined} aria-describedby={fieldError === 'Score' ? 'mrqc-hang-muc-error' : undefined} className={inputCls} />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Thứ tự hiển thị
            <input type="number" min="0" step="1" value={form.Px} inputMode="numeric" ref={(el) => { fieldRefs.current.Px = el; }} name="Px" autoComplete="off" enterKeyHint="done" onChange={(e) => { setForm({ ...form, Px: e.target.value }); if (fieldError === 'Px') { setFieldError(null); setError(null); } }} aria-invalid={fieldError === 'Px' ? true : undefined} aria-describedby={fieldError === 'Px' ? 'mrqc-hang-muc-error' : undefined} className={inputCls} />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
            Ghi chú<span aria-hidden="true"> *</span><span className="sr-only"> (bắt buộc)</span>
            <input ref={(el) => { fieldRefs.current.Remark = el; }} name="Remark" autoComplete="off" enterKeyHint="done" required value={form.Remark} onChange={(e) => { setForm({ ...form, Remark: e.target.value }); if (fieldError === 'Remark') { setFieldError(null); setError(null); } }} aria-invalid={fieldError === 'Remark' ? true : undefined} aria-describedby={fieldError === 'Remark' ? 'mrqc-hang-muc-error' : undefined} className={inputCls} />
          </label>
        </div>
        {/* MRQC r79 S3: vùng status sr-only luôn mounted nói lý do
            khóa nút Thêm/Lưu — thông báo đã lưu bị xóa khi bắt đầu
            lưu nên không còn câu nào để trỏ tới; nút bị khóa
            aria-describedby tới đây, rảnh thì bỏ (mẫu vòng 76). */}
        <span id="mrqc-hang-muc-save-status" role="status" className="sr-only">
          {saving ? (form.Id ? 'Đang lưu thay đổi hạng mục, vui lòng chờ…' : 'Đang thêm hạng mục, vui lòng chờ…') : ''}
        </span>
        <div className="flex min-w-0 max-w-full flex-wrap gap-2">
          <AppButton type="submit" aria-disabled={saving || undefined} aria-busy={saving || undefined} className={saving ? 'cursor-not-allowed opacity-50' : ''} aria-describedby={saving ? 'mrqc-hang-muc-save-status' : undefined} aria-label={saving ? (form.Id ? 'Đang xử lý… lưu thay đổi hạng mục' : 'Đang xử lý… thêm hạng mục') : undefined}>
            {saving ? 'Đang xử lý…' : form.Id ? 'Lưu thay đổi' : 'Thêm hạng mục'}
          </AppButton>
          {form.Id ? (
            // MRQC r51 S3: nút Sửa của dòng có thể đã tháo khi danh
            // sách tải lại lúc đang sửa — chỉ trả focus về nút còn
            // trong DOM, đã tháo thì focus tiêu đề biểu mẫu thay vì
            // rơi về body khi nút Hủy sửa tháo theo form.Id.
            <button
              type="button"
              aria-label={`Hủy sửa hạng mục #${form.Id}`}
              className="min-h-[44px] min-w-[44px] rounded-md border border-slate-300 px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] max-w-full break-words [overflow-wrap:anywhere]"
              onClick={() => { setForm({ Id: '', Name: '', Bllmbmc: '', zklx: '', Score: '0', Remark: '', Px: '' }); setFieldError(null); setError(null); if (editTriggerRef.current && document.contains(editTriggerRef.current)) { editTriggerRef.current?.focus(); } else { requestAnimationFrame(() => editHeadingRef.current?.focus()); } }}
            >
              Hủy sửa
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
