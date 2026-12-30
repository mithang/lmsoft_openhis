'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useId, useRef, useState } from 'react';
import { DIRTY_FORM_MESSAGE } from '@/lib/form-a11y';
import { isDecimalText } from '@/lib/decimal-precision';
import { identityText } from '@/lib/identity-text';

/**
 * UI thật cho 3 backend Base dot-147 trước đây chưa có giao diện (dot-160),
 * qua BFF /api/base (allowlist base-actions.ts, identity từ session):
 * - SysChargeItem_SaveYbblValue: tỉ lệ BHYT theo tính chất của hạng mục phí
 *   (form gốc ybbxblForm: xzmc + zfbl/fyxe/cxbl sửa trong dòng 0–100; đọc
 *   bằng SysChargeItem_GetYbbxblData keyValue=xmdm, lưu entityList+xmbm+xmmc).
 * - Staff_OutpatientExport: xuất Excel nhân viên (view gốc chọn cột từ
 *   colModel rồi OutpatientExport keyword/cols/colStanWidth/isContainFilter;
 *   backend trả {fileName, contentType, contentBase64}).
 * Department_UpdateYbUpload nối bằng rowAction ở trang khoa/phòng.
 * Không tự ghi dữ liệu: chỉ ghi khi người dùng bấm Lưu/Xuất; giá trị đảo
 * ngược được (sửa lại tỉ lệ / cờ UploadYB, xuất file không ghi DB).
 */

type Row = Record<string, unknown>;

async function bffGet(action: string, params: Record<string, string>): Promise<unknown> {
  const qs = new URLSearchParams({ action, ...params });
  const res = await fetch(`/api/base?${qs.toString()}`, { headers: { accept: 'application/json' } });
  const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
  // dot-2054: error object/mảng không thành '[object Object]'.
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
  // dot-2054: error object/mảng không thành '[object Object]'.
  if (!res.ok || json?.ok !== true)
    throw new Error(
      typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`,
    );
  return json.data;
}

// dot-3412: premium ocean/trắng (bảng gradient đầu, thẻ trạng thái, focus-visible, đích chạm ≥44px) theo mẫu HIS/EMR, senior tự approve; không đổi logic/API/form-binding.
// dot-3359: đích chạm form tối thiểu 44px + vòng focus rõ.
// Vòng 31 S3: biểu mẫu thật — Enter ở ô mã/tên là Tải tỉ lệ,
// Enter ở ô tỉ lệ là Lưu (nút Lưu gắn biểu mẫu sửa bằng thuộc
// tính form, Enter không tải lại làm mất sửa đổi chưa lưu),
// Enter ở ô từ khóa là Xuất Excel; ô chữ/số/tìm kiếm readOnly
// khi busy và ô tích aria-disabled + guard thay disabled gốc
// để tiêu điểm không rơi về body khi Enter kích hoạt thao tác
// từ chính ô đang giữ tiêu điểm; aria-busy báo trạng thái bận.
// Vòng 25 S4b: nút không dùng disabled gốc — nút đang giữ tiêu
// điểm mà tự vô hiệu (đạt trạng thái chọn tất cả/bỏ chọn, hoặc
// busy khi tải/lưu/xuất) làm tiêu điểm rơi về body. Thay bằng
// aria-disabled + handler tự chặn đúng điều kiện cũ, tiêu điểm
// ở lại nút, trình đọc màn hình vẫn nghe trạng thái không dùng
// được; không đổi API/nghiệp vụ/nhãn.
const inputCls =
  'min-h-[44px] w-full min-w-0 rounded-[var(--his-radius-sm)] border border-[var(--his-control-border)] bg-white px-3 py-2 text-base text-[var(--his-ocean-text)] shadow-[0_1px_2px_rgb(7_59_92/0.06)] outline-none transition placeholder:text-[var(--his-ocean-text-muted)] focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)] read-only:cursor-not-allowed read-only:bg-[var(--his-ocean-bg)] sm:text-sm';
const btnCls =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--his-radius-sm)] bg-[image:var(--his-gradient-primary)] px-4 py-2 text-sm font-semibold text-white shadow-[0_4px_14px_rgb(10_92_140/0.25)] transition hover:bg-[image:var(--his-gradient-primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:shadow-none';
const btnGhostCls =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--his-radius-sm)] border border-[var(--his-control-border)] bg-white px-4 py-2 text-sm font-medium text-[var(--his-ocean-header)] transition hover:border-[var(--his-ocean-primary)] hover:bg-[var(--his-ocean-tint)] focus:outline-none focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

function Status({ error, notice }: { error: string; notice: string }) {
  return (
    <>
      {error ? (
        <p role="alert" className="mt-3 rounded-[var(--his-radius-md)] border border-red-200 border-l-4 border-l-red-700 bg-red-50 px-4 py-3 text-sm font-medium leading-6 text-red-800 shadow-[0_4px_14px_rgb(7_59_92/0.08)]">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" aria-live="polite" className="mt-3 rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] border-l-4 border-l-[var(--his-ocean-primary)] bg-[var(--his-ocean-tint)] px-4 py-3 text-sm font-medium leading-6 text-[var(--his-ocean-header)]">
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
  // dot-1945: mã mà rows hiện tại thuộc về — nạp theo mã A
  // rồi đổi ô mã sang B (kể cả đổi trong lúc đang nạp) mà
  // Lưu thì trước đây ghi tỉ lệ của A vào B. Lưu chỉ được
  // khi ô mã còn khớp mã đã nạp; lệch thì phải tải lại.
  const [loadedCode, setLoadedCode] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  // dot-3359: lỗi validation gắn đúng trường (aria-invalid +
  // aria-describedby + focus trường lỗi đầu tiên) thay vì chỉ
  // banner chung; snapshot lúc tải để báo thay đổi chưa lưu.
  const [fieldError, setFieldError] = useState<{ key: string; message: string } | null>(null);
  const [loadedSnapshot, setLoadedSnapshot] = useState('');
  const xmbmId = useId();
  const xmmcId = useId();
  const ybblEditFormId = useId();
  const dirty = loaded && loadedSnapshot !== JSON.stringify(rows);
  // Vòng 25 S4b: điều kiện không lưu được dùng chung cho
  // aria-disabled và guard bấm, đúng điều kiện disabled cũ.
  const saveUnavailable = busy || !loaded || !rows.length || loadedCode !== xmbm.trim();

  function failField(key: string, message: string, focusId: string) {
    setFieldError({ key, message });
    setError(message);
    requestAnimationFrame(() => document.getElementById(focusId)?.focus());
  }

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = DIRTY_FORM_MESSAGE;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function load() {
    if (busyRef.current) return;
    const code = xmbm.trim();
    if (!code) {
      failField('xmbm', 'Vui lòng nhập Mã hạng mục phí trước khi tải tỉ lệ.', xmbmId);
      return;
    }
    setFieldError(null);
    busyRef.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const data = await bffGet('SysChargeItem_GetYbbxblData', { keyValue: code });
      // dot-2054: dòng không phải object bỏ (render/save crash).
      const list = Array.isArray(data)
        ? (data as unknown[]).filter(
            (r): r is Row => !!r && typeof r === 'object' && !Array.isArray(r),
          )
        : [];
      setRows(list);
      setLoadedSnapshot(JSON.stringify(list));
      setLoadedCode(code);
      setLoaded(true);
      if (!list.length) setNotice('Hạng mục này chưa có dòng tỉ lệ BHYT theo tính chất (dữ liệu rỗng thật).');
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Không tải được tỉ lệ BHYT'));
      setRows([]);
      setLoadedCode('');
      setLoaded(false);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function save() {
    if (busyRef.current) return;
    if (loaded && loadedCode !== xmbm.trim()) {
      failField(
        'xmbm',
        'Mã hạng mục đã đổi so với dữ liệu tỉ lệ đang hiển thị. Vui lòng tải lại tỉ lệ cho mã mới trước khi lưu.',
        xmbmId,
      );
      return;
    }
    if (!xmbm.trim()) {
      failField('xmbm', 'Vui lòng nhập Mã hạng mục phí trước khi lưu.', xmbmId);
      return;
    }
    for (const [i, r] of rows.entries()) {
      for (const f of YBBL_FIELDS) {
        // dot-2054: tỉ lệ mảng ['5']/bool/object không qua
        // String(...) thành số rồi gửi nguyên mảng trong entityList.
        if (identityText(r[f.name]) === '') {
          failField(`${i}-${f.name}`, `${f.label} không được để trống.`, `ybbl-${i}-${f.name}`);
          return;
        }
        // dot-1966: Number() ép cả '0x10'/'0b101' (dòng nạp lạ,
        // ô number hiện trống) thành 16/5 rồi gửi chuỗi gốc
        // cho backend decimal; chỉ nhận text thập phân thật,
        // chữ số giữ nguyên trong payload chuỗi.
        if (!isDecimalText(identityText(r[f.name]))) {
          failField(
            `${i}-${f.name}`,
            `${f.label} phải là số từ 0 đến 100 (đúng kiểm tra biểu mẫu gốc).`,
            `ybbl-${i}-${f.name}`,
          );
          return;
        }
        const v = Number(identityText(r[f.name]));
        if (!Number.isFinite(v) || v < 0 || v > 100) {
          failField(
            `${i}-${f.name}`,
            `${f.label} phải là số từ 0 đến 100 (đúng kiểm tra biểu mẫu gốc).`,
            `ybbl-${i}-${f.name}`,
          );
          return;
        }
      }
    }
    busyRef.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await bffPost('SysChargeItem_SaveYbblValue', {
        xmbm: xmbm.trim(),
        xmmc: xmmc.trim(),
        // dot-1966: trim đệm trắng quanh số, không qua Number()
        // nên không mất chữ số thập phân đã gõ/nạp.
        entityList: rows.map((r) => {
          const out: Row = { ...r };
          for (const f of YBBL_FIELDS) {
            if (typeof out[f.name] === 'string') out[f.name] = (out[f.name] as string).trim();
          }
          return out;
        }),
      });
      setLoadedSnapshot(JSON.stringify(rows));
      setFieldError(null);
      setNotice('Đã lưu tỉ lệ BHYT.');
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Lưu tỉ lệ BHYT thất bại'));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <section aria-label="Tỉ lệ BHYT hạng mục phí" className="relative mt-6 min-w-0 overflow-hidden rounded-[var(--his-radius-lg)] border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[0_4px_14px_rgb(7_59_92/0.08)] sm:p-5 sm:pt-6">
      {/* Vòng 23 S2 premium ocean (senior tự duyệt, docs/round23-s2-premium.md):
          thẻ trắng vạch gradient, phân cấp tiêu đề, huy hiệu phạm vi/trạng thái
          bằng chữ; chỉ trình bày, không đổi API/nghiệp vụ/data-testid. */}
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Danh mục thu phí</p>
          <h2 className="mt-1 break-words text-xl font-extrabold tracking-tight text-[var(--his-ocean-deep)]">Tỉ lệ BHYT theo tính chất</h2>
        </div>
        <span className="inline-flex min-h-[32px] shrink-0 items-center rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-3 py-1 text-xs font-bold text-[var(--his-ocean-header)]">
          BHYT · Theo tính chất
        </span>
      </div>
      <p className="mt-1.5 max-w-3xl text-sm leading-6 text-[var(--his-ocean-text-muted)]">
        Nhập mã hạng mục phí để tải tỉ lệ thật qua API gốc, sửa
        tỷ lệ tự trả / hạn mức / tỷ lệ vượt hạn (0–100) rồi lưu bằng API gốc.
      </p>
      <form aria-busy={busy || undefined} onSubmit={(e) => { e.preventDefault(); if (!busy) void load(); }} className="mt-4 grid grid-cols-1 gap-3 rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-3 sm:grid-cols-3 sm:p-4">
        <label htmlFor={xmbmId} className="text-sm font-semibold text-[var(--his-ocean-deep)]">
          Mã hạng mục <span aria-hidden="true" className="text-red-600">*</span>
          <input
            id={xmbmId}
            className={inputCls}
            value={xmbm}
            readOnly={busy}
            aria-required="true"
            aria-invalid={fieldError?.key === 'xmbm' ? true : undefined}
            aria-describedby={fieldError?.key === 'xmbm' ? 'ybbl-error-xmbm' : undefined}
            onChange={(e) => {
              setXmbm(e.target.value);
              if (fieldError?.key === 'xmbm') setFieldError(null);
            }}
            placeholder="Mã hạng mục phí"
          />
          {fieldError?.key === 'xmbm' ? (
            <span id="ybbl-error-xmbm" className="mt-1 block text-sm font-medium text-red-700">
              {fieldError.message}
            </span>
          ) : null}
        </label>
        <label htmlFor={xmmcId} className="text-sm font-semibold text-[var(--his-ocean-deep)]">
          Tên hạng mục
          <input id={xmmcId} className={inputCls} value={xmmc} readOnly={busy} onChange={(e) => setXmmc(e.target.value)} placeholder="Tên hạng mục phí" />
        </label>
        <div className="flex items-end gap-2">
          <button type="submit" className={btnGhostCls} aria-disabled={busy} aria-busy={busy || undefined}>
            Tải tỉ lệ
          </button>
          <button type="submit" form={ybblEditFormId} className={btnCls} aria-disabled={saveUnavailable} aria-busy={busy || undefined}>
            Lưu tỉ lệ BHYT
          </button>
          {dirty ? (
            <span role="status" className="inline-flex min-h-[44px] items-center self-center rounded-full border border-[var(--his-ocean-border)] border-l-4 border-l-[var(--his-ocean-primary)] bg-white px-3 py-1 text-sm font-semibold text-[var(--his-ocean-header)]">
              Có thay đổi chưa lưu
            </span>
          ) : null}
        </div>
      </form>
      {loaded && loadedCode === xmbm.trim() ? (
        <p role="status" className="mt-3 inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-x-2 rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-3 py-1 text-sm font-medium text-[var(--his-ocean-deep)]">
          <span className="font-bold">Đã tải mã {loadedCode}</span>
          <span aria-hidden="true" className="text-[var(--his-ocean-primary)]">·</span>
          <span className="tabular-nums">{rows.length.toLocaleString('vi-VN')} dòng tỉ lệ</span>
        </p>
      ) : null}
      {loaded && loadedCode !== xmbm.trim() ? (
        <p role="alert" className="mt-3 rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] border-l-4 border-l-[var(--his-ocean-primary)] bg-[var(--his-ocean-tint)] px-4 py-3 text-sm font-medium text-[var(--his-ocean-deep)]">
          Mã hạng mục đã đổi so với dữ liệu tỉ lệ đang hiển thị (mã {loadedCode}). Vui lòng tải lại tỉ lệ cho mã mới trước khi lưu.
        </p>
      ) : null}
      <Status error={error} notice={notice} />
      {rows.length ? (
        <form id={ybblEditFormId} aria-busy={busy || undefined} onSubmit={(e) => { e.preventDefault(); if (!saveUnavailable) void save(); }}>
        <div role="region" aria-label="Bảng tỉ lệ BHYT theo tính chất" tabIndex={0} className="his-crud-table his-crud-scroll mt-3 max-w-full overflow-x-auto rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-white shadow-[0_4px_14px_rgb(7_59_92/0.08)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
          <table className="min-w-[640px] w-full text-left text-sm" aria-label="Tỉ lệ BHYT theo tính chất">
            <caption className="sr-only">Tỉ lệ BHYT theo tính chất</caption>
            <thead className="bg-[image:var(--his-gradient-thead)] text-white">
              <tr>
                <th scope="col" className="whitespace-nowrap px-3 py-3 font-semibold">Tên tính chất</th>
                {YBBL_FIELDS.map((f) => (
                  <th key={f.name} scope="col" className="whitespace-nowrap px-3 py-3 font-semibold">{f.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={identityText(r.xzId) || i} className="border-t border-[var(--his-ocean-border)] transition hover:bg-[var(--his-ocean-bg)]">
                  {/* dot-2054: tên/mã object/bool/Infinity -> '—'. */}
                  <td className="px-3 py-2.5 align-middle font-semibold text-[var(--his-ocean-deep)]">{identityText(r.xzmc) || identityText(r.xzId) || '—'}</td>
                  {YBBL_FIELDS.map((f) => (
                    <td key={f.name} className="px-3 py-2.5 align-middle">
                      <input
                        id={`ybbl-${i}-${f.name}`}
                        className="min-h-[44px] min-w-[44px] w-28 rounded-[var(--his-radius-sm)] border border-[var(--his-control-border)] bg-white px-3 py-2 text-right text-base tabular-nums text-[var(--his-ocean-text)] outline-none transition focus:border-[var(--his-ocean-primary)] focus:ring-2 focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)] read-only:cursor-not-allowed read-only:bg-[var(--his-ocean-bg)] sm:text-sm"
                        type="number"
                        min={0}
                        max={100}
                        step="any"
                        inputMode="decimal"
                        aria-label={`${f.label} — ${identityText(r.xzmc) || identityText(r.xzId) || '—'}`}
                        aria-invalid={fieldError?.key === `${i}-${f.name}` ? true : undefined}
                        aria-describedby={
                          fieldError?.key === `${i}-${f.name}` ? `ybbl-error-${i}-${f.name}` : undefined
                        }
                        value={identityText(r[f.name])}
                        readOnly={busy}
                        onChange={(e) => {
                          if (fieldError?.key === `${i}-${f.name}`) setFieldError(null);
                          setRows(rows.map((row, j) => (j === i ? { ...row, [f.name]: e.target.value } : row)));
                        }}
                      />
                      {fieldError?.key === `${i}-${f.name}` ? (
                        <span
                          id={`ybbl-error-${i}-${f.name}`}
                          className="mt-1 block max-w-40 text-sm font-medium text-red-700"
                        >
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
        </form>
      ) : loaded ? (
        <p role="status" className="mt-3 rounded-[var(--his-radius-md)] border border-dashed border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-6 text-center text-sm font-medium text-[var(--his-ocean-deep)]">
          Hạng mục này chưa có dòng tỉ lệ BHYT nào từ hệ thống gốc.
        </p>
      ) : null}
    </section>
  );
}

/** Cột xuất nhân viên đúng StaffExport backend (view gốc lấy từ colModel lưới Staff). */
export const STAFF_EXPORT_COLS = [
  { Heading: 'Mã nhân viên', Name: 'gh', Width: 90 },
  { Heading: 'Họ tên', Name: 'Name', Width: 140 },
  { Heading: 'Giới tính', Name: 'Gender', Width: 80 },
  { Heading: 'Chức vụ', Name: 'zc', Width: 110 },
  { Heading: 'Điện thoại', Name: 'MobilePhone', Width: 110 },
  { Heading: 'Mã BHYT', Name: 'gjybdm', Width: 100 },
  { Heading: 'Khoa', Name: 'DepartmentName', Width: 140 },
  { Heading: 'Tổ chức', Name: 'OrganizeName', Width: 140 },
  { Heading: 'Trạng thái', Name: 'zt', Width: 90 },
] as const;

export function StaffExportForm() {
  const [keyword, setKeyword] = useState('');
  const [isContainFilter, setIsContainFilter] = useState(false);
  const [chosen, setChosen] = useState<string[]>(STAFF_EXPORT_COLS.map((c) => c.Name));
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  // dot-3359: lỗi chưa chọn cột gắn vào nhóm cột + focus ô đầu tiên.
  const [colsError, setColsError] = useState<string | null>(null);
  const keywordId = useId();
  const colsErrorId = useId();
  // Vòng 25 S4b: điều kiện không bấm được dùng chung cho
  // aria-disabled và guard bấm, đúng điều kiện disabled cũ —
  // bấm đạt trạng thái chọn hết/bỏ hết không gỡ tiêu điểm.
  const selectAllUnavailable = busy || chosen.length === STAFF_EXPORT_COLS.length;
  const clearColsUnavailable = busy || chosen.length === 0;

  async function exportExcel() {
    if (busyRef.current) return;
    const cols = STAFF_EXPORT_COLS.filter((c) => chosen.includes(c.Name));
    if (!cols.length) {
      setColsError('Vui lòng chọn ít nhất một cột xuất.');
      setError('Vui lòng chọn ít nhất một cột xuất.');
      requestAnimationFrame(() =>
        document.getElementById(`staff-export-col-${STAFF_EXPORT_COLS[0].Name}`)?.focus(),
      );
      return;
    }
    setColsError(null);
    busyRef.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const data = (await bffPost('Staff_OutpatientExport', {
        keyword: keyword.trim(),
        cols,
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
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <section aria-label="Xuất Excel nhân viên" className="relative mt-6 min-w-0 overflow-hidden rounded-[var(--his-radius-lg)] border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[0_4px_14px_rgb(7_59_92/0.08)] sm:p-5 sm:pt-6">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Quản trị người dùng</p>
          <h2 className="mt-1 break-words text-xl font-extrabold tracking-tight text-[var(--his-ocean-deep)]">Xuất Excel nhân viên</h2>
        </div>
        <span className="inline-flex min-h-[32px] shrink-0 items-center rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-3 py-1 text-xs font-bold text-[var(--his-ocean-header)]">
          Excel · Dữ liệu nhân viên
        </span>
      </div>
      <p className="mt-1.5 max-w-3xl text-sm leading-6 text-[var(--his-ocean-text-muted)]">
        Chọn cột xuất như bản gốc rồi xuất tệp Excel thật qua API gốc.
      </p>
      <form aria-busy={busy || undefined} onSubmit={(e) => { e.preventDefault(); if (!busy) void exportExcel(); }}>
      <fieldset
        className="mt-3"
        aria-describedby={colsError ? colsErrorId : undefined}
      >
        <legend className="text-sm font-semibold text-[var(--his-ocean-deep)]">
          Cột xuất <span aria-hidden="true" className="text-red-600">*</span>
        </legend>
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <p role="status" aria-live="polite" className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--his-ocean-border)] border-l-4 border-l-[var(--his-ocean-primary)] bg-[var(--his-ocean-tint)] px-3 py-1 text-sm font-semibold tabular-nums text-[var(--his-ocean-deep)]">
            Đã chọn {chosen.length} / {STAFF_EXPORT_COLS.length} cột xuất.
          </p>
          <button
            type="button"
            data-testid="staff-export-select-all"
            aria-disabled={selectAllUnavailable}
            onClick={() => { if (selectAllUnavailable) return; setColsError(null); setChosen(STAFF_EXPORT_COLS.map((c) => c.Name)); }}
            className={btnGhostCls}
          >
            Chọn tất cả cột
          </button>
          <button
            type="button"
            data-testid="staff-export-clear-cols"
            aria-disabled={clearColsUnavailable}
            onClick={() => { if (clearColsUnavailable) return; setChosen([]); }}
            className={btnGhostCls}
          >
            Bỏ chọn tất cả
          </button>
        </div>
        <div className="flex flex-wrap gap-1">
          {STAFF_EXPORT_COLS.map((c) => (
            <label
              key={c.Name}
              htmlFor={`staff-export-col-${c.Name}`}
              className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center gap-2 rounded-full border border-[var(--his-ocean-border)] bg-white px-3 py-2 text-sm font-medium text-[var(--his-ocean-text)] shadow-[var(--his-shadow-sm)] transition hover:border-[var(--his-ocean-accent)] hover:bg-[var(--his-ocean-bg)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--his-ocean-primary)] has-[:checked]:border-[var(--his-ocean-primary)] has-[:checked]:bg-[var(--his-ocean-tint)] has-[:checked]:font-semibold has-[:checked]:text-[var(--his-ocean-deep)] has-[:disabled]:cursor-not-allowed"
            >
              <input
                id={`staff-export-col-${c.Name}`}
                type="checkbox"
                className="h-5 w-5 shrink-0 accent-[var(--his-ocean-primary)] aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                aria-disabled={busy}
                checked={chosen.includes(c.Name)}
                aria-invalid={colsError ? true : undefined}
                aria-describedby={colsError ? colsErrorId : undefined}
                onChange={(e) => {
                  if (busy) return;
                  setColsError(null);
                  setChosen(e.target.checked ? [...chosen, c.Name] : chosen.filter((n) => n !== c.Name));
                }}
              />
              {c.Heading}
            </label>
          ))}
        </div>
        {colsError ? (
          <p id={colsErrorId} role="alert" className="mt-1 text-sm font-medium text-red-700">
            {colsError}
          </p>
        ) : null}
      </fieldset>
      <div className="mt-4 grid grid-cols-1 gap-3 rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-3 sm:grid-cols-3 sm:p-4">
        <label htmlFor={keywordId} className="text-sm font-semibold text-[var(--his-ocean-deep)]">
          Từ khóa
          <input id={keywordId} type="search" className={inputCls} value={keyword} readOnly={busy} onChange={(e) => setKeyword(e.target.value)} placeholder="Lọc theo mã / tên" />
        </label>
        <label className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center gap-2 self-end rounded-[var(--his-radius-sm)] border border-transparent px-2 py-2 text-sm font-medium text-[var(--his-ocean-text)] transition hover:border-[var(--his-ocean-border)] hover:bg-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--his-ocean-primary)] has-[:checked]:border-[var(--his-ocean-border)] has-[:checked]:bg-white has-[:checked]:font-semibold has-[:checked]:text-[var(--his-ocean-deep)]">
          <input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--his-ocean-primary)] aria-disabled:cursor-not-allowed aria-disabled:opacity-50" aria-disabled={busy} checked={isContainFilter} onChange={(e) => {
            if (busy) return;
            setIsContainFilter(e.target.checked);
          }} />
          Ghi từ khóa lọc vào tệp
        </label>
        <div className="flex items-end">
          <button type="submit" className={btnCls} aria-disabled={busy} aria-busy={busy || undefined}>
            {busy ? 'Đang xuất…' : 'Xuất Excel'}
          </button>
        </div>
      </div>
      </form>
      <Status error={error} notice={notice} />
    </section>
  );
}
