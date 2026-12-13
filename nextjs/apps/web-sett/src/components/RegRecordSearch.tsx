'use client';

import { useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { formatDateTimeVi, formatVND } from '@/lib/money';

/**
 * Tra cứu hồ sơ đăng ký + tiền phí đã thu — dữ liệu THẬT qua BFF
 * /api/sett/reg-record (Sett.API 7002 OutpatRegRecord, không cần JWT).
 * Đúng tên field gốc .NET (ParaData): kh / mzh. Cần ít nhất 1 khóa.
 * Tiền ghf/zlf hiển thị bằng formatVND (vi-VN) — 15.00 -> "15 ₫", không
 * làm tròn lén, không parse lại chuỗi vi-VN (bài học 37.5 -> 375).
 */
interface RegRecordRow {
  mzh?: string | null;
  kh?: string | null;
  xm?: string | null;
  blh?: string | null;
  ghf?: number | null;
  zlf?: number | null;
  ghrq?: string | null;
  brxz?: string | null;
}

export function RegRecordSearch() {
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<RegRecordRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({ kh: '', mzh: '' });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setRows(null);
    try {
      const qs = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '')));
      const res = await fetch(`/api/sett/reg-record?${qs.toString()}`);
      const json = (await res.json()) as { ok: boolean; error?: string; data?: RegRecordRow[] };
      if (!json.ok || !json.data) {
        setError(json.error ?? 'Không tải được dữ liệu');
        return;
      }
      setRows(json.data);
    } catch {
      setError('Không kết nối được máy chủ BFF, vui lòng thử lại');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <p className="text-sm text-slate-600">Cần số thẻ (kh) hoặc số khám bệnh (mzh) — đúng yêu cầu gốc của OutpatRegRecord.</p>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Số thẻ (kh)
            <input
              value={filters.kh}
              onChange={(e) => setFilters({ ...filters, kh: e.target.value })}
              placeholder="Số thẻ (kh)"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Số khám bệnh (mzh)
            <input
              value={filters.mzh}
              onChange={(e) => setFilters({ ...filters, mzh: e.target.value })}
              placeholder="Số khám bệnh (mzh)"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
        </div>
        <div>
          <AppButton type="submit" disabled={loading}>{loading ? 'Đang tra cứu...' : 'Tra cứu hồ sơ đăng ký'}</AppButton>
        </div>
      </form>
      {error ? (
        <div data-testid="reg-record-result" className="mt-4">
          <BlockedPanel kind="BLOCKED-NO-API" title="Chưa tải được dữ liệu" endpoint="Sett.API 7002 — POST api/PatientAnon/OutpatRegRecord" unlock="Kiểm tra Sett.API 7002 đang chạy; cần số thẻ (kh) hoặc số khám bệnh (mzh).">
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}
      {rows ? (
        <div data-testid="reg-record-result" className="mt-4">
          <div className="overflow-x-auto">
            <AppTable
              caption="Hồ sơ đăng ký + phí đã thu"
              columns={[
                { key: 'mzh', header: 'Số khám bệnh (mzh)', render: (r) => r.mzh ?? '—' },
                { key: 'xm', header: 'Họ tên (xm)', render: (r) => r.xm ?? '—' },
                { key: 'blh', header: 'Số bệnh án (blh)', render: (r) => r.blh ?? '—' },
                { key: 'ghrq', header: 'Giờ đăng ký (ghrq)', render: (r) => formatDateTimeVi(r.ghrq) },
                { key: 'ghf', header: 'Phí khám (ghf)', render: (r) => formatVND(r.ghf) },
                { key: 'zlf', header: 'Phí điều trị (zlf)', render: (r) => formatVND(r.zlf) },
              ]}
              rows={rows}
              emptyTitle="Không tìm thấy hồ sơ đăng ký"
              emptyDescription="Không có bản ghi khớp số thẻ / số khám bệnh — kết quả đúng, không phải lỗi."
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
