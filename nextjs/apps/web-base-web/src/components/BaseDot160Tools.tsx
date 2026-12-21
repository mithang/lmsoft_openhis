'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useRef, useState } from 'react';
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

const inputCls = 'min-h-[40px] w-full min-w-0 rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900';
const btnCls =
  'inline-flex min-h-[40px] items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50';
const btnGhostCls =
  'inline-flex min-h-[40px] items-center rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50';

function Status({ error, notice }: { error: string; notice: string }) {
  return (
    <>
      {error ? (
        <p role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="mt-3 rounded-md border border-teal-200 bg-teal-50 px-3 py-2 text-sm text-teal-900">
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

  async function load() {
    if (busyRef.current) return;
    const code = xmbm.trim();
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
      setError('Mã hạng mục đã đổi so với dữ liệu tỉ lệ đang hiển thị. Vui lòng tải lại tỉ lệ cho mã mới trước khi lưu.');
      return;
    }
    if (!xmbm.trim()) {
      setError('Vui lòng nhập Mã hạng mục phí trước khi lưu.');
      return;
    }
    for (const r of rows) {
      for (const f of YBBL_FIELDS) {
        // dot-2054: tỉ lệ mảng ['5']/bool/object không qua
        // String(...) thành số rồi gửi nguyên mảng trong entityList.
        if (identityText(r[f.name]) === '') {
          setError(`${f.label} không được để trống.`);
          return;
        }
        // dot-1966: Number() ép cả '0x10'/'0b101' (dòng nạp lạ,
        // ô number hiện trống) thành 16/5 rồi gửi chuỗi gốc
        // cho backend decimal; chỉ nhận text thập phân thật,
        // chữ số giữ nguyên trong payload chuỗi.
        if (!isDecimalText(identityText(r[f.name]))) {
          setError(`${f.label} phải là số từ 0 đến 100 (đúng kiểm tra biểu mẫu gốc).`);
          return;
        }
        const v = Number(identityText(r[f.name]));
        if (!Number.isFinite(v) || v < 0 || v > 100) {
          setError(`${f.label} phải là số từ 0 đến 100 (đúng kiểm tra biểu mẫu gốc).`);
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
      setNotice('Đã lưu tỉ lệ BHYT.');
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Lưu tỉ lệ BHYT thất bại'));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <section aria-label="Tỉ lệ BHYT hạng mục phí" className="mt-6 rounded-md border border-slate-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-slate-900">Tỉ lệ BHYT theo tính chất</h2>
      <p className="mt-1 text-sm text-slate-600">
        Nhập mã hạng mục phí để tải tỉ lệ thật qua API gốc, sửa
        tỷ lệ tự trả / hạn mức / tỷ lệ vượt hạn (0–100) rồi lưu bằng API gốc.
      </p>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="text-sm text-slate-700">
          Mã hạng mục
          <input className={inputCls} value={xmbm} disabled={busy} onChange={(e) => setXmbm(e.target.value)} placeholder="Mã hạng mục phí" />
        </label>
        <label className="text-sm text-slate-700">
          Tên hạng mục
          <input className={inputCls} value={xmmc} disabled={busy} onChange={(e) => setXmmc(e.target.value)} placeholder="Tên hạng mục phí" />
        </label>
        <div className="flex items-end gap-2">
          <button type="button" className={btnGhostCls} disabled={busy || !xmbm.trim()} onClick={() => void load()}>
            Tải tỉ lệ
          </button>
          <button type="button" className={btnCls} disabled={busy || !loaded || !rows.length || loadedCode !== xmbm.trim()} onClick={() => void save()}>
            Lưu tỉ lệ BHYT
          </button>
        </div>
      </div>
      {loaded && loadedCode !== xmbm.trim() ? (
        <p role="alert" className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Mã hạng mục đã đổi so với dữ liệu tỉ lệ đang hiển thị (mã {loadedCode}). Vui lòng tải lại tỉ lệ cho mã mới trước khi lưu.
        </p>
      ) : null}
      <Status error={error} notice={notice} />
      {rows.length ? (
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm" aria-label="Tỉ lệ BHYT theo tính chất">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-600">
                <th className="px-2 py-2">Tên tính chất</th>
                {YBBL_FIELDS.map((f) => (
                  <th key={f.name} className="px-2 py-2">{f.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={identityText(r.xzId) || i} className="border-b border-slate-100">
                  {/* dot-2054: tên/mã object/bool/Infinity -> '—'. */}
                  <td className="px-2 py-2">{identityText(r.xzmc) || identityText(r.xzId) || '—'}</td>
                  {YBBL_FIELDS.map((f) => (
                    <td key={f.name} className="px-2 py-2">
                      <input
                        className="w-28 rounded border border-slate-300 px-2 py-1"
                        type="number"
                        min={0}
                        max={100}
                        step="any"
                        inputMode="decimal"
                        aria-label={`${f.label} — ${identityText(r.xzmc) || identityText(r.xzId) || '—'}`}
                        value={identityText(r[f.name])}
                        disabled={busy}
                        onChange={(e) =>
                          setRows(rows.map((row, j) => (j === i ? { ...row, [f.name]: e.target.value } : row)))
                        }
                      />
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

  async function exportExcel() {
    if (busyRef.current) return;
    const cols = STAFF_EXPORT_COLS.filter((c) => chosen.includes(c.Name));
    if (!cols.length) {
      setError('Vui lòng chọn cột xuất.');
      return;
    }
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
    <section aria-label="Xuất Excel nhân viên" className="mt-6 rounded-md border border-slate-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-slate-900">Xuất Excel nhân viên</h2>
      <p className="mt-1 text-sm text-slate-600">
        Chọn cột xuất như bản gốc rồi xuất tệp Excel thật qua API gốc.
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        {STAFF_EXPORT_COLS.map((c) => (
          <label key={c.Name} className="flex items-center gap-1.5 text-sm text-slate-700">
            <input
              type="checkbox"
              disabled={busy}
              checked={chosen.includes(c.Name)}
              onChange={(e) =>
                setChosen(e.target.checked ? [...chosen, c.Name] : chosen.filter((n) => n !== c.Name))
              }
            />
            {c.Heading}
          </label>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="text-sm text-slate-700">
          Từ khóa
          <input className={inputCls} value={keyword} disabled={busy} onChange={(e) => setKeyword(e.target.value)} placeholder="Lọc theo mã / tên" />
        </label>
        <label className="flex items-end gap-2 pb-2 text-sm text-slate-700">
          <input type="checkbox" disabled={busy} checked={isContainFilter} onChange={(e) => setIsContainFilter(e.target.checked)} />
          Ghi từ khóa lọc vào tệp
        </label>
        <div className="flex items-end">
          <button type="button" className={btnCls} disabled={busy || !chosen.length} onClick={() => void exportExcel()}>
            {busy ? 'Đang xuất…' : 'Xuất Excel'}
          </button>
        </div>
      </div>
      <Status error={error} notice={notice} />
    </section>
  );
}
