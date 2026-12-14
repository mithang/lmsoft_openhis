'use client';

import { useState } from 'react';
import { ghztLabel, type OutpReg } from '@/lib/manage-api';
import { formatFee, outpRegTotalFee, validateOutpRegInput } from '@/lib/outp-reg';

/**
 * Tra cứu đăng ký khám — dot-126 #139 (Outpatient/OutpRegQuery qua BFF
 * /api/cis/dang-ky-kham). Chỉ đọc theo kh và/hoặc mzh biết trước —
 * endpoint vendor không liệt kê toàn viện. ghzt hiện mã thô + nhãn
 * vendor (0 Chờ quyết toán / 1 Đã quyết toán / 2 Đã trả); brxz và các
 * mã khác hiện thô. Không hardcode kh/mzh demo.
 */
export function OutpRegSearch() {
  const [kh, setKh] = useState('');
  const [mzh, setMzh] = useState('');
  const [rows, setRows] = useState<OutpReg[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function search() {
    const validated = validateOutpRegInput(kh, mzh);
    if (!validated.ok) {
      setError(validated.error);
      setRows(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (validated.query.kh) params.set('kh', validated.query.kh);
      if (validated.query.mzh) params.set('mzh', validated.query.mzh);
      const res = await fetch(`/api/cis/dang-ky-kham?${params.toString()}`);
      const json = (await res.json()) as { ok: boolean; data?: unknown; error?: string };
      if (!json.ok || !Array.isArray(json.data)) {
        setError(json.error ?? 'Không tra cứu được đăng ký khám.');
        setRows(null);
        return;
      }
      setRows(json.data as OutpReg[]);
    } catch {
      setError('Không kết nối được máy chủ BFF, vui lòng thử lại.');
      setRows(null);
    } finally {
      setLoading(false);
    }
  }

  const inputCls =
    'w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none';
  const thCls = 'px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-500';
  const tdCls = 'px-3 py-2 text-sm text-slate-800';

  return (
    <div data-testid="outp-reg-search" className="mt-4">
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void search();
        }}
      >
        <label className="min-w-44 flex-1 text-sm text-slate-700">
          Mã thẻ (kh)
          <input
            className={inputCls}
            value={kh}
            onChange={(e) => setKh(e.target.value)}
            placeholder="Nhập mã thẻ bệnh nhân"
            autoComplete="off"
          />
        </label>
        <label className="min-w-44 flex-1 text-sm text-slate-700">
          Số khám bệnh (mzh)
          <input
            className={inputCls}
            value={mzh}
            onChange={(e) => setMzh(e.target.value)}
            placeholder="Nhập số khám bệnh"
            autoComplete="off"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {loading ? 'Đang tra…' : 'Tra cứu'}
        </button>
      </form>
      <p className="mt-2 text-sm text-slate-600">
        Nhập ít nhất một trong hai mã. Chỉ tra được bệnh nhân đã biết mã — danh sách chờ khám toàn viện chưa mở
        (chờ duyệt methodcode Y027, mục #104).
      </p>

      {error ? (
        <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      {rows !== null && !error ? (
        rows.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">Không tìm thấy đăng ký khám nào khớp mã đã nhập.</p>
        ) : (
          <>
            <p className="mt-4 text-sm text-slate-600">Tìm thấy {rows.length} đăng ký khám.</p>
            <div className="mt-2 overflow-x-auto rounded-md border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className={thCls}>Số khám (mzh)</th>
                    <th className={thCls}>Bệnh nhân</th>
                    <th className={thCls}>Khoa (ks)</th>
                    <th className={thCls}>Bác sĩ (ys)</th>
                    <th className={thCls}>Ngày đăng ký (ghrq)</th>
                    <th className={thCls}>Trạng thái (ghzt)</th>
                    <th className={thCls}>Phí ghf / zlf / ckf / gbf</th>
                    <th className={thCls}>Tổng phí</th>
                    <th className={thCls}>Loại BN (brxz)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {rows.map((r, i) => (
                    <tr key={`${r.ghnm ?? r.mzh ?? 'row'}-${i}`}>
                      <td className={tdCls}>{r.mzh ?? '—'}</td>
                      <td className={tdCls}>
                        {r.xm ?? '—'}
                        {r.kh ? <span className="block text-xs text-slate-500">kh: {r.kh}</span> : null}
                      </td>
                      <td className={tdCls}>{r.ks ?? '—'}</td>
                      <td className={tdCls}>{r.ys ?? '—'}</td>
                      <td className={tdCls}>{r.ghrq ?? '—'}</td>
                      <td className={tdCls}>
                        {ghztLabel(r.ghzt)}
                        {r.ghzt ? <span className="block text-xs text-slate-500">mã: {r.ghzt}</span> : null}
                      </td>
                      <td className={tdCls}>
                        {formatFee(r.ghf)} / {formatFee(r.zlf)} / {formatFee(r.ckf)} / {formatFee(r.gbf)}
                      </td>
                      <td className={`${tdCls} font-semibold`}>{formatFee(outpRegTotalFee(r))}</td>
                      <td className={tdCls}>{r.brxz ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )
      ) : null}
    </div>
  );
}
