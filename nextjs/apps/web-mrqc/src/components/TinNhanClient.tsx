'use client';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { formatLocalDate } from '@/lib/local-date';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { dedupeDropdownOptions } from '@/lib/dropdown-options';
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

// MRQC r57 S2: tiêu đề tin trong hai bảng — rỗng/toàn khoảng
// trắng/sai kiểu hiện fallback tiếng Việt có dấu thay vì "—"
// trần, tiêu đề thật đệm khoảng trắng (cột char) trim trước khi
// hiện, như BllxTree/ChamDiem/HangMuc/PatientSearch r53–56.
// MRQC r58 S2: mọi ô bảng còn lại của hai bảng tin (người nhận/
// bệnh nhân/nội dung phản hồi/trạng thái; nhóm/người gửi) cùng
// qua nameLabel — hết fmt() trần hiện "—"/lọt đệm khoảng trắng,
// mã trạng thái lạ vẫn giữ nguyên mã đã trim.
// MRQC r67 S2: gạch trần "-"/"—" đệm khoảng trắng cũng là
// placeholder như StaffByDuty vòng 65 — trước đây trim thành
// gạch trần hiện nguyên thay fallback có dấu; placeholder ở
// RYXM/RYDM/GroupName/xm/jzh/CreateTime cũng không còn chặn
// giá trị thật phía sau và mã bác sĩ placeholder không thành
// option gửi tin tới mã giả.
function nameLabel(v: unknown, fallback: string): string {
  const text = fmt(v).trim();
  return text === '—' || text === '-' ? fallback : text;
}

// MRQC r27 S3: ô trống dấu gạch trần bị trình đọc màn hình đọc là
// "gạch ngang" hoặc bỏ qua — hiện gạch cho mắt, chữ cho trình đọc,
// như cellValueNode của ManageBrowse (vòng 4).
// MRQC r37 S2: giá trị thật bọc span bẻ chuỗi liền như ManageBrowse
// vòng 29 — trước đây trả chuỗi thô vào AppTable (ô td dùng chung
// không có lớp bẻ chuỗi), tiêu đề/nội dung phản hồi chuỗi liền dài
// ép bảng hai màn tin chờ xử lý/đã gửi tràn ngang mobile.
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

const NOTICE_STU: Record<string, string> = {
  '0': 'Chưa gửi',
  '1': 'Đã gửi',
  '2': 'Đã đọc',
  '9': 'Chờ xử lý',
};

/**
 * Tin nhắn QC (MedicalCenter/QcMessageManage + SendMsg + MessageQuery gốc,
 * dot-143): gửi tin thật cho bác sĩ điều trị, danh sách tin đã gửi
 * (NoticeQuery) và tin chờ xử lý nhóm ZKNoticeBl (GetDclMsgJson).
 * dot-1624: lỗi tải tin đã gửi/tin chờ xử lý/danh sách bác sĩ hiện riêng
 * kèm thử lại (trước đây nuốt lỗi thành danh sách trống, bị đọc thành
 * chưa có tin/bác sĩ nào); hai danh sách tải độc lập, race guard khi đổi
 * trạng thái nhanh, rỗng/đếm chỉ kết luận cho trạng thái ĐÃ tải thành
 * công, danh sách cũ khi tải lại được ghi rõ thuộc lần tải trước.
 */
export function TinNhanClient({ initialJzh, initialXm }: { initialJzh?: string; initialXm?: string }) {
  const [doctors, setDoctors] = useState<Row[]>([]);
  const [zyysgh, setZyysgh] = useState('');
  // MRQC r82 S2: mã người nhận chuẩn — trim một lần, gạch trần
  // "-"/" — " thành rỗng qua nameLabel; dùng cho kiểm bắt buộc,
  // so khớp lựa chọn bác sĩ, giá trị ô chọn và gửi đi. Ô nhập
  // trực tiếp vẫn giữ nguyên văn người dùng đang gõ.
  const zyysghCode = nameLabel(zyysgh, '');
  const [form, setForm] = useState({
    // MRQC r74 S2: tham số URL đệm khoảng trắng trim trước khi
    // vào ô như initialZyh ChamDiem vòng 60, gạch trần như
    // vắng mặt — không giữ đệm/gửi placeholder như giá trị thật.
    xm: nameLabel(initialXm, ''),
    jzh: nameLabel(initialJzh, ''),
    ks: '',
    ch: '',
    zyys: '',
    zklx: '',
    hzwd: '',
    fknr: '',
    wtdj: '0',
    // dot-1668: thời hạn xử lý điền sẵn hôm nay ICT như form gốc điền
    // sẵn thời điểm hiện tại (trước đây trống, tin gửi đi không hạn).
    qxclsj: formatLocalDate(),
    // dot-1492 (residual dot-1242): ngày kiểm soát mặc định theo ICT,
    // không phải UTC — ngày UTC lùi 1 ngày trong 00:00–06:59 ICT.
    // dot-1996: formatLocalDate local (lib/local-date) thay
    // formatDateISO của @his-next/i18n — dist đang tiêu thụ không
    // export tên đó (import warning verify21), ngữ nghĩa ICT giữ nguyên.
    zkrq: formatLocalDate(),
  });
  const [sending, setSending] = useState(false);
  // MRQC r14 S3: ref khóa gửi tin — nút aria-disabled giữ focus
  // nên chặn gửi trùng tại handler thay disabled tự khóa.
  const sendingRef = useRef(false);
  // MRQC r7 S3: trường đang sai khi kiểm tra tại chỗ — gắn aria-invalid
  // + aria-describedby tới lỗi chung; lỗi máy chủ không đánh dấu trường.
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [sent, setSent] = useState<Row[]>([]);
  const [dcl, setDcl] = useState<Row[]>([]);
  const [status, setStatus] = useState('');
  const [sentError, setSentError] = useState<string | null>(null);
  const [dclError, setDclError] = useState<string | null>(null);
  const [doctorsError, setDoctorsError] = useState<string | null>(null);
  // MRQC r25 S3: trạng thái đang tải danh sách bác sĩ + ref chặn
  // gửi trùng và ô chọn để trả focus khi thử lại thành công.
  const [doctorsLoading, setDoctorsLoading] = useState(false);
  // MRQC r29 S3: đã tải xong danh sách bác sĩ hay chưa — vùng
  // role="status" dưới ô chọn báo đang tải/đã tải, ô chọn trống
  // lúc đang tải không còn bị đọc thành chưa có bác sĩ nào.
  const [doctorsLoaded, setDoctorsLoaded] = useState(false);
  const doctorsLoadingRef = useRef(false);
  const doctorsSelectRef = useRef<HTMLSelectElement | null>(null);
  const [loadingLists, setLoadingLists] = useState(false);
  const [loadedStatus, setLoadedStatus] = useState<string | null>(null);
  const [dclLoaded, setDclLoaded] = useState(false);
  const [requestedStatus, setRequestedStatus] = useState('');
  const seqRef = useRef(0);
  const doctorsSeqRef = useRef(0);
  // MRQC r26 S3: hai nút Thử lại danh sách + dòng đếm của từng
  // phía — thử lại thành công chuyển focus tới dòng đếm phía đó.
  const dclRetryRef = useRef<HTMLButtonElement | null>(null);
  const sentRetryRef = useRef<HTMLButtonElement | null>(null);
  const dclCountRef = useRef<HTMLParagraphElement | null>(null);
  const sentCountRef = useRef<HTMLParagraphElement | null>(null);

  // Hai danh sách tải độc lập: một bên lỗi không xóa/che bên còn lại.
  const loadSent = useCallback(async (st: string) => {
    const seq = ++seqRef.current;
    // MRQC r26 S3: không xóa lỗi lúc bắt đầu — khối lỗi kèm nút
    // Thử lại đang focus phải còn mounted suốt lúc thử lại, mỗi
    // phía chỉ xóa lỗi khi chính phía đó tải thành công.
    setLoadingLists(true);
    setRequestedStatus(st);
    const loadOne = async (url: string, fallback: string): Promise<Row[]> => {
      const res = await fetch(url);
      const json = (await res.json().catch(() => null)) as
        | { ok?: boolean; data?: Row[]; error?: string }
        | null;
      const dataRows = objectRows<Row>(json?.data); // dot-2145
      if (!res.ok || json?.ok !== true || dataRows === null)
        throw new Error(nameLabel(json?.error, `${fallback} (HTTP ${res.status})`));
      return dataRows;
    };
    const [sentResult, dclResult] = await Promise.allSettled([
      loadOne(`/api/qc/thong-bao/da-gui?status=${encodeURIComponent(st)}`, 'Không tải được tin đã gửi'),
      loadOne('/api/qc/thong-bao/da-gui?status=9&dcl=1', 'Không tải được tin chờ xử lý'),
    ]);
    if (seq !== seqRef.current) return;
    if (sentResult.status === 'fulfilled') {
      setSent(sentResult.value);
      setSentError(null);
      setLoadedStatus(st);
      // MRQC r26 S3: nút Thử lại tin đã gửi biến mất theo khối
      // lỗi — focus vẫn ở nút đó thì chuyển tới dòng đếm phía đó.
      if (document.activeElement === sentRetryRef.current)
        requestAnimationFrame(() => sentCountRef.current?.focus());
    } else {
      setSent([]);
      setLoadedStatus(null);
      setSentError(friendlyErrorMessage(sentResult.reason, 'Không tải được tin đã gửi'));
    }
    if (dclResult.status === 'fulfilled') {
      setDcl(dclResult.value);
      setDclError(null);
      setDclLoaded(true);
      // MRQC r26 S3: như phía tin đã gửi — focus về dòng đếm
      // tin chờ xử lý thay vì rơi về body khi nút biến mất.
      if (document.activeElement === dclRetryRef.current)
        requestAnimationFrame(() => dclCountRef.current?.focus());
    } else {
      setDcl([]);
      setDclLoaded(false);
      setDclError(friendlyErrorMessage(dclResult.reason, 'Không tải được tin chờ xử lý'));
    }
    setLoadingLists(false);
  }, []);

  const loadDoctors = useCallback(async (fromRetry = false) => {
    // MRQC r25 S3: không xóa lỗi lúc bắt đầu — khối lỗi kèm nút
    // Thử lại đang focus phải còn mounted suốt lúc thử lại, chỉ
    // xóa khi tải thành công (lỗi lại thì cập nhật chữ tại chỗ).
    if (doctorsLoadingRef.current) return;
    doctorsLoadingRef.current = true;
    setDoctorsLoading(true);
    const seq = ++doctorsSeqRef.current;
    try {
      const res = await fetch('/api/qc/bac-si');
      const json = (await res.json().catch(() => null)) as
        | { ok?: boolean; data?: Row[]; error?: string }
        | null;
      if (seq !== doctorsSeqRef.current) return;
      const dataRows = objectRows<Row>(json?.data); // dot-2145
      if (!res.ok || json?.ok !== true || dataRows === null)
        throw new Error(nameLabel(json?.error, `Không tải được danh sách bác sĩ (HTTP ${res.status})`));
      setDoctors(dataRows);
      setDoctorsError(null);
      setDoctorsLoaded(true);
      // MRQC r25 S3: thử lại thành công thì nút Thử lại biến mất
      // theo khối lỗi — chuyển focus tới ô chọn vừa có dữ liệu
      // thay vì rơi về body; lần tải đầu không chuyển focus.
      if (fromRetry) requestAnimationFrame(() => doctorsSelectRef.current?.focus());
    } catch (e) {
      if (seq !== doctorsSeqRef.current) return;
      setDoctors([]);
      setDoctorsLoaded(false);
      setDoctorsError(friendlyErrorMessage(e, 'Không tải được danh sách bác sĩ'));
    } finally {
      if (seq === doctorsSeqRef.current) {
        doctorsLoadingRef.current = false;
        setDoctorsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadSent('');
    void loadDoctors();
  }, [loadSent, loadDoctors]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (sendingRef.current) return;
    // dot-321: trống bắt buộc chặn tiếng Việt, không gọi API.
    // MRQC r30 S3: danh sách bác sĩ tải lỗi thì ô chọn chỉ còn
    // lựa chọn trống — chuyển focus tới ô nhập mã trực tiếp là
    // đường duy nhất dùng được, không đưa focus vào ngõ cụt.
    // MRQC r48 S3: đang tải hoặc tải xong mà không bác sĩ nào
    // chọn được cũng là ngõ cụt như tải lỗi — cùng chuyển focus
    // tới ô nhập trực tiếp, chỉ khi có bác sĩ thật mới vào ô chọn.
    // MRQC r78 S2: giá trị bắt buộc gõ trực tiếp chỉ là gạch
    // trần "-"/" — " qua nameLabel như mã vòng 77 — kiểm trim()
    // cũ cho mã người nhận/bác sĩ điều trị/nội dung phản hồi
    // gạch trần qua và gửi đi như giá trị thật; bác sĩ mã gạch
    // trần cũng không tính là chọn được khi quyết định focus.
    if (!zyysghCode) { setFieldError('zyysgh'); setError('Vui lòng chọn Người nhận — bác sĩ điều trị'); setMessage(null); if (!doctors.some((d) => nameLabel(d.RYDM, ''))) document.getElementById('mrqc-tin-nhan-zyysgh-direct')?.focus(); else document.getElementById('mrqc-tin-nhan-zyysgh')?.focus(); return; }
    // MRQC r83 S2: zyys/fknr chuẩn hóa một lần qua nameLabel
    // (trim, gạch trần thành rỗng) dùng chung cho kiểm bắt
    // buộc và gửi đi như mã người nhận vòng 82 — trước đây
    // kiểm đã trim nhưng body gửi form nguyên văn đệm khoảng
    // trắng; nội dung thật bên trong giữ nguyên, ô nhập vẫn
    // giữ nguyên văn người dùng đang gõ.
    const zyys = nameLabel(form.zyys, '');
    const fknr = nameLabel(form.fknr, '');
    if (!zyys) { setFieldError('zyys'); setError('Vui lòng nhập Bác sĩ điều trị'); setMessage(null); document.getElementById('mrqc-tin-nhan-zyys')?.focus(); return; }
    if (!fknr) { setFieldError('fknr'); setError('Vui lòng nhập Nội dung phản hồi'); setMessage(null); document.getElementById('mrqc-tin-nhan-fknr')?.focus(); return; }
    // dot-1668: ngày kiểm soát/thời hạn xử lý bắt buộc (DateTime gốc).
    if (!form.zkrq) { setFieldError('zkrq'); setError('Vui lòng chọn Ngày kiểm soát'); setMessage(null); document.getElementById('mrqc-tin-nhan-zkrq')?.focus(); return; }
    if (!form.qxclsj) { setFieldError('qxclsj'); setError('Vui lòng chọn Thời hạn xử lý'); setMessage(null); document.getElementById('mrqc-tin-nhan-qxclsj')?.focus(); return; }
    sendingRef.current = true;
    setSending(true);
    setFieldError(null);
    setError(null);
    setMessage(null);
    // MRQC r83 S2: payload gửi chuẩn hóa mọi trường chữ tự do
    // qua nameLabel — xm/jzh/ks/ch/zklx/hzwd gõ tay gạch
    // trần/toàn khoảng trắng/đệm khoảng trắng trước đây gửi
    // nguyên văn như giá trị thật (xm/jzh chỉ chuẩn hóa ở tham
    // số URL lúc khởi tạo); nay gạch trần/toàn khoảng trắng
    // thành rỗng, giá trị thật trim hai đầu giữ nguyên nội
    // dung. wtdj (ô chọn) và zkrq/qxclsj (ô ngày) ràng buộc
    // sẵn nên đi qua ...form nguyên đường cũ.
    const sendvo = {
      ...form,
      xm: nameLabel(form.xm, ''),
      jzh: nameLabel(form.jzh, ''),
      ks: nameLabel(form.ks, ''),
      ch: nameLabel(form.ch, ''),
      zyys,
      zklx: nameLabel(form.zklx, ''),
      hzwd: nameLabel(form.hzwd, ''),
      fknr,
    };
    try {
      const res = await fetch('/api/qc/tin-nhan/gui', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sendvo, zyysgh: zyysghCode }),
      });
      const json = (await res.json().catch(() => null)) as
        | { ok?: boolean; message?: string; error?: string }
        | null;
      if (!res.ok || json?.ok !== true) throw new Error(nameLabel(json?.error, 'Gửi tin nhắn thất bại'));
      setMessage(nameLabel(json.message, 'Gửi tin nhắn kiểm soát chất lượng thành công'));
      await loadSent(loadedStatus ?? status);
    } catch (err) {
      setError(friendlyErrorMessage(err, 'Gửi tin nhắn thất bại'));
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  // MRQC r24 S2: w-full + min-w-0 + max-w-full như ChamDiemClient
  // vòng 9 — select người nhận lấy bề rộng nội tại theo nhãn
  // "tên bác sĩ (mã)" dài nhất ép tràn ngang mobile; nhãn bọc
  // kèm min-w-0 để flex item không tràn theo.
  const inputCls =
    'min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';
  const fields: { name: keyof typeof form; label: string; type?: string; required?: boolean; code?: boolean; options?: { value: string; label: string }[] }[] = [
    { name: 'xm', label: 'Họ tên bệnh nhân' },
    { name: 'jzh', label: 'Số nhập viện', code: true },
    { name: 'ks', label: 'Khoa' },
    { name: 'ch', label: 'Số giường', code: true },
    { name: 'zyys', label: 'Bác sĩ điều trị', required: true },
    { name: 'zklx', label: 'Loại kiểm soát' },
    { name: 'hzwd', label: 'Văn bản hồ sơ' },
    { name: 'fknr', label: 'Nội dung phản hồi', required: true, type: 'textarea' },
    { name: 'wtdj', label: 'Mức độ vấn đề', options: [{ value: '0', label: 'Bình thường' }, { value: '1', label: 'Nghiêm trọng' }, { value: '2', label: 'Đặc biệt nghiêm trọng' }, { value: '3', label: 'Sự cố' }] },
    { name: 'zkrq', label: 'Ngày kiểm soát', type: 'date', required: true },
    { name: 'qxclsj', label: 'Thời hạn xử lý', type: 'date', required: true },
  ];

  // MRQC r29 S3: ô chọn bác sĩ mô tả bởi lỗi trường (nếu có) và
  // lỗi tải danh sách bác sĩ (nếu có) — Tab tới ô chọn trống nghe
  // được vì sao trống và đường nhập mã trực tiếp, không phải tự
  // tìm khối lỗi nằm dưới hai trường.
  const zyysghDescribedBy =
    [fieldError === 'zyysgh' ? 'mrqc-tin-nhan-error' : null, doctorsError ? 'mrqc-tin-nhan-doctors-error' : null]
      .filter(Boolean)
      .join(' ') || undefined;

  // dot-1912: dedupe RYDM đã trim — bác sĩ mã đệm char trùng
  // dòng thành option trùng, BFF gui trim zyysgh nên cùng
  // một người nhận; RYDM trắng/vắng không thành option.
  const doctorOptions = dedupeDropdownOptions(
    // dot-1969: RYXM trắng hiện '— (mã)', RYDM đệm nguyên văn
    // trong nhãn dù value đã trim — nhãn lấy mã trim, tên
    // trắng thì chỉ hiện mã.
    // MRQC r47 S2: tên bác sĩ đệm hiện đã trim (fmt giữ nguyên
    // đệm), tên rỗng hiện fallback tiếng Việt có dấu kèm mã
    // thay mã trần như nhãn loại mẫu vòng 45.
    doctors.map((d) => ({
      value: nameLabel(d.RYDM, ''),
      label: nameLabel(d.RYXM, '')
        ? `${nameLabel(d.RYXM, '')} (${nameLabel(d.RYDM, '')})`
        : `(không rõ tên bác sĩ) (${nameLabel(d.RYDM, '')})`,
    })),
  );
  // MRQC r30 S3: mã nhập trực tiếp không trùng lựa chọn bác sĩ
  // nào thì ô chọn required hiện trống, trình đọc màn hình báo
  // chưa chọn dù đã nhập mã — thêm lựa chọn hiện rõ mã đã nhập
  // (giá trị mã chuẩn đã trim để ô chọn khớp), mã trùng bác sĩ
  // thật thì lựa chọn thật thắng.
  // MRQC r78 S2: mã gạch trần không thành lựa chọn trực tiếp
  // trông hợp lệ trong ô chọn (kiểm gửi ở trên cũng chặn).
  // MRQC r82 S2: so khớp bằng mã chuẩn đã trim — mã đệm khoảng
  // trắng trùng bác sĩ thật không sinh lựa chọn trực tiếp trùng,
  // ô chọn hiện đúng bác sĩ đó theo zyysghCode.
  const showDirectCodeOption = zyysghCode !== '' && !doctorOptions.some((o) => o.value === zyysghCode);

  return (
    <div className="mt-4 min-w-0 max-w-full">
      <form noValidate onSubmit={send} className="flex min-w-0 max-w-full flex-col gap-4 rounded-md border border-slate-200 bg-white p-4">
        <h2 className="text-base font-semibold text-slate-900">Gửi tin kiểm soát chất lượng</h2>
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
          Người nhận — bác sĩ điều trị<span aria-hidden="true"> *</span><span className="sr-only"> (bắt buộc)</span>
          <select ref={doctorsSelectRef} id="mrqc-tin-nhan-zyysgh" name="zyysgh" autoComplete="off" required value={zyysghCode} onChange={(e) => { setZyysgh(e.target.value); if (fieldError === 'zyysgh') { setFieldError(null); setError(null); } }} aria-invalid={fieldError === 'zyysgh' ? true : undefined} aria-describedby={zyysghDescribedBy} aria-busy={doctorsLoading || undefined} className={inputCls}>
            <option value="">— Chọn bác sĩ —</option>
            {showDirectCodeOption ? (
              <option value={zyysghCode}>Mã đã nhập trực tiếp: {zyysghCode}</option>
            ) : null}
            {doctorOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        {/* MRQC r29 S3: vùng status luôn mounted — chữ đổi
            đang tải (hiện rõ) sang đã tải (sr-only) được thông
            báo; lỗi tải đã có role="alert" riêng nên để trống. */}
        {/* MRQC r77 S3: div bọc mang id lý do khóa cho nút Thử
            lại bác sĩ aria-describedby — thẻ p status cũ giữ
            nguyên văn. */}
        <div id="mrqc-tin-nhan-doctors-status"><p role="status" className={doctorsLoading ? 'text-sm text-slate-600' : 'sr-only'}>
          {/* MRQC r45 S3: đã tải thì ghi số bác sĩ chọn được —
              danh sách rỗng và có bác sĩ trước đây nghe như nhau,
              ô chọn trống không rõ vì sao; rỗng thì chỉ rõ đường
              nhập mã trực tiếp vẫn dùng được. */}
          {doctorsLoading ? 'Đang tải danh sách bác sĩ…' : doctorsLoaded ? 'Đã tải danh sách bác sĩ' : ''}
          {doctorsLoaded && !doctorsLoading ? (doctorOptions.length > 0 ? `: ${doctorOptions.length} bác sĩ để chọn` : ': chưa có bác sĩ nào để chọn — vẫn nhập mã người nhận trực tiếp được') : ''}
        </p></div>
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
          Hoặc nhập mã người nhận trực tiếp<span className="sr-only"> (bắt buộc nếu chưa chọn bác sĩ ở trên)</span>
          {/* MRQC r30 S3: ô nhập trực tiếp cùng describedby gộp
              như ô chọn — lỗi tải danh sách bác sĩ nghe được ngay
              tại đường nhập thay thế, không chỉ ở ô chọn.
              MRQC r45 S3: placeholder là cụm nằm trong chính nhãn
              ô (Label in Name) — chữ đang hiện khớp tên truy cập. */}
          {/* MRQC r50 S2: ô mã trực tiếp enterKeyHint next như mọi
              ô nhập anh em; tắt viết hoa/sửa chính tả để bàn phím
              mobile không làm sai mã người nhận. */}
          <input id="mrqc-tin-nhan-zyysgh-direct" name="zyysghDirect" autoComplete="off" enterKeyHint="next" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={zyysgh} onChange={(e) => { setZyysgh(e.target.value); if (fieldError === 'zyysgh') { setFieldError(null); setError(null); } }} aria-invalid={fieldError === 'zyysgh' ? true : undefined} aria-describedby={zyysghDescribedBy} placeholder="Mã người nhận trực tiếp" className={inputCls} />
        </label>
        {/* MRQC r32 S2: span lỗi co/bẻ chuỗi liền, nút Thử lại đủ 44x44. */}
        {/* MRQC r39 S3: khối lỗi bác sĩ luôn mounted, trống
            sr-only — vùng role="alert" (id đích aria-describedby
            của hai ô mã bác sĩ) chèn kèm nội dung không được
            thông báo tin cậy; nút Thử lại ngoài vùng sống. */}
        {/* MRQC r62 S3: nút Thử lại còn mounted + đang focus suốt
            lúc thử lại — khi bận chữ hiện + tên truy cập đổi sang
            "Đang xử lý… thử lại …" (Label-in-Name, mẫu vòng
            53/55/60), không còn hiện "Thử lại" như còn bấm được. */}
        <div className={doctorsError ? 'flex min-w-0 flex-wrap items-center gap-2 break-words [overflow-wrap:anywhere] rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>
          <span id="mrqc-tin-nhan-doctors-error" role="alert">{doctorsError ? `${doctorsError} Danh sách bác sĩ trống ở đây không có nghĩa là chưa có bác sĩ nào — vẫn nhập mã người nhận trực tiếp được.` : ''}</span>
          {doctorsError ? (
            <button type="button" aria-label={doctorsLoading ? 'Đang xử lý… thử lại tải danh sách bác sĩ' : 'Thử lại tải danh sách bác sĩ'} aria-disabled={doctorsLoading || undefined} aria-busy={doctorsLoading || undefined} aria-describedby={doctorsLoading ? 'mrqc-tin-nhan-doctors-status' : undefined} className={`min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-red-300 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]${doctorsLoading ? ' cursor-not-allowed opacity-50' : ''}`}
              onClick={() => { if (!doctorsLoading) void loadDoctors(true); }}>{doctorsLoading ? 'Đang xử lý…' : 'Thử lại'}</button>
          ) : null}
        </div>
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          {fields.map((f) => (
            <label key={f.name} className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800">
              {f.label}{f.required ? <><span aria-hidden="true"> *</span><span className="sr-only"> (bắt buộc)</span></> : ''}
              {f.type === 'textarea' ? (
                <textarea id={`mrqc-tin-nhan-${f.name}`} name={f.name} autoComplete="off" required={f.required} rows={3} value={form[f.name]} onChange={(e) => { setForm({ ...form, [f.name]: e.target.value }); if (fieldError === f.name) { setFieldError(null); setError(null); } }} aria-invalid={fieldError === f.name ? true : undefined} aria-describedby={fieldError === f.name ? 'mrqc-tin-nhan-error' : undefined} className={`${inputCls} py-2`} />
              ) : f.options ? (
                <select id={`mrqc-tin-nhan-${f.name}`} name={f.name} autoComplete="off" required={f.required} value={form[f.name]} onChange={(e) => { setForm({ ...form, [f.name]: e.target.value }); if (fieldError === f.name) { setFieldError(null); setError(null); } }} aria-invalid={fieldError === f.name ? true : undefined} aria-describedby={fieldError === f.name ? 'mrqc-tin-nhan-error' : undefined} className={inputCls}>
                  {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <input
                  id={`mrqc-tin-nhan-${f.name}`}
                  name={f.name}
                  autoComplete="off"
                  autoCapitalize={f.code ? 'none' : undefined}
                  autoCorrect={f.code ? 'off' : undefined}
                  spellCheck={f.code ? false : undefined}
                  // MRQC r50 S2: gợi ý phím Enter "Tiếp" cho ô chữ
                  // trong lưới trường; ô ngày không gắn gợi ý.
                  enterKeyHint={f.type === 'date' ? undefined : 'next'}
                  required={f.required}
                  type={f.type ?? 'text'}
                  value={form[f.name]}
                  onChange={(e) => { setForm({ ...form, [f.name]: e.target.value }); if (fieldError === f.name) { setFieldError(null); setError(null); } }}
                  aria-invalid={fieldError === f.name ? true : undefined}
                  aria-describedby={fieldError === f.name ? 'mrqc-tin-nhan-error' : undefined}
                  className={inputCls}
                />
              )}
            </label>
          ))}
        </div>
        <div>
          {/* MRQC r45 S3: đang gửi hiện "Đang xử lý…" trơ — tên
              truy cập bắt đầu bằng đúng chữ đang hiện kèm ngữ
              cảnh gửi tin (Label in Name), như các màn khác. */}
          <AppButton type="submit" aria-disabled={sending || undefined} aria-busy={sending || undefined} className={sending ? 'cursor-not-allowed opacity-50' : ''} aria-describedby={sending ? 'mrqc-tin-nhan-send-status' : undefined} aria-label={sending ? 'Đang xử lý… gửi tin kiểm soát chất lượng' : 'Gửi tin kiểm soát chất lượng'}>
            {sending ? 'Đang xử lý…' : 'Gửi tin kiểm soát chất lượng'}
          </AppButton>
          {/* MRQC r77 S3: vùng status sr-only luôn mounted nói
              lý do khóa nút Gửi khi đang gửi (thông báo đã gửi
              bị xóa lúc bắt đầu gửi nên không vùng nào khác nói
              được), nút Gửi aria-describedby trỏ tới khi bận. */}
          <span id="mrqc-tin-nhan-send-status" role="status" className="sr-only">{sending ? 'Đang gửi tin kiểm soát chất lượng, vui lòng chờ…' : ''}</span>
        </div>
      </form>

      {/* MRQC r31 S3: hai vùng sống luôn mounted, trống thì
          sr-only — chữ đổi trong vùng đã hiện diện mới được
          thông báo tin cậy, chèn kèm nội dung có thể lặng lẽ
          (gửi thành công/thất bại focus vẫn ở nút gửi). */}
      <p id="mrqc-tin-nhan-error" className={error ? 'mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'} role="alert">
        <span className="block min-w-0 break-words [overflow-wrap:anywhere]">{error ?? ''}</span>
      </p>
      <p className={message ? 'mt-4 rounded-md border border-[#003087] bg-white px-3 py-2 text-sm text-slate-800' : 'sr-only'} role="status">
        <span className="block min-w-0 break-words [overflow-wrap:anywhere]">{message ?? ''}</span>
      </p>

      <h2 className="mt-6 text-lg font-semibold text-slate-900">Tin chờ xử lý</h2>
      {/* MRQC r39 S3: như khối lỗi bác sĩ — luôn mounted, trống
          sr-only; nút Thử lại ngoài vùng sống. */}
      <div className={dclError ? 'mt-2 flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>
        <span className="min-w-0 break-words [overflow-wrap:anywhere]" role="alert">{dclError ? `${dclError} Danh sách trống ở đây không có nghĩa là không có tin chờ xử lý nào.` : ''}</span>
        {/* MRQC r29 S3: đang thử lại được báo kèm ngữ cảnh phía
            này — aria-busy trên nút đang focus không thành lời,
            LoadingState của bảng chỉ nói chung "Đang tải…". */}
        <span id="mrqc-tin-nhan-dcl-retry-status" role="status" className="sr-only">{dclError && loadingLists ? 'Đang thử lại tải tin chờ xử lý…' : ''}</span>
        {dclError ? (
          <button type="button" ref={dclRetryRef} aria-label={loadingLists ? 'Đang xử lý… thử lại tải tin chờ xử lý' : 'Thử lại tải tin chờ xử lý'} aria-disabled={loadingLists || undefined} aria-busy={loadingLists || undefined} aria-describedby={loadingLists ? 'mrqc-tin-nhan-dcl-retry-status' : undefined} className={`min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-red-300 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]${loadingLists ? ' cursor-not-allowed opacity-50' : ''}`}
            onClick={() => { if (!loadingLists) void loadSent(requestedStatus); }}>{loadingLists ? 'Đang xử lý…' : 'Thử lại'}</button>
        ) : null}
      </div>
      {/* MRQC r31 S3: dòng đếm luôn mounted (trống sr-only khi
          lỗi/chưa tải) để số mới được thông báo, vẫn là đích
          focus khi thử lại thành công vòng 26. */}
      <p ref={dclCountRef} tabIndex={-1} className={dclLoaded && !dclError ? 'mt-2 text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role="status" aria-busy={loadingLists || undefined}>
        {dclLoaded && !dclError ? (
          <>
            Số tin chờ xử lý trong dữ liệu trả về: {dcl.length}
            {loadingLists ? ' — đang tải lại, danh sách bên dưới là của lần tải trước' : ''}
          </>
        ) : (
          ''
        )}
      </p>
      <div className="mt-2">
        <AppTable
          caption="Tin kiểm soát chất lượng chờ xử lý"
          columns={[
            { key: 'title', header: 'Tiêu đề', render: (r: Row) => cellValueNode(nameLabel(r.Title, '(không rõ tiêu đề)')) },
            { key: 'recipient', header: 'Người nhận', render: (r: Row) => cellValueNode(nameLabel(r.Recipient, '(không rõ người nhận)')) },
            {
              key: 'patient',
              header: 'Bệnh nhân',
              render: (r: Row) => {
                const p = r.parsed as Row | null;
                if (!p) return cellValueNode('(không rõ bệnh nhân)');
                if (!nameLabel(p.xm, '') && !nameLabel(p.jzh, '')) return cellValueNode('(không rõ bệnh nhân)');
                return <>{cellValueNode(nameLabel(p.xm, '(không rõ họ tên)'))} ({cellValueNode(nameLabel(p.jzh, 'không rõ số nhập viện'))})</>;
              },
            },
            {
              key: 'feedback',
              header: 'Nội dung phản hồi',
              render: (r: Row) => {
                const p = r.parsed as Row | null;
                return cellValueNode(nameLabel(p ? p.fknr : r.Content, '(không rõ nội dung phản hồi)'));
              },
            },
            { key: 'stu', header: 'Trạng thái', render: (r: Row) => cellValueNode(NOTICE_STU[trimmedCode(r.NoticeStu)] ?? nameLabel(r.NoticeStu, '(không rõ trạng thái)')) },
          ]}
          rows={dcl}
          loading={loadingLists}
          // dot-1948: NoticeId/Id nullableStr nguyên văn; NoticeId trắng chặn fallback Id, trùng/trắng chung khóa — khóa trim (NoticeId trước, Id sau) + chỉ số, không giấu dòng trùng.
          getRowKey={(r: Row, i: number) => uniqueRowKey(trimmedCode(r.NoticeId) || trimmedCode(r.Id), i)}
          emptyTitle={
            dclError
              ? 'Chưa tải được tin chờ xử lý'
              : dclLoaded
                ? 'Không có tin chờ xử lý'
                : 'Đang tải tin chờ xử lý…'
          }
          emptyDescription={
            dclError
              ? 'Kiểm tra lỗi phía trên rồi bấm Thử lại.'
              : dclLoaded
                ? 'Chưa có tin kiểm soát chất lượng nào đang chờ bác sĩ xử lý trong tháng này.'
                : 'Danh sách sẽ hiện khi tải xong.'
          }
        />
      </div>

      <h2 className="mt-6 text-lg font-semibold text-slate-900">Tin đã gửi</h2>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Lọc trạng thái tin" aria-busy={loadingLists || undefined}>
        {[
          { value: '', label: 'Tất cả' },
          { value: '0', label: 'Chưa gửi' },
          { value: '1', label: 'Đã gửi' },
          { value: '2', label: 'Đã đọc' },
          { value: '9', label: 'Chờ xử lý' },
        ].map((s) => (
          <button
            key={s.value}
            type="button"
            // MRQC r29 S3: tên truy cập kèm ngữ cảnh lọc — danh
            // sách nút của trình đọc màn hình biết lọc trạng
            // thái tin đã gửi nào. MRQC r39 S3 (Label in Name):
            // tên bắt đầu bằng đúng chữ trạng thái đang hiện.
            aria-label={`${s.label} — lọc tin đã gửi theo trạng thái`}
            aria-pressed={status === s.value}
            aria-describedby={loadingLists ? 'mrqc-tin-nhan-filter-status' : undefined}
            onClick={() => {
              setStatus(s.value);
              setMessage(null);
              setError(null);
              // MRQC r29 S3: xóa lỗi chung phải xóa luôn dấu
              // trường sai — không thì aria-invalid còn treo và
              // aria-describedby trỏ tới id lỗi đã tháo khỏi DOM.
              setFieldError(null);
              void loadSent(s.value);
            }}
            className={`min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-full border px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] ${
              status === s.value ? 'border-[#003087] bg-[#003087] text-white' : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            {s.label}
          </button>
        ))}
        {/* MRQC r81 S3: vùng status sr-only luôn mounted nói lý
            do đang tải cho nút lọc aria-describedby trỏ tới —
            aria-pressed đã sang trạng thái mới trong khi bảng
            còn là dữ liệu lần tải trước; nút lọc cố ý không
            khóa để vẫn đổi lọc nhanh (race guard seqRef) và
            focus không rơi về body. Bốn nút khóa thật đã có
            describedby lý do khóa từ vòng 77. */}
        <span id="mrqc-tin-nhan-filter-status" role="status" className="sr-only">
          {loadingLists ? 'Đang tải danh sách tin theo trạng thái đã chọn, vui lòng chờ…' : ''}
        </span>
      </div>
      {/* MRQC r39 S3: như phía tin chờ xử lý — luôn mounted. */}
      <div className={sentError ? 'mt-2 flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>
        <span className="min-w-0 break-words [overflow-wrap:anywhere]" role="alert">{sentError ? `${sentError} Danh sách trống ở đây không có nghĩa là chưa có tin đã gửi nào.` : ''}</span>
        {/* MRQC r29 S3: như phía tin chờ xử lý — status sr-only
            báo đang thử lại phía tin đã gửi. */}
        <span id="mrqc-tin-nhan-sent-retry-status" role="status" className="sr-only">{sentError && loadingLists ? 'Đang thử lại tải tin đã gửi…' : ''}</span>
        {sentError ? (
          <button type="button" ref={sentRetryRef} aria-label={loadingLists ? 'Đang xử lý… thử lại tải tin đã gửi' : 'Thử lại tải tin đã gửi'} aria-disabled={loadingLists || undefined} aria-busy={loadingLists || undefined} aria-describedby={loadingLists ? 'mrqc-tin-nhan-sent-retry-status' : undefined} className={`min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-red-300 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]${loadingLists ? ' cursor-not-allowed opacity-50' : ''}`}
            onClick={() => { if (!loadingLists) void loadSent(requestedStatus); }}>{loadingLists ? 'Đang xử lý…' : 'Thử lại'}</button>
        ) : null}
      </div>
      {/* MRQC r31 S3: như dòng đếm tin chờ xử lý — luôn mounted,
          lọc từ trạng thái lỗi sang thành công số mới vẫn được
          thông báo dù focus ở nút lọc. */}
      <p ref={sentCountRef} tabIndex={-1} className={loadedStatus !== null && !sentError ? 'mt-2 text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role="status" aria-busy={loadingLists || undefined}>
        {loadedStatus !== null && !sentError ? (
          <>
            {/* MRQC r45 S3: ghi rõ tên trạng thái đã tải ngay sau
                số đếm — lọc sang trạng thái khác mà cùng số dòng
                thì chữ vùng sống không còn quay về y hệt. */}
            Số tin trong dữ liệu trả về cho trạng thái đã tải: {sent.length} (trạng thái: {loadedStatus === '' ? 'Tất cả' : NOTICE_STU[loadedStatus] ?? loadedStatus})
            {loadedStatus !== status ? ' (trạng thái đang chọn chưa được tải)' : ''}
            {loadingLists ? ' — đang tải lại, danh sách bên dưới là của lần tải trước' : ''}
          </>
        ) : (
          ''
        )}
      </p>
      <div className="mt-2">
        <AppTable
          caption="Tin kiểm soát chất lượng đã gửi"
          columns={[
            { key: 'title', header: 'Tiêu đề', render: (r: Row) => cellValueNode(nameLabel(r.Title, '(không rõ tiêu đề)')) },
            { key: 'group', header: 'Nhóm', render: (r: Row) => cellValueNode(nameLabel(r.GroupName, '') || nameLabel(r.GroupTag, '(không rõ nhóm)')) },
            { key: 'from', header: 'Người gửi', render: (r: Row) => cellValueNode(nameLabel(r.SendFrom, '(không rõ người gửi)')) },
            { key: 'recipient', header: 'Người nhận', render: (r: Row) => cellValueNode(nameLabel(r.Recipient, '(không rõ người nhận)')) },
            { key: 'stu', header: 'Trạng thái', render: (r: Row) => cellValueNode(NOTICE_STU[trimmedCode(r.NoticeStu)] ?? nameLabel(r.NoticeStu, '(không rõ trạng thái)')) },
            { key: 'time', header: 'Thời gian tạo nhóm', render: (r: Row) => cellValueNode(nameLabel(formatCellValue(r.CreateTime, 'CreateTime'), '(không rõ thời gian tạo nhóm)')) },
          ]}
          rows={sent}
          loading={loadingLists}
          // dot-1948: NoticeId/Id nullableStr nguyên văn; NoticeId trắng chặn fallback Id, trùng/trắng chung khóa — khóa trim (NoticeId trước, Id sau) + chỉ số, không giấu dòng trùng.
          getRowKey={(r: Row, i: number) => uniqueRowKey(trimmedCode(r.NoticeId) || trimmedCode(r.Id), i)}
          emptyTitle={
            sentError
              ? 'Chưa tải được tin đã gửi'
              : loadedStatus === status
                ? 'Chưa có tin đã gửi'
                : 'Đang tải tin đã gửi…'
          }
          emptyDescription={
            sentError
              ? 'Kiểm tra lỗi phía trên rồi bấm Thử lại.'
              : loadedStatus === status
                ? 'Không có tin kiểm soát chất lượng nào ở trạng thái đã chọn trong tháng này.'
                : 'Danh sách sẽ hiện khi tải xong.'
          }
        />
      </div>
    </div>
  );
}
