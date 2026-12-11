'use client';

import { useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';

/**
 * Tìm hồ sơ chờ QC — form lọc thật (brbz / ksrq / jsrq / srz, đúng tên field
 * gốc .NET GetPatList). Submit gọi BFF /api/qc/patients; backend đang
 * BLOCKED-JWT nên kết quả là trạng thái chặn thật, bảng giữ trống có lý do.
 */
export function PatientSearch() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; error?: string; detail?: string; endpoint?: string; unlock?: string } | null>(null);
  const [filters, setFilters] = useState({ brbz: '', ksrq: '', jsrq: '', srz: '' });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const qs = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '')));
      const res = await fetch(`/api/qc/patients?${qs.toString()}`);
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
            Loại bệnh nhân (brbz)
            <input
              value={filters.brbz}
              onChange={(e) => setFilters({ ...filters, brbz: e.target.value })}
              placeholder="vd. nội trú / ngoại trú (để trống = tất cả)"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Từ khóa tìm kiếm (srz)
            <input
              value={filters.srz}
              onChange={(e) => setFilters({ ...filters, srz: e.target.value })}
              placeholder="Tên / số nhập viện / số giường..."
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
            Tìm hồ sơ
          </AppButton>
        </div>
      </form>

      <div className="mt-4" data-testid="patient-search-result">
        {result && !result.ok ? (
          <BlockedPanel
            kind="BLOCKED-JWT"
            title="Chưa tải được danh sách hồ sơ"
            endpoint={result.endpoint ?? 'Central api/MedicalBl/MedicalCenterPatInfo (qua MRQC Web 5220)'}
            unlock={result.unlock}
          >
            <p className="mt-2 text-sm text-slate-600">{result.detail ?? result.error}</p>
          </BlockedPanel>
        ) : null}
        {!result ? (
          <AppTable
            caption="Danh sách hồ sơ chờ kiểm soát chất lượng"
            columns={[
              { key: 'name', header: 'Họ tên', render: () => '—' },
              { key: 'zyh', header: 'Số nhập viện', render: () => '—' },
              { key: 'bed', header: 'Số giường', render: () => '—' },
              { key: 'dept', header: 'Khoa', render: () => '—' },
            ]}
            rows={[]}
            emptyTitle="Chưa có hồ sơ để hiển thị"
            emptyDescription="Nhập điều kiện lọc rồi bấm “Tìm hồ sơ”. Danh sách thật chỉ tải được khi central API mở khóa (BLOCKED-JWT) — hiện chưa có dòng dữ liệu nào, không phải do bạn lọc sai."
          />
        ) : null}
      </div>
    </div>
  );
}
