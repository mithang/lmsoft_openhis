'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useRef, useState } from 'react';
import { parseViDecimalText } from '@/lib/decimal-precision';
import { formatViDecimalInput } from '@/lib/culture';
import { identityText } from '@/lib/identity-text';
import { STAFF_EXPORT_COLS, STAFF_EXPORT_COOKIE_NAME } from '@/lib/staff-export';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2830 X-36

export { STAFF_EXPORT_COLS };

/**
 * UI thật cho 3 backend Base dot-147 trước đây chưa có giao diện (dot-160),
 * qua BFF /api/base (allowlist base-actions.ts, identity từ session):
 * - SysChargeItem_SaveYbblValue: tỉ lệ BHYT theo tính chất của hạng mục phí
 *   (form gốc ybbxblForm: xzmc + zfbl/fyxe/cxbl sửa trong dòng 0–100; đọc
 *   bằng SysChargeItem_GetYbbxblData keyValue=xmdm, lưu entityList+xmbm+xmmc).
 * - Staff_OutpatientExport: xuất Excel nhân viên (view gốc chọn cột từ
 *   colModel, Export() ghi cookie ExportExcelCols rồi OutpatientExport
 *   keyword/isContainFilter/colStanWidth=70 không kèm cols — dot-2541
 *   X-13 tương đương tường minh; backend trả {fileName, contentType,
 *   contentBase64}, BFF xóa cookie sau khi tiêu thụ như gốc).
 * Department_UpdateYbUpload nối bằng rowAction ở trang khoa/phòng.
 * Không tự ghi dữ liệu: chỉ ghi khi người dùng bấm Lưu/Xuất; giá trị đảo
 * ngược được (sửa lại tỉ lệ / cờ UploadYB, xuất file không ghi DB).
 */

type Row = Record<string, unknown>;

async function bffGet(action: string, params: Record<string, string>): Promise<unknown> {
  const qs = new URLSearchParams({ action, ...params });
  const res = await fetch(`/api/base?${qs.toString()}`, { headers: { accept: 'application/json' } });
  const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
  // dot-2058: error object/mảng không thành '[object Object]'.
  if (!res.ok || json?.ok !== true)
    throw new Error(
      typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`,
    );
  return json.data;
}

async function bffPost(action: string, payload: Record<string, unknown>): Promise<unknown> {
  const res = await fetch('/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });
  const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
  // dot-2058: error object/mảng không thành '[object Object]'.
  if (!res.ok || json?.ok !== true)
    throw new Error(
      typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`,
    );
  return json.data;
}

// dot-2896 (review159 X-21): vùng bấm dùng chung 40/36px -> 44px
// (tiêu chí dự án GOV.UK/WCAG 2.5.5, tiền lệ dot-2883 Consult);
// input/nút/nhãn checkbox/option lookup hưởng cùng hằng số.
const inputCls =
  'min-h-[44px] w-full min-w-0 rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus-visible:border-[#0A4D73] focus-visible:ring-2 focus-visible:ring-[#0A5C8C]';
const btnCls =
  'inline-flex min-h-[44px] items-center rounded-md bg-[#0A4D73] px-4 py-2 text-sm font-medium text-white hover:bg-[#073B5C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 disabled:opacity-50';
const btnGhostCls =
  'inline-flex min-h-[44px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2 disabled:opacity-50';

function Status({ error, notice }: { error: string; notice: string }) {
  return (
    <>
      {error ? (
        <p role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="mt-3 rounded-md border border-[#C7DFEE] bg-[#F4F9FC] px-3 py-2 text-sm text-[#062F49]">
          {notice}
        </p>
      ) : null}
    </>
  );
}

const YBBL_FIELDS = [
  { name: 'zfbl', label: 'Tỷ lệ tự trả (%)', type: 'number', step: 'any' },
  { name: 'fyxe', label: 'Hạn mức phí' },
  { name: 'cxbl', label: 'Tỷ lệ vượt hạn (%)' },
] as const;

export function ChargeItemYbblForm() {
  const [xmbm, setXmbm] = useState('');
  const [xmmc, setXmmc] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [loaded, setLoaded] = useState(false);
  // dot-1962: mã/tên đã tải (applied) tách khỏi draft xmbm/xmmc;
  // trước đây tải A rồi sửa o mã thanh B, Lưu ghi entityList của
  // A dưới xmbm B. Lưu dung applied của lần tải gần nhất.
  const [loadedCode, setLoadedCode] = useState('');
  const [loadedName, setLoadedName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  // dot-2830 (review149 X-36): trạng thái tải riêng cho nhãn
  // đếm — busy/error dùng chung cả lưu/validate nên không
  // suy ra loading/lỗi tải từ đó (lưu hỏng không làm tổng
  // đã tải thành chưa xác định, đang lưu không hiện Đang tải).
  const [loadingRows, setLoadingRows] = useState(false);
  const [loadError, setLoadError] = useState('');
  // dot-2620 (review107 X-21): lỗi validate gắn ô sai (aria-invalid/
  // describedby + inline + focus), banner giữ nguyên như dot-2617.
  const [fieldError, setFieldError] = useState<{ id: string; message: string } | null>(null);
  // dot-2828 (review149 X-21): nút kích hoạt disabled={busy}/
  // unmount cùng nhánh lỗi/loading làm focus rơi BODY suốt chu
  // kỳ, xong không ai trả — pending {gốc, kề, panel} + armed
  // gate theo chu kỳ busy thật, chỉ trả khi focus đã rơi BODY
  // (mẫu dot-2752/2811/2823).
  const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (busy) {
      pendingFocusArmedRef.current = true;
      return;
    }
    if (!pendingFocusArmedRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    pendingFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      const fallback = document.getElementById(target.fallbackId) as
        | HTMLButtonElement
        | HTMLInputElement
        | HTMLSelectElement
        | null;
      if (origin && !origin.disabled) origin.focus();
      else if (fallback && !fallback.disabled) fallback.focus();
      else document.getElementById(target.panelId)?.focus();
    }
  }, [busy]);

  function failField(id: string, message: string) {
    setError(message);
    setFieldError({ id, message });
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  }

  function clearFieldError(id: string) {
    if (fieldError?.id === id) setFieldError(null);
  }

  async function load() {
    pendingFocusRef.current = { id: 'ybbl-load-btn', fallbackId: 'ybbl-save-btn', panelId: 'ybbl-panel' };
    setBusy(true);
    setLoadingRows(true);
    setLoadError('');
    setError('');
    setNotice('');
    setFieldError(null);
    // dot-2666 (review123 X-36): xóa rows/loaded cũ khi tải mã
    // mới để bảng tỉ lệ của mã trước không hiện suốt lúc tải
    // (mẫu MedicineBhyt dot-2651); lỗi/rỗng thật xử lý như cũ.
    setRows([]);
    setLoaded(false);
    try {
      const data = await bffGet('SysChargeItem_GetYbbxblData', { keyValue: xmbm.trim() });
      // dot-2058: dòng không phải object bỏ (render/save crash).
      const list = Array.isArray(data)
        ? (data as unknown[]).filter(
            (r): r is Row => !!r && typeof r === 'object' && !Array.isArray(r),
          )
        : [];
      // dot-2544: tỉ lệ nạp hiện comma vi-VN (37,5); lưu canonical
      // dot như dot-2539, giá trị gửi không đổi. Rác giữ nguyên để
      // guard chặn kèm nhãn.
      setRows(
        list.map((r) => {
          const out: Row = { ...r };
          for (const f of YBBL_FIELDS) out[f.name] = formatViDecimalInput(r[f.name]);
          return out;
        }),
      );
      setLoaded(true);
      setLoadedCode(xmbm.trim());
      setLoadedName(xmmc.trim());
      if (!list.length) setNotice('Hạng mục này chưa có dòng tỉ lệ BHYT theo tính chất (dữ liệu rỗng thật).');
    } catch (e) {
      const message = friendlyErrorMessage(e, 'Không tải được tỉ lệ BHYT');
      setError(message);
      setLoadError(message);
      setRows([]);
      setLoaded(false);
    } finally {
      setBusy(false);
      setLoadingRows(false);
    }
  }

  async function save() {
    if (!loadedCode) {
      failField('ybbl-xmbm', 'Vui lòng nhập Mã hạng mục phí trước khi lưu.');
      return;
    }
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      for (const f of YBBL_FIELDS) {
        // dot-2058: tỉ lệ mảng ['5']/bool true/object không qua
        // String/Number thành số rồi gửi nguyên trong entityList
        // (bool hiện trống ở ô number nhưng Number(true)=1 qua).
        if (identityText(r[f.name]) === '') {
          failField(`ybbl-${i}-${f.name}`, `${f.label} không được để trống.`);
          return;
        }
        // dot-2058: Number() ép cả '0x10' thành 16 rồi gửi chuỗi
        // gốc cho backend decimal; chỉ nhận text thập phân thật.
        // dot-2539: tỉ lệ comma vi-VN ('37,5') nhận như binder gốc,
        // canonical dot khi gửi (JSON decimal chuỗi không culture).
        if (parseViDecimalText(identityText(r[f.name])) === null) {
          failField(
            `ybbl-${i}-${f.name}`,
            `${f.label} phải là số từ 0 đến 100 (đúng kiểm tra biểu mẫu gốc).`,
          );
          return;
        }
        const v = Number(parseViDecimalText(identityText(r[f.name])));
        if (!Number.isFinite(v) || v < 0 || v > 100) {
          failField(
            `ybbl-${i}-${f.name}`,
            `${f.label} phải là số từ 0 đến 100 (đúng kiểm tra biểu mẫu gốc).`,
          );
          return;
        }
      }
    }
    pendingFocusRef.current = { id: 'ybbl-save-btn', fallbackId: 'ybbl-load-btn', panelId: 'ybbl-panel' };
    setBusy(true);
    setError('');
    setNotice('');
    setFieldError(null);
    try {
      await bffPost('SysChargeItem_SaveYbblValue', {
        xmbm: loadedCode,
        xmmc: loadedName,
        // dot-2058: trim đệm trắng quanh số, không qua Number()
        // nên không mất chữ số thập phân đã gõ/nạp. dot-2539:
        // chuỗi comma canonical dot, giữ nguyên mọi chữ số.
        entityList: rows.map((r) => {
          const out: Row = { ...r };
          for (const f of YBBL_FIELDS) {
            if (typeof out[f.name] === 'string') {
              const t = (out[f.name] as string).trim();
              out[f.name] = parseViDecimalText(t) ?? t;
            }
          }
          return out;
        }),
      });
      setNotice('Đã lưu tỉ lệ BHYT.');
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Lưu tỉ lệ BHYT thất bại'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="ybbl-panel" tabIndex={-1} aria-busy={busy} aria-label="Tỉ lệ BHYT hạng mục phí" className="mt-6 rounded-md border border-slate-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-slate-900">Tỉ lệ BHYT theo tính chất</h2>
      <p className="mt-1 text-sm text-slate-600">
        Nhập mã hạng mục phí để tải tỉ lệ thật qua API gốc, sửa
        tỷ lệ tự trả / hạn mức / tỷ lệ vượt hạn (0–100) rồi lưu bằng API gốc.
      </p>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="text-sm text-slate-700" htmlFor="ybbl-xmbm">
          Mã hạng mục
          <input
            id="ybbl-xmbm"
            className={inputCls}
            value={xmbm}
            required
            aria-required="true"
            aria-invalid={fieldError?.id === 'ybbl-xmbm'}
            aria-describedby={fieldError?.id === 'ybbl-xmbm' ? 'ybbl-xmbm-error' : undefined}
            onChange={(e) => {
              setXmbm(e.target.value);
              clearFieldError('ybbl-xmbm');
            }}
            placeholder="Mã hạng mục phí"
          />
          {fieldError?.id === 'ybbl-xmbm' ? (
            <span id="ybbl-xmbm-error" className="mt-1 block text-sm text-red-700">
              {fieldError.message}
            </span>
          ) : null}
        </label>
        <label className="text-sm text-slate-700">
          Tên hạng mục
          <input className={inputCls} value={xmmc} onChange={(e) => setXmmc(e.target.value)} placeholder="Tên hạng mục phí" />
        </label>
        <div className="flex items-end gap-2">
          <button type="button" id="ybbl-load-btn" aria-controls="ybbl-panel" className={btnGhostCls} disabled={busy || !xmbm.trim()} onClick={() => void load()}>
            Tải tỉ lệ
          </button>
          <button type="button" id="ybbl-save-btn" aria-controls="ybbl-panel" className={btnCls} disabled={busy || !loaded || !rows.length} onClick={() => void save()}>
            Lưu tỉ lệ BHYT
          </button>
        </div>
      </div>
      <Status error={error} notice={notice} />
      {/* dot-2830 (review149 X-36): nhãn đếm bền vững — chưa
          tải/đang tải/lỗi tải chưa xác định, rỗng thật Tổng 0
          cạnh notice nguyên văn. */}
      <p className="mt-3 text-sm text-slate-600" data-testid="ybbl-count" aria-live="polite">
        {pagedCountStateLabel({
          loading: loadingRows,
          error: loadError,
          total: loaded ? rows.length : null,
          unit: 'dòng tỉ lệ BHYT',
          page: 1,
          totalPages: null,
          showPage: false,
        })}
      </p>
      {rows.length ? (
        <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng tỉ lệ BHYT theo tính chất (cuộn ngang)">
          <table className="w-full min-w-full text-sm" aria-label="Tỉ lệ BHYT theo tính chất">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-600">
                <th scope="col" className="px-2 py-2">Tên tính chất</th>
                {YBBL_FIELDS.map((f) => (
                  <th scope="col" key={f.name} className="px-2 py-2">{f.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={identityText(r.xzId) || i} className="border-b border-slate-100">
                  {/* dot-2058: tên/mã object/bool/Infinity -> '—'. */}
                  <td className="px-2 py-2">{identityText(r.xzmc) || identityText(r.xzId) || '—'}</td>
                  {YBBL_FIELDS.map((f) => (
                    <td key={f.name} className="px-2 py-2">
                      <input
                        id={`ybbl-${i}-${f.name}`}
                        className="min-h-[44px] w-28 rounded border border-slate-300 px-2 py-1"
                        // dot-2544: text+decimal để gõ comma vi-VN được;
                        // guard 0-100 fail-closed khi lưu như cũ.
                        type="text"
                        inputMode="decimal"
                        required
                        aria-required="true"
                        aria-invalid={fieldError?.id === `ybbl-${i}-${f.name}`}
                        aria-describedby={
                          fieldError?.id === `ybbl-${i}-${f.name}`
                            ? `ybbl-${i}-${f.name}-error`
                            : undefined
                        }
                        aria-label={`${f.label} — ${identityText(r.xzmc) || identityText(r.xzId) || '—'}`}
                        value={identityText(r[f.name])}
                        onChange={(e) => {
                          setRows(rows.map((row, j) => (j === i ? { ...row, [f.name]: e.target.value } : row)));
                          clearFieldError(`ybbl-${i}-${f.name}`);
                        }}
                      />
                      {fieldError?.id === `ybbl-${i}-${f.name}` ? (
                        <span id={`ybbl-${i}-${f.name}-error`} className="mt-1 block text-sm text-red-700">
                          {fieldError.message}
                        </span>
                      ) : null}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

export function StaffExportForm() {
  const [keyword, setKeyword] = useState('');
  const [isContainFilter, setIsContainFilter] = useState(false);
  // dot-2482: ExcelExportChooseColumns gốc checkbox chưa tích sẵn.
  const [chosen, setChosen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  // dot-2620 (review107 X-21): nhóm cột bắt buộc có hint/lỗi gắn
  // fieldset qua aria-describedby + focus ô Chọn tất cả khi chưa chọn.
  const [colsError, setColsError] = useState(false);
  // dot-2828 (review149 X-21): nút kích hoạt disabled={busy}/
  // unmount cùng nhánh lỗi/loading làm focus rơi BODY suốt chu
  // kỳ, xong không ai trả — pending {gốc, kề, panel} + armed
  // gate theo chu kỳ busy thật, chỉ trả khi focus đã rơi BODY
  // (mẫu dot-2752/2811/2823).
  const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (busy) {
      pendingFocusArmedRef.current = true;
      return;
    }
    if (!pendingFocusArmedRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    pendingFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      const fallback = document.getElementById(target.fallbackId) as
        | HTMLButtonElement
        | HTMLInputElement
        | HTMLSelectElement
        | null;
      if (origin && !origin.disabled) origin.focus();
      else if (fallback && !fallback.disabled) fallback.focus();
      else document.getElementById(target.panelId)?.focus();
    }
  }, [busy]);

  function failCols(message: string) {
    setError(message);
    setColsError(true);
    requestAnimationFrame(() => document.getElementById('staff-export-select-all')?.focus());
  }

  async function exportExcel() {
    const cols = STAFF_EXPORT_COLS.filter((c) => chosen.includes(c.Name));
    if (!cols.length) {
      failCols('Vui lòng chọn cột xuất');
      return;
    }
    pendingFocusRef.current = { id: 'staff-export-btn', fallbackId: 'staff-export-select-all', panelId: 'staff-export-panel' };
    setBusy(true);
    setError('');
    setNotice('');
    setColsError(false);
    try {
      // dot-2541 (X-13): Export() gốc ghi cookie ExportExcelCols
      // (JSON cột đã chọn, path "/") rồi gọi OutpatientExport chỉ với
      // keyword/isContainFilter/colStanWidth=70; BFF đọc + xóa cookie
      // như StaffController (RemoveCookie), không gửi cols trong body.
      // Thứ tự cols = colModel canonical (filter trên STAFF_EXPORT_COLS).
      document.cookie =
        `${STAFF_EXPORT_COOKIE_NAME}=${encodeURIComponent(JSON.stringify(cols))}` +
        '; path=/; SameSite=Lax';
      const data = (await bffPost('Staff_OutpatientExport', {
        keyword: keyword.trim(),
        colStanWidth: 70,
        isContainFilter,
      })) as { fileName?: string; contentType?: string; contentBase64?: string } | null;
      if (!data?.contentBase64) throw new Error('Hệ thống không trả nội dung tập tin Excel');
      const bytes = Uint8Array.from(atob(data.contentBase64), (ch) => ch.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: data.contentType || 'application/x-xls' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = data.fileName || 'Nhân viên.xls';
      a.click();
      URL.revokeObjectURL(url);
      setNotice(`Đã xuất ${data.fileName || 'tập tin Excel nhân viên'}.`);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Xuất Excel nhân viên thất bại'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="staff-export-panel" tabIndex={-1} aria-busy={busy} aria-label="Xuất Excel nhân viên" className="mt-6 rounded-md border border-slate-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-slate-900">Xuất Excel nhân viên</h2>
      <p className="mt-1 text-sm text-slate-600">
        Chọn xuất Excel các cột như bản gốc rồi xuất tệp Excel thật qua API gốc.
        Cột đã chọn được gửi qua cookie {STAFF_EXPORT_COOKIE_NAME} như bản gốc
        và tự xóa sau khi xuất; xuất file không ghi dữ liệu.
      </p>
      <fieldset
        className="mt-3"
        aria-describedby={
          colsError ? 'staff-export-cols-hint staff-export-cols-error' : 'staff-export-cols-hint'
        }
      >
        <legend className="sr-only">Cột xuất Excel</legend>
        <p id="staff-export-cols-hint" className="text-sm text-slate-600">
          Chọn ít nhất một cột để xuất.
        </p>
        {colsError ? (
          <p id="staff-export-cols-error" className="mt-1 text-sm text-red-700">
            Vui lòng chọn cột xuất
          </p>
        ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1.5 text-sm text-slate-700">
          <input
            id="staff-export-select-all"
            type="checkbox"
            className="h-6 w-6 shrink-0"
            disabled={busy}
            checked={chosen.length === STAFF_EXPORT_COLS.length}
            ref={(el) => {
              if (el) {
                el.indeterminate =
                  chosen.length > 0 && chosen.length < STAFF_EXPORT_COLS.length;
              }
            }}
            onChange={(e) => {
              setChosen(e.target.checked ? STAFF_EXPORT_COLS.map((c) => c.Name) : []);
              if (e.target.checked) setColsError(false);
            }}
          />
          Chọn tất cả
        </label>
        <span role="status" className="text-sm text-slate-500">
          Đã chọn {chosen.length}/{STAFF_EXPORT_COLS.length} cột
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-3">
        {STAFF_EXPORT_COLS.map((c) => (
          <label key={c.Name} className="flex items-center gap-1.5 text-sm text-slate-700">
            <input
              type="checkbox"
              className="h-6 w-6 shrink-0"
              disabled={busy}
              checked={chosen.includes(c.Name)}
              onChange={(e) => {
                setChosen(e.target.checked ? [...chosen, c.Name] : chosen.filter((n) => n !== c.Name));
                if (e.target.checked) setColsError(false);
              }}
            />
            {c.Heading}
          </label>
        ))}
      </div>
      </fieldset>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="text-sm text-slate-700">
          Từ khóa
          <input className={inputCls} disabled={busy} value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Họ tên/Mã nhân viên/Điện thoại" />
        </label>
        <label className="flex items-end gap-2 pb-2 text-sm text-slate-700">
          <input type="checkbox" className="h-6 w-6 shrink-0" disabled={busy} checked={isContainFilter} onChange={(e) => setIsContainFilter(e.target.checked)} />
          Bao gồm điều kiện lọc
        </label>
        <div className="flex items-end">
          <button type="button" id="staff-export-btn" aria-controls="staff-export-panel" className={btnCls} disabled={busy || !chosen.length} onClick={() => void exportExcel()}>
            {busy ? 'Đang xuất…' : 'Xuất Excel'}
          </button>
        </div>
      </div>
      <Status error={error} notice={notice} />
    </section>
  );
}
