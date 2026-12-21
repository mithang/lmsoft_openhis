'use client';

/**
 * dot-162 — cấu hình hệ thống EMR: đọc Sys_Config thật qua BFF /api/cau-hinh
 * (EMR.API api/Default/SysConfigList) + sửa Value theo Code
 * (SysConfigSubmit, đảo ngược bằng ghi lại giá trị cũ). Mẫu MRQC dot-160;
 * trường chấp nhận cả PascalCase lẫn camelCase như API trả.
 */
import { useCallback, useEffect, useState } from 'react';
import { ErrorState, LoadingState } from '@his-next/ui-web';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { parseSysConfigResp } from '@/lib/sys-config-payload';

type Row = Record<string, unknown>;
const pick = (r: Row, a: string, b: string): string => {
  const v = r[a] ?? r[b];
  // dot-2050: pick nuôi cả lưới lẫn form sửa cấu hình. Chuỗi giữ
  // nguyên văn (kể cả đệm — payload ghi không đổi), số hữu hạn/bool
  // giữ String(v) như cũ (Result 'true'/'false', px số); object/mảng/
  // số không hữu hạn -> '' thay '[object Object]'/'Infinity' để
  // không hiện thô và không nạp vào form rồi lưu đè.
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  if (typeof v === 'boolean') return String(v);
  return '';
};
// dot-2050: guard riêng đường ghi — Mã/Giá trị gốc không phải
// scalar (object/mảng/số không hữu hạn) thì không điền form,
// tránh bấm lưu ghi đè cấu hình thật bằng ''/'[object Object]'.
const isConfigScalar = (v: unknown): boolean =>
  v === null || v === undefined || typeof v === 'string' || typeof v === 'boolean' ||
  (typeof v === 'number' && Number.isFinite(v));
const configRowFillable = (r: Row): boolean =>
  isConfigScalar(r.Code ?? r.code) && isConfigScalar(r.Value ?? r.value);

const inputCls =
  'min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600';
const btnCls =
  'inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50';

export function SysConfigClient() {
  const [keyword, setKeyword] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [code, setCode] = useState('');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (kw: string) => {
    setError('');
    try {
      const res = await fetch(`/api/cau-hinh?keyword=${encodeURIComponent(kw)}`);
      const json = (await res.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;
      if (!res.ok || json?.ok !== true) throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `máy chủ trả HTTP ${res.status}`);
      // dot-2206: data SysConfigList luôn mảng entity + count khớp
      // (BFF route) — payload lạ là lỗi tường minh, không `?? []`
      // thành "0 dòng / không có dòng nào khớp" giả; rỗng thật []
      // vẫn hiện trống thật như cũ.
      const parsed = parseSysConfigResp(json);
      if (!parsed.ok) throw new Error(parsed.error);
      setRows(parsed.rows);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Không tải được cấu hình hệ thống'));
      // dot-2206: lỗi thì bỏ bảng (null) thay vì hiện tổng 0/rỗng
      // giả cạnh banner lỗi; retry qua ErrorState.
      setRows(null);
    }
  }, []);

  useEffect(() => { void load(''); }, [load]);

  return (
    <section className="mt-4" data-testid="sys-config">
      <form
        className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3"
        onSubmit={(e) => { e.preventDefault(); void load(keyword); }}
      >
        <label className="text-sm font-medium text-slate-800">
          Từ khóa (Mã/Tên cấu hình)
          <input className={inputCls} value={keyword} onChange={(e) => setKeyword(e.target.value)} />
        </label>
        <div className="flex items-end">
          <button className={btnCls} type="submit">Truy vấn</button>
        </div>
      </form>
      {error ? (
        <div data-testid="sys-config-error">
          <ErrorState title="Không tải được cấu hình hệ thống" description={error} onRetry={() => void load(keyword)} />
        </div>
      ) : null}
      {rows === null && !error ? <LoadingState label="Đang tải cấu hình hệ thống…" /> : null}
      {rows !== null ? (
        <>
          <p className="mb-2 text-sm text-slate-600" data-testid="sys-config-count">
            Tổng số dòng: {rows.length}
          </p>
          <div className="max-w-full overflow-x-auto rounded-md border border-slate-200 bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-100">
                <tr>
                  {/* dot-1360: bỏ cột mã người sửa cuối (denylist dot-1344/1356) — hiển thị kỹ thuật, thao tác chỉ cần Mã/Giá trị; giữ Sửa cuối lúc. */}
                  {['Mã', 'Tên', 'Giá trị', 'Ghi chú', 'Sửa cuối lúc'].map((h) => (
                    <th key={h} className="px-3 py-2 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr
                    key={i}
                    className="cursor-pointer border-t border-slate-100 hover:bg-teal-50"
                    onClick={() => {
                      if (!configRowFillable(row)) {
                        setError('Dòng cấu hình có Mã/Giá trị không phải văn bản — không điền vào form để tránh ghi đè dữ liệu thật');
                        return;
                      }
                      setCode(pick(row, 'Code', 'code'));
                      setValue(pick(row, 'Value', 'value'));
                    }}
                  >
                    <td className="break-words px-3 py-2">{pick(row, 'Code', 'code')}</td>
                    <td className="break-words px-3 py-2">{pick(row, 'Name', 'name')}</td>
                    <td className="max-w-[240px] break-words px-3 py-2">{pick(row, 'Value', 'value')}</td>
                    <td className="break-words px-3 py-2">{pick(row, 'Memo', 'memo')}</td>
                    <td className="break-words px-3 py-2">{formatCellValue(pick(row, 'LastModifyTime', 'lastModifyTime'), 'lastModifyTime')}</td>
                  </tr>
                ))}
                {rows.length === 0 ? (
                  <tr>
                    <td className="px-3 py-4 text-slate-500" colSpan={5}>
                      Không có dòng cấu hình nào khớp (dữ liệu thật từ API gốc).
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
      <section className="mt-4 rounded-md border border-slate-200 bg-white p-3">
        <h2 className="font-semibold">Cập nhật giá trị cấu hình</h2>
        <p className="mt-1 text-sm text-slate-600">
          Chỉ sửa giá trị của dòng đã có (theo Mã, đúng tổ chức); đảo ngược bằng cách ghi lại giá trị
          cũ. Mã không tồn tại sẽ báo lỗi rõ, không tạo dòng mới. Bấm 1 dòng ở bảng để điền sẵn.
        </p>
        <form noValidate
          className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3"
          onSubmit={async (e) => {
            e.preventDefault();
            // dot-321: trống chặn tiếng Việt trước hộp xác nhận, không gọi API.
            if (!code.trim()) { setError('Vui lòng nhập Mã cấu hình'); return; }
            if (!value.trim()) { setError('Vui lòng nhập Giá trị mới'); return; }
            if (!window.confirm('Lưu cấu hình? Thao tác ghi vào dữ liệu thật.')) return;
            setBusy(true); setMsg(''); setError('');
            try {
              const res = await fetch('/api/cau-hinh', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, value }),
              });
              const json = (await res.json().catch(() => null)) as
                | { ok?: boolean; message?: string; error?: string }
                | null;
              if (!res.ok || json?.ok !== true) throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `máy chủ trả HTTP ${res.status}`);
              setMsg(typeof json.message === 'string' && json.message.trim() ? json.message.trim() : 'Đã cập nhật cấu hình hệ thống');
              void load(keyword);
            } catch (err) {
              setError(friendlyErrorMessage(err, 'Không lưu được cấu hình'));
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="text-sm font-medium text-slate-800">
            Mã cấu hình
            <input className={inputCls} value={code} onChange={(e) => setCode(e.target.value)} required />
          </label>
          <label className="text-sm font-medium text-slate-800">
            Giá trị mới
            <input className={inputCls} value={value} onChange={(e) => setValue(e.target.value)} required />
          </label>
          <div className="flex items-end">
            <button className={btnCls} type="submit" disabled={busy}>
              {busy ? 'Đang lưu…' : 'Lưu cấu hình'}
            </button>
          </div>
        </form>
        {msg ? <p className="mt-2 rounded-md bg-teal-50 px-3 py-2 text-sm text-teal-900" data-testid="sys-config-msg">{msg}</p> : null}
      </section>
    </section>
  );
}
