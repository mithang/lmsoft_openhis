'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ADVICE_COLUMNS,
  ADVICE_DETAILS,
  DEFAULT_YZLX,
  DEFAULT_ZYH,
  YZLX_OPTIONS,
  adviceCellText,
  adviceListState,
  type Yzlx,
} from '@/lib/doctor-advice';

/**
 * Xem y lệnh EMR chỉ-đọc (dot-134 #147) — dữ liệu thật qua BFF
 * /api/xem-y-lenh (WebAPI.Manage 8016 GetDoctorAdviceRecore, mẫu MRQC
 * dot-60). Form tra zyh + yzlx, 4 trạng thái loading/rỗng/lỗi/có dữ liệu,
 * bảng cuộn ngang trong khung để không tràn trang ở mobile, bấm dòng xem
 * chi tiết. Không nút ghi/giả; nội dung nguyên văn API trả.
 */
export function DoctorAdviceView() {
  const [zyh, setZyh] = useState(DEFAULT_ZYH);
  const [yzlx, setYzlx] = useState<Yzlx>(DEFAULT_YZLX);
  const [applied, setApplied] = useState<{ zyh: string; yzlx: Yzlx }>({
    zyh: DEFAULT_ZYH,
    yzlx: DEFAULT_YZLX,
  });
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const seqRef = useRef(0);

  const load = useCallback(async (q: { zyh: string; yzlx: Yzlx }) => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    setSelected(null);
    try {
      const qs = new URLSearchParams({ zyh: q.zyh, yzlx: q.yzlx });
      const r = await fetch(`/api/xem-y-lenh?${qs}`);
      const json: unknown = await r.json().catch(() => null);
      if (seq !== seqRef.current) return;
      // dot-2202: payload lệch spec BFF → lỗi tường minh, không rỗng/tổng giả.
      const state = adviceListState(json);
      if (state.error) {
        setError(state.error);
        setRows([]);
        setCount(0);
      } else {
        setRows(state.rows);
        setCount(state.count);
      }
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setRows([]);
      setCount(0);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(applied);
  }, [applied, load]);

  const selectedRow = selected !== null ? rows[selected] : undefined;

  return (
    <div className="mt-4">
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = zyh.trim();
          if (!trimmed) {
            setError('Số nhập viện không được để trống');
            return;
          }
          setApplied({ zyh: trimmed, yzlx });
        }}
      >
        <label className="flex min-w-[200px] flex-col gap-1 text-sm text-slate-700">
          Số nhập viện
          <input
            value={zyh}
            onChange={(e) => setZyh(e.target.value)}
            data-testid="y-lenh-zyh"
            className="min-h-[44px] rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            placeholder="vd. 01000"
          />
        </label>
        <label className="flex min-w-[200px] flex-col gap-1 text-sm text-slate-700">
          Loại y lệnh
          <select
            value={yzlx}
            onChange={(e) => setYzlx(e.target.value as Yzlx)}
            data-testid="y-lenh-yzlx"
            className="min-h-[44px] rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            {YZLX_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          data-testid="y-lenh-search"
          className="min-h-[44px] rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Tìm y lệnh
        </button>
      </form>

      <p className="mt-2 text-xs text-slate-500">
        Nguồn: hệ thống gốc · chỉ đọc, không ghi
      </p>

      {loading ? (
        <p className="mt-4 text-sm text-slate-600" data-testid="y-lenh-loading">
          Đang tải y lệnh…
        </p>
      ) : error ? (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800" data-testid="y-lenh-error">
          {error}
        </p>
      ) : rows.length === 0 ? (
        <div className="mt-4 rounded-md bg-slate-50 px-3 py-4 ring-1 ring-slate-200" data-testid="y-lenh-empty">
          <p className="text-sm font-medium text-slate-800">Không tìm thấy y lệnh nào</p>
          <p className="mt-1 text-sm text-slate-600">
            Bệnh nhân này chưa có y lệnh loại đã chọn, hoặc số nhập viện không đúng. Kiểm
            tra lại số nhập viện và loại y lệnh rồi thử lại.
          </p>
        </div>
      ) : (
        <>
          <p className="mt-3 text-sm text-slate-700" data-testid="y-lenh-total">
            Tổng {count} y lệnh · zyh {applied.zyh} · yzlx {applied.yzlx}
          </p>
          <div className="mt-2 overflow-x-auto rounded-md ring-1 ring-slate-200">
            <table className="min-w-full bg-white text-left text-sm" data-testid="y-lenh-table">
              <caption className="sr-only">Danh sách y lệnh</caption>
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  {ADVICE_COLUMNS.map((c) => (
                    <th key={c.field} className="whitespace-nowrap px-3 py-2 font-semibold text-slate-800">
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr
                    key={i}
                    onClick={() => setSelected(selected === i ? null : i)}
                    aria-selected={selected === i}
                    className={`cursor-pointer border-b border-slate-100 last:border-0 hover:bg-slate-50 ${
                      selected === i ? 'bg-teal-50' : ''
                    }`}
                  >
                    {ADVICE_COLUMNS.map((c) => (
                      <td key={c.field} className="whitespace-nowrap px-3 py-2 text-slate-800">
                        {adviceCellText(row[c.field])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {selectedRow ? (
            <dl
              className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 rounded-md bg-slate-50 px-3 py-3 ring-1 ring-slate-200 sm:grid-cols-2"
              data-testid="y-lenh-detail"
            >
              {ADVICE_DETAILS.map((c) => (
                <div key={c.field} className="flex flex-wrap gap-x-2 text-sm">
                  <dt className="font-medium text-slate-600">{c.label}:</dt>
                  <dd className="text-slate-900">{adviceCellText(selectedRow[c.field])}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-2 text-xs text-slate-500">Bấm một dòng để xem chi tiết y lệnh.</p>
          )}
        </>
      )}
    </div>
  );
}
