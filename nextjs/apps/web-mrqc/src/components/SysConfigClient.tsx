'use client';

/**
 * dot-160 — cài đặt hệ thống MRQC: đọc Sys_Config thật qua BFF /api/qc/cai-dat
 * (MRQC.API Default/SysConfigList) + sửa Value theo Code (SysConfigSubmit,
 * đảo ngược bằng ghi lại giá trị cũ). dot-1550: danh sách trống chỉ kết luận
 * sau khi tải thành công (theo từ khóa đã áp dụng); lỗi tải hiện riêng kèm
 * thử lại, không khẳng định tĩnh dữ liệu mẫu có 0 dòng.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { objectRows, trimmedCode, uniqueRowKey } from '@/lib/code-match';

interface SysConfigRow {
  Code?: string | null;
  Name?: string | null;
  Value?: string | null;
  Memo?: string | null;
  LastModifierCode?: string | null;
  LastModifyTime?: string | null;
}

const inputCls = 'min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';
const btnCls = 'min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md bg-[#003087] px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';

// dot-1884: ô toàn khoảng trắng/rỗng/vắng (cột char đệm) hiện '—' như
// text() ở SsoAdminGrids/Users, không hiện ô trắng; giá trị thật kể cả
// đệm hai đầu giữ nguyên văn. Chỉ hiển thị — bấm dòng vẫn điền giá trị gốc.
// MRQC r62 S2: ô bảng qua nameLabel thay text() trần — trim đệm,
// rỗng hiện fallback tiếng Việt có dấu thay "—" trần (mẫu vòng
// 56–61); giá trị thật bấm dòng vẫn điền nguyên văn.
function nameLabel(v: string | null | undefined, fallback: string): string {
  const text = v?.trim() ?? '';
  // MRQC r71 S2: gạch ngắn trần "-" cũng là placeholder như
  // vòng 64–67; MRQC r79 S2: gạch trần bấm dòng điền trống và
  // không qua kiểm bắt buộc khi lưu.
  return text === '' || text === '—' || text === '-' ? fallback : text;
}

// MRQC r27 S3: ô trống dấu gạch trần bị trình đọc màn hình đọc là
// "gạch ngang" hoặc bỏ qua — hiện gạch cho mắt, chữ cho trình đọc,
// như cellValueNode của ManageBrowse (vòng 4).
// MRQC r37 S2: giá trị thật bọc span bẻ chuỗi liền như ManageBrowse
// vòng 29 — span [overflow-wrap:anywhere] thu nhỏ bề ngang tối
// thiểu (min-content) của ô, kể cả ô Tên chỉ có break-words trần
// (break-word không thu min-content) nên tên cấu hình chuỗi liền
// dài không còn ép bảng phình ngang mobile.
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

export function SysConfigClient() {
  const [keyword, setKeyword] = useState('');
  const [rows, setRows] = useState<SysConfigRow[]>([]);
  const [code, setCode] = useState('');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  // MRQC r10 S3: chỉ ô trống khi kiểm tra tại chỗ mới aria-invalid +
  // describedby; lỗi lưu máy chủ không đánh dấu ô nào.
  const [fieldError, setFieldError] = useState<'code' | 'value' | null>(null);
  // MRQC r10 S3: chọn dòng cấu hình xong chuyển focus tới ô Giá trị
  // mới (biểu mẫu dưới bảng được điền, không còn lặng lẽ).
  const valueRef = useRef<HTMLInputElement | null>(null);
  // MRQC r27 S3: ô Mã để chuyển focus khi kiểm tra tại chỗ sai.
  const codeRef = useRef<HTMLInputElement | null>(null);
  const [loadError, setLoadError] = useState('');
  const [loadedKeyword, setLoadedKeyword] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  // (dot-1608) Thử lại đúng từ khóa của lần yêu cầu lỗi; phản hồi về muộn
  // không ghi đè lần tải mới; kết quả lưu gắn mã đã gửi.
  const [requestedKeyword, setRequestedKeyword] = useState('');
  const [savedCode, setSavedCode] = useState('');
  const seqRef = useRef(0);
  // MRQC r26 S3: nút Thử lại + dòng đếm — thử lại thành công
  // chuyển focus tới dòng đếm thay vì rơi về body.
  const loadRetryRef = useRef<HTMLButtonElement | null>(null);
  const resultCountRef = useRef<HTMLParagraphElement | null>(null);

  const load = useCallback(async (kw: string) => {
    const seq = ++seqRef.current;
    // MRQC r85 S2: từ khóa gạch trần "-"/" — " chuẩn hóa thành
    // rỗng (không lọc) một lần tại biên tải qua nameLabel như
    // giá trị bắt buộc vòng 79 — trước đây gửi nguyên văn rồi
    // dòng đếm/thông điệp hiện gạch trần như từ khóa thật; giá
    // trị thật chỉ trim hai đầu, nội dung bên trong giữ nguyên.
    const effectiveKeyword = nameLabel(kw, '');
    setRequestedKeyword(effectiveKeyword);
    // MRQC r26 S3: không xóa lỗi lúc bắt đầu — khối lỗi kèm nút
    // Thử lại đang focus phải còn mounted suốt lúc thử lại, chỉ
    // xóa khi tải thành công (lỗi lại thì cập nhật chữ tại chỗ).
    setLoading(true);
    try {
      const res = await fetch(`/api/qc/cai-dat?keyword=${encodeURIComponent(effectiveKeyword)}`);
      const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: SysConfigRow[]; error?: string } | null;
      const dataRows = objectRows<SysConfigRow>(json?.data); // dot-2145
      // MRQC r76 S2: error gạch trần/đệm qua nameLabel lùi
      // fallback có dấu kèm HTTP như vòng 75, không hiện gạch trần.
      if (!res.ok || json?.ok !== true || dataRows === null) throw new Error(nameLabel(json?.error, `Không tải được cấu hình hệ thống (HTTP ${res.status})`));
      if (seq !== seqRef.current) return;
      setRows(dataRows);
      setLoadError('');
      setLoadedKeyword(effectiveKeyword);
      // MRQC r26 S3: thử lại thành công thì nút Thử lại biến mất
      // theo khối lỗi — focus vẫn ở nút đó thì chuyển tới dòng
      // đếm kết quả; tải bằng nút gửi không chuyển focus.
      if (document.activeElement === loadRetryRef.current)
        requestAnimationFrame(() => resultCountRef.current?.focus());
    } catch (e) {
      if (seq !== seqRef.current) return;
      setLoadError(friendlyErrorMessage(e, 'Không tải được cấu hình hệ thống'));
      setLoadedKeyword(null);
      setRows([]);
    } finally { if (seq === seqRef.current) setLoading(false); }
  }, []);

  useEffect(() => { void load(''); }, [load]);

  return (
    <section className="mt-4 min-w-0 max-w-full" data-testid="sys-config">
      <form role="search" aria-label="Tìm kiếm cấu hình hệ thống" className="mb-3 grid min-w-0 max-w-full grid-cols-1 gap-2 sm:grid-cols-3"
        onSubmit={(e) => { e.preventDefault(); if (loading) return; void load(keyword); }}>
        {/* MRQC r42 S2: nhãn chiếm 2/3 cột — lưới 3 cột chỉ có
            nhãn + nút nên trống 1/3, ô từ khóa bị bóp còn 1/3. */}
        <label className="min-w-0 text-sm text-slate-700 sm:col-span-2">Từ khóa (Mã/Tên cấu hình)
          {/* MRQC r82 S2: ô từ khóa hỗn hợp mã/tên tắt viết hoa/
              tự sửa/kiểm chính tả như ô mã/giá trị cấu hình —
              bàn phím mobile không đổi mã gõ vào trước khi tìm. */}
          <input type="search" name="keyword" enterKeyHint="search" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} className={inputCls} value={keyword} onChange={(e) => setKeyword(e.target.value)} />
        </label>
        <div className="flex min-w-0 max-w-full items-end">
          {/* MRQC r75 S3: nút Truy vấn bị khóa khi đang tải trỏ
              aria-describedby tới vùng status dòng đếm luôn
              mounted nói lý do khóa (mẫu DonXinClient vòng 74);
              rảnh thì bỏ describedby. */}
          <button className={`${btnCls}${loading ? ' cursor-not-allowed opacity-50' : ''}`} type="submit" aria-disabled={loading || undefined} aria-busy={loading || undefined} aria-describedby={loading ? 'mrqc-sysconfig-result-status' : undefined} aria-label={loading ? 'Đang tải… danh sách cấu hình' : undefined}>{loading ? 'Đang tải…' : 'Truy vấn'}</button>
        </div>
      </form>
      {/* MRQC r46 S3: khối lỗi tải luôn mounted (sr-only khi
          trống) như DonXinClient vòng 42 — vùng role="alert"
          chèn kèm nội dung không thông báo tin cậy; nút Thử lại
          ngoài vùng alert, chỉ hiện khi có lỗi nên không focus
          được lúc khối đang ẩn. MRQC r53 S3: nút Thử lại khi bận đổi chữ hiện + tên truy cập sang "Đang xử lý…" như nút gửi (Label-in-Name), vẫn mounted/focus được. */}
      <div className={loadError ? 'mb-2 flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>
        <span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">{loadError ? `${loadError} Danh sách trống ở đây không có nghĩa là chưa có dòng cấu hình nào.${nameLabel(keyword, '') !== requestedKeyword ? ' Thử lại sẽ tải đúng từ khóa của lần yêu cầu trước, chưa áp dụng từ khóa hiện tại trên biểu mẫu.' : ''}` : ''}</span>
        {loadError ? (
          <button type="button" ref={loadRetryRef} aria-label={loading ? 'Đang xử lý… thử lại tải danh sách cấu hình' : 'Thử lại tải danh sách cấu hình'} aria-disabled={loading || undefined} aria-busy={loading || undefined} aria-describedby={loading ? 'mrqc-sysconfig-result-status' : undefined} className={`min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-red-300 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]${loading ? ' cursor-not-allowed opacity-50' : ''}`}
            onClick={() => { if (!loading) void load(requestedKeyword); }}>{loading ? 'Đang xử lý…' : 'Thử lại'}</button>
        ) : null}
      </div>
      {/* MRQC r36 S3: vùng sống lỗi/thành công luôn mounted, trống
          sr-only — mount kèm nội dung không thông báo tin cậy. */}
      <p id="mrqc-sysconfig-error" role="alert" className={error ? 'break-words [overflow-wrap:anywhere] rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>{error}</p>
      {/* MRQC r46 S3: hai vùng status luôn mounted, trống
          sr-only — trước đây chèn kèm nội dung khi từ khóa đổi/
          bắt đầu tải lại nên không thông báo tin cậy. */}
      <p className={loadedKeyword !== null && nameLabel(keyword, '') !== loadedKeyword && !loadError ? 'mb-2 break-words [overflow-wrap:anywhere] text-sm text-slate-600' : 'sr-only'} role="status">
        {loadedKeyword !== null && nameLabel(keyword, '') !== loadedKeyword && !loadError ? <>Từ khóa trên biểu mẫu đã thay đổi nhưng chưa được tìm; danh sách bên dưới vẫn thuộc lần tìm trước{loadedKeyword ? ` với từ khóa “${loadedKeyword}”` : ' (không lọc từ khóa)'}. Bấm Truy vấn để áp dụng.</> : ''}
      </p>
      <p className={loading && loadedKeyword !== null ? 'mb-2 text-sm text-slate-600' : 'sr-only'} role="status">
        {loading && loadedKeyword !== null ? 'Đang tải lại… Bảng bên dưới là kết quả của lần tải trước, chưa phải điều kiện đang yêu cầu.' : ''}
      </p>
      {/* MRQC r55 S3: thử lại sau lỗi tải phải thông báo trong
          vùng status — loadedKeyword bị xóa khi lỗi nên nhánh
          "đang tải lại" cũ không chạy, dòng đếm đứng yên ở câu
          lỗi suốt lúc thử lại. */}
      {/* MRQC r75 S3: div bọc có id làm đích aria-describedby lý
          do khóa cho nút Truy vấn/Thử lại khi đang tải (mẫu
          StaffByDuty vòng 72, DonXinClient vòng 74); thẻ p dòng
          đếm cũ nguyên vẹn trong div bọc. */}
      <div id="mrqc-sysconfig-result-status">
      <p ref={resultCountRef} tabIndex={-1} className="mb-2 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]" role="status" aria-busy={loading || undefined}>
        {loading && loadError
          ? 'Đang thử lại tải danh sách cấu hình…'
          : loading && loadedKeyword === null
            ? 'Đang tải danh sách cấu hình…'
            : loadError
              ? 'Chưa tải được danh sách cấu hình.'
              : loadedKeyword
                ? `Số dòng khớp từ khóa đã tìm “${loadedKeyword}”: ${rows.length}`
                : `Tổng số dòng: ${rows.length}`}
        {loading && loadedKeyword !== null ? ' — đang tải lại, số này là của lần tải trước' : ''}
      </p>
      </div>
      {/* MRQC r24 S3: khung cuộn ngang là vùng cuộn có tên +
          tabIndex 0, mẫu toàn văn r21 — nút chọn chỉ ở cột Mã
          nên Tab không cuộn tới các cột phía phải bằng bàn
          phím được. */}
      <div className="min-w-0 max-w-full overflow-x-auto rounded-md border border-slate-200 bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]" role="region" aria-label="Bảng danh sách cấu hình hệ thống" tabIndex={0}>
        <table className="min-w-full text-left text-sm">
          <caption className="sr-only">Danh sách cấu hình hệ thống</caption>
          <thead className="bg-slate-100"><tr>
            {['Mã', 'Tên', 'Giá trị', 'Ghi chú', 'Người sửa cuối', 'Sửa cuối lúc'].map((h) => (
              <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {/* dot-1969: khóa Code trim + chỉ số như mọi bảng khác, không chỉ chỉ số. */}
            {rows.map((row, i) => (
              <tr key={uniqueRowKey(row.Code, i)} className="cursor-pointer border-t border-slate-100 hover:bg-slate-100"
                // MRQC r79 S2: mã/giá trị gạch trần điền trống như
                // ô bảng hiện fallback — trước đây điền "-" trông
                // hợp lệ rồi qua kiểm trim() lưu thật; giá trị thật
                // giữ nguyên văn kể cả đệm như dot-1884.
                onClick={() => { setCode(nameLabel(row.Code, '') ? row.Code ?? '' : ''); setValue(nameLabel(row.Value, '') ? row.Value ?? '' : ''); setMsg(''); setError(''); setFieldError(null); setSavedCode(''); }}>
                <td className="break-words [overflow-wrap:anywhere] px-3 py-2">
                  {/* MRQC r1 S3: trước đây chỉ bấm chuột cả dòng mới chọn
                      được — bàn phím/trình đọc màn hình không tới được.
                      Nút thật 44px, tên truy cập theo mã, focus mẫu 3.
                      MRQC r83 S3: bảng không tháo khi tải lại nên nút
                      chọn dòng vẫn bấm được suốt lúc đang tải lại/
                      đang lưu mà tên + aria-pressed không đổi —
                      aria-describedby trỏ vùng status luôn mounted
                      vòng 75 nói bảng là của lần tải trước/đang lưu
                      (mẫu nút lọc TinNhan vòng 81, DonXin vòng 82);
                      rảnh thì bỏ. Không khóa nút: chọn trước trong
                      lúc chờ giữ nguyên, focus không rơi về body. */}
                  <button
                    type="button"
                    // MRQC r51 S3: tên truy cập dùng đúng chữ đang
                    // hiện — mã trống hiện fallback, không hiện
                    // "—" trong tên (Label-in-Name).
                    aria-label={`${nameLabel(row.Code, '(không rõ mã cấu hình)')} — chọn cấu hình này để sửa`}
                    aria-pressed={nameLabel(code, '') !== '' && trimmedCode(code) === trimmedCode(row.Code)}
                    aria-describedby={loading ? 'mrqc-sysconfig-result-status' : busy ? 'mrqc-sysconfig-save-status' : undefined}
                    onClick={() => { setCode(nameLabel(row.Code, '') ? row.Code ?? '' : ''); setValue(nameLabel(row.Value, '') ? row.Value ?? '' : ''); setMsg(''); setError(''); setFieldError(null); setSavedCode(''); valueRef.current?.focus(); }}
                    className="inline-flex min-h-[44px] min-w-[44px] max-w-full items-center break-words [overflow-wrap:anywhere] rounded-sm px-1 text-left font-medium text-[#003087] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
                  >
                    {/* MRQC r76 S2: mã gạch trần/đệm qua nameLabel
                        như tên truy cập ở trên, không hiện gạch trần. */}
                    {nameLabel(row.Code, '(không rõ mã cấu hình)')}
                  </button>
                </td>
                <td className="break-words px-3 py-2">{cellValueNode(nameLabel(row.Name, '(không rõ tên cấu hình)'))}</td>
                <td className="max-w-[240px] break-words [overflow-wrap:anywhere] px-3 py-2">{cellValueNode(nameLabel(row.Value, '(không rõ giá trị)'))}</td>
                <td className="break-words [overflow-wrap:anywhere] px-3 py-2">{cellValueNode(nameLabel(row.Memo, '(không rõ ghi chú)'))}</td>
                <td className="break-words [overflow-wrap:anywhere] px-3 py-2">{cellValueNode(nameLabel(row.LastModifierCode, '(không rõ mã người sửa cuối)'))}</td>
                <td className="break-words [overflow-wrap:anywhere] px-3 py-2">{cellValueNode(nameLabel(formatCellValue(row.LastModifyTime ?? '', 'lastModifyTime'), '(không rõ thời gian sửa cuối)'))}</td>
              </tr>
            ))}
            {!rows.length && !loading && !loadError && loadedKeyword !== null ? (
              <tr><td className="break-words [overflow-wrap:anywhere] px-3 py-4 text-slate-500" colSpan={6}>
                {loadedKeyword
                  ? `Không tìm thấy dòng cấu hình nào khớp từ khóa “${loadedKeyword}”.`
                  : 'Chưa có dòng cấu hình nào trong dữ liệu trả về của tổ chức này.'}
              </td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <section className="mt-4 min-w-0 max-w-full rounded-md border border-slate-200 bg-white p-3">
        <h2 className="font-semibold">Cập nhật giá trị cấu hình</h2>
        <p className="mt-1 text-sm text-slate-600">
          Chỉ sửa Giá trị của dòng đã có (theo Mã, đúng tổ chức); đảo ngược bằng cách ghi lại giá trị cũ.
          Mã không tồn tại sẽ báo lỗi rõ, không tạo dòng mới. Bấm mã cấu hình ở bảng (hoặc cả dòng) để điền sẵn.
        </p>
        <form noValidate className="mt-2 grid min-w-0 max-w-full grid-cols-1 gap-2 sm:grid-cols-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            // dot-321: trống chặn tiếng Việt trước hộp xác nhận, không gọi API.
            // MRQC r79 S2: mã/giá trị gạch trần "-"/" — " qua
            // nameLabel như giá trị bắt buộc vòng 78 — kiểm
            // trim() cũ hỏi xác nhận lưu cho mã "-" rồi POST
            // ghi thật; giá trị thật vẫn gửi nguyên văn.
            if (!nameLabel(code, '')) { setFieldError('code'); setError('Vui lòng nhập Mã cấu hình'); codeRef.current?.focus(); return; }
            if (!nameLabel(value, '')) { setFieldError('value'); setError('Vui lòng nhập Giá trị mới'); valueRef.current?.focus(); return; }
            if (!window.confirm(`Lưu cấu hình cho mã “${code.trim()}”? Thao tác ghi vào dữ liệu thật.`)) return;
            setBusy(true); setMsg(''); setError(''); setFieldError(null);
            try {
              const res = await fetch('/api/qc/cai-dat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, value }),
              });
              const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; error?: string } | null;
              // MRQC r76 S2: error/message gạch trần/đệm qua
              // nameLabel như tải ở trên (vòng 75 loại trừ file này).
              if (!res.ok || json?.ok !== true) throw new Error(nameLabel(json?.error, `Không lưu được cấu hình (HTTP ${res.status})`));
              setSavedCode(code);
              setMsg(nameLabel(json.message, 'Đã cập nhật cấu hình hệ thống'));
              await load(loadedKeyword ?? keyword);
            } catch (err) {
              setError(friendlyErrorMessage(err, 'Không lưu được cấu hình'));
            } finally { setBusy(false); }
          }}>
          <label className="min-w-0 text-sm text-slate-700">Mã cấu hình<span aria-hidden="true"> *</span><span className="sr-only"> (bắt buộc)</span>
            <input ref={codeRef} name="code" autoComplete="off" enterKeyHint="done" autoCapitalize="none" autoCorrect="off" spellCheck={false} className={inputCls} value={code} onChange={(e) => { setCode(e.target.value); setMsg(''); if (fieldError === 'code') { setFieldError(null); setError(''); } }} required aria-describedby={fieldError === 'code' ? 'mrqc-sysconfig-error' : undefined} aria-invalid={fieldError === 'code' ? true : undefined} />
          </label>
          {/* MRQC r42 S2: giá trị cấu hình thường dài (đường
              dẫn/JSON) nên nhãn chiếm 2/3 cột, nút xuống hàng dưới.
              MRQC r53 S3: ô Giá trị chống tự viết hoa/tự sửa như
              ô Mã — giá trị đường dẫn/JSON/mã bị bàn phím di động
              sửa lặng lẽ là sai dữ liệu khi lưu. */}
          <label className="min-w-0 text-sm text-slate-700 sm:col-span-2">Giá trị mới<span aria-hidden="true"> *</span><span className="sr-only"> (bắt buộc)</span>
            <input ref={valueRef} name="value" autoComplete="off" enterKeyHint="done" autoCapitalize="none" autoCorrect="off" spellCheck={false} className={inputCls} value={value} onChange={(e) => { setValue(e.target.value); setMsg(''); if (fieldError === 'value') { setFieldError(null); setError(''); } }} required aria-describedby={fieldError === 'value' ? 'mrqc-sysconfig-error' : undefined} aria-invalid={fieldError === 'value' ? true : undefined} />
          </label>
          <div className="flex min-w-0 max-w-full items-end">
            {/* MRQC r75 S3: nút Lưu bị khóa khi đang lưu trỏ
                aria-describedby tới vùng status sr-only luôn
                mounted dưới biểu mẫu nói lý do khóa (mẫu
                LoginForm/LogoutButton vòng 70) — vùng thông báo
                đã lưu trống suốt lúc lưu nên không trỏ tới đó
                được; rảnh thì bỏ describedby. */}
            <button className={`${btnCls}${busy ? ' cursor-not-allowed opacity-50' : ''}`} type="submit" aria-disabled={busy || undefined} aria-busy={busy || undefined} aria-describedby={busy ? 'mrqc-sysconfig-save-status' : undefined} aria-label={busy ? 'Đang lưu… cấu hình' : undefined}>{busy ? 'Đang lưu…' : 'Lưu cấu hình'}</button>
          </div>
        </form>
        {/* MRQC r75 S3: vùng status sr-only luôn mounted, trống
            khi không lưu — đích aria-describedby lý do khóa của
            nút Lưu khi đang lưu, đồng thời thông báo đang lưu. */}
        <span id="mrqc-sysconfig-save-status" role="status" className="sr-only">
          {busy ? 'Đang lưu cấu hình, vui lòng chờ…' : ''}
        </span>
        <p className={msg ? 'mt-2 rounded-md border border-[#003087] bg-white px-3 py-2 text-sm text-slate-800' : 'sr-only'} role="status">{msg ? <span className="break-words [overflow-wrap:anywhere]">{msg}{savedCode ? ` (mã đã lưu: ${savedCode})` : ''}</span> : ''}</p>
      </section>
    </section>
  );
}
