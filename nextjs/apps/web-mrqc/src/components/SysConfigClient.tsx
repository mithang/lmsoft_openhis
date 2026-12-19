'use client';

/**
 * dot-160 — cài đặt hệ thống MRQC: đọc Sys_Config thật qua BFF /api/qc/cai-dat
 * (MRQC.API Default/SysConfigList) + sửa Value theo Code (SysConfigSubmit,
 * đảo ngược bằng ghi lại giá trị cũ). dot-1550: danh sách trống chỉ kết luận
 * sau khi tải thành công (theo từ khóa đã áp dụng); lỗi tải hiện riêng kèm
 * thử lại, không khẳng định tĩnh dữ liệu mẫu có 0 dòng.
 */
import { useCallback, useEffect, useState } from 'react';
import { formatCellValue, friendlyErrorMessage } from '@his-next/i18n';

interface SysConfigRow {
  Code?: string | null;
  Name?: string | null;
  Value?: string | null;
  Memo?: string | null;
  LastModifierCode?: string | null;
  LastModifyTime?: string | null;
}

const inputCls = 'min-h-[44px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm';
const btnCls = 'min-h-[44px] rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50';

export function SysConfigClient() {
  const [keyword, setKeyword] = useState('');
  const [rows, setRows] = useState<SysConfigRow[]>([]);
  const [code, setCode] = useState('');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loadedKeyword, setLoadedKeyword] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (kw: string) => {
    setLoading(true); setLoadError('');
    try {
      const res = await fetch(`/api/qc/cai-dat?keyword=${encodeURIComponent(kw)}`);
      const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: SysConfigRow[]; error?: string } | null;
      if (!res.ok || !json?.ok) throw new Error(json?.error || `máy chủ trả HTTP ${res.status}`);
      setRows(json.data ?? []);
      setLoadedKeyword(kw);
    } catch (e) {
      setLoadError(friendlyErrorMessage(e, 'Không tải được cấu hình hệ thống'));
      setLoadedKeyword(null);
      setRows([]);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(''); }, [load]);

  return (
    <section className="mt-4" data-testid="sys-config">
      <form className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3"
        onSubmit={(e) => { e.preventDefault(); void load(keyword); }}>
        <label className="text-sm text-slate-700">Từ khóa (Mã/Tên cấu hình)
          <input className={inputCls} value={keyword} onChange={(e) => setKeyword(e.target.value)} />
        </label>
        <div className="flex items-end">
          <button className={btnCls} type="submit" disabled={loading}>{loading ? 'Đang tải…' : 'Truy vấn'}</button>
        </div>
      </form>
      {loadError ? (
        <div role="alert" className="mb-2 flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          <span>{loadError} Danh sách trống ở đây không có nghĩa là chưa có dòng cấu hình nào.</span>
          <button type="button" className="min-h-[44px] rounded-md border border-red-300 px-3 font-semibold" disabled={loading}
            onClick={() => void load(keyword)}>Thử lại</button>
        </div>
      ) : null}
      {error ? <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
      <p className="mb-2 text-sm text-slate-600">
        {loading && loadedKeyword === null
          ? 'Đang tải danh sách cấu hình…'
          : loadError
            ? 'Chưa tải được danh sách cấu hình.'
            : loadedKeyword?.trim()
              ? `Số dòng khớp từ khóa: ${rows.length}`
              : `Tổng số dòng: ${rows.length}`}
      </p>
      <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-100"><tr>
            {['Mã', 'Tên', 'Giá trị', 'Ghi chú', 'Người sửa cuối', 'Sửa cuối lúc'].map((h) => (
              <th key={h} className="px-3 py-2 font-semibold">{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="cursor-pointer border-t border-slate-100 hover:bg-teal-50"
                onClick={() => { setCode(row.Code ?? ''); setValue(row.Value ?? ''); }}>
                <td className="break-words px-3 py-2">{row.Code ?? ''}</td>
                <td className="break-words px-3 py-2">{row.Name ?? ''}</td>
                <td className="max-w-[240px] break-words px-3 py-2">{row.Value ?? ''}</td>
                <td className="break-words px-3 py-2">{row.Memo ?? ''}</td>
                <td className="break-words px-3 py-2">{row.LastModifierCode ?? ''}</td>
                <td className="break-words px-3 py-2">{formatCellValue(row.LastModifyTime ?? '', 'lastModifyTime')}</td>
              </tr>
            ))}
            {!rows.length && !loading && !loadError && loadedKeyword !== null ? (
              <tr><td className="px-3 py-4 text-slate-500" colSpan={6}>
                {loadedKeyword.trim()
                  ? `Không tìm thấy dòng cấu hình nào khớp từ khóa “${loadedKeyword.trim()}”.`
                  : 'Chưa có dòng cấu hình nào trong dữ liệu trả về của tổ chức này.'}
              </td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <section className="mt-4 rounded-md border border-slate-200 bg-white p-3">
        <h2 className="font-semibold">Cập nhật giá trị cấu hình</h2>
        <p className="mt-1 text-sm text-slate-600">
          Chỉ sửa Giá trị của dòng đã có (theo Mã, đúng tổ chức); đảo ngược bằng cách ghi lại giá trị cũ.
          Mã không tồn tại sẽ báo lỗi rõ, không tạo dòng mới. Bấm 1 dòng ở bảng để điền sẵn.
        </p>
        <form noValidate className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3"
          onSubmit={async (e) => {
            e.preventDefault();
            // dot-321: trống chặn tiếng Việt trước hộp xác nhận, không gọi API.
            if (!code.trim()) { setError('Vui lòng nhập Mã cấu hình'); return; }
            if (!value.trim()) { setError('Vui lòng nhập Giá trị mới'); return; }
            if (!window.confirm('Lưu cấu hình? Thao tác ghi vào dữ liệu thật.')) return;
            setBusy(true); setMsg(''); setError('');
            try {
              const res = await fetch('/api/qc/cai-dat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, value }),
              });
              const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; error?: string } | null;
              if (!res.ok || !json?.ok) throw new Error(json?.error || `máy chủ trả HTTP ${res.status}`);
              setMsg(json.message || 'Đã cập nhật cấu hình hệ thống');
              void load(keyword);
            } catch (err) {
              setError(friendlyErrorMessage(err, 'Không lưu được cấu hình'));
            } finally { setBusy(false); }
          }}>
          <label className="text-sm text-slate-700">Mã cấu hình
            <input className={inputCls} value={code} onChange={(e) => setCode(e.target.value)} required />
          </label>
          <label className="text-sm text-slate-700">Giá trị mới
            <input className={inputCls} value={value} onChange={(e) => setValue(e.target.value)} required />
          </label>
          <div className="flex items-end">
            <button className={btnCls} type="submit" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu cấu hình'}</button>
          </div>
        </form>
        {msg ? <p className="mt-2 rounded-md bg-teal-50 px-3 py-2 text-sm text-teal-900">{msg}</p> : null}
      </section>
    </section>
  );
}
