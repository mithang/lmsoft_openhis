'use client';

import { useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';

/**
 * Tìm bệnh nhân / bệnh án — form lọc thật (zyh / xm / blh / bq / ksrq / jsrq,
 * đúng tên field của PatInfo/GetzbqPatientList, GetycqPatientList,
 * GetmyPatientList — từ khóa my_keyword/ycq_keyword). Submit gọi BFF
 * /api/emr/patients; backend đang BLOCKED-NO-API (dữ liệu nằm ở DB
 * Newtouch_EMR, chỉ EMR Web 5235 đọc trực tiếp được) nên kết quả là trạng
 * thái chặn thật, bảng giữ trống có lý do.
 */
export function PatientSearch() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; error?: string; detail?: string; endpoint?: string; unlock?: string } | null>(null);
  const [filters, setFilters] = useState({ zyh: '', xm: '', blh: '', bq: '', ksrq: '', jsrq: '' });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const qs = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '')));
      const res = await fetch(`/api/emr/patients?${qs.toString()}`);
      const json = (await res.json()) as { ok: boolean; error?: string; detail?: string; endpoint?: string; unlock?: string };
      setResult(json);
    } catch {
      setResult({ ok: false, error: 'Không kết nối được máy chủ BFF, vui lòng thử lại' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Số nhập viện (zyh)
            <input
              value={filters.zyh}
              onChange={(e) => setFilters({ ...filters, zyh: e.target.value })}
              placeholder="Số nhập viện của bệnh nhân"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Họ tên (xm)
            <input
              value={filters.xm}
              onChange={(e) => setFilters({ ...filters, xm: e.target.value })}
              placeholder="Họ tên bệnh nhân"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Số bệnh án (blh)
            <input
              value={filters.blh}
              onChange={(e) => setFilters({ ...filters, blh: e.target.value })}
              placeholder="Số bệnh án"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Khoa (bq)
            <input
              value={filters.bq}
              onChange={(e) => setFilters({ ...filters, bq: e.target.value })}
              placeholder="Mã khoa điều trị"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Từ ngày (ksrq)
            <input
              type="date"
              value={filters.ksrq}
              onChange={(e) => setFilters({ ...filters, ksrq: e.target.value })}
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Đến ngày (jsrq)
            <input
              type="date"
              value={filters.jsrq}
              onChange={(e) => setFilters({ ...filters, jsrq: e.target.value })}
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
        </div>
        <div>
          <AppButton type="submit" loading={loading}>
            Tìm bệnh nhân
          </AppButton>
        </div>
      </form>

      <div className="mt-4" data-testid="patient-search-result">
        {result && !result.ok ? (
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được danh sách bệnh nhân"
            endpoint={result.endpoint ?? 'DB EMR nội bộ — PatInfoDmnService (chỉ EMR Web 5235 đọc được)'}
            unlock={result.unlock}
          >
            <p className="mt-2 text-sm text-slate-600">{result.detail ?? result.error}</p>
          </BlockedPanel>
        ) : null}
        {!result ? (
          <AppTable
            caption="Danh sách bệnh nhân / bệnh án"
            columns={[
              { key: 'name', header: 'Họ tên', render: () => '—' },
              { key: 'zyh', header: 'Số nhập viện', render: () => '—' },
              { key: 'blh', header: 'Số bệnh án', render: () => '—' },
              { key: 'bq', header: 'Khoa', render: () => '—' },
              { key: 'status', header: 'Trạng thái bệnh án', render: () => '—' },
            ]}
            rows={[]}
            emptyTitle="Chưa có bệnh nhân để hiển thị"
            emptyDescription="Nhập điều kiện lọc rồi bấm “Tìm bệnh nhân”. Danh sách thật chỉ tải được khi EMR Web mở khóa (BLOCKED-NO-API) — hiện chưa có dòng dữ liệu nào, không phải do bạn lọc sai."
          />
        ) : null}
      </div>
    </div>
  );
}
