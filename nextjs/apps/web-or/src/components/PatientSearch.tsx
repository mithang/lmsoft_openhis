'use client';

import { useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import { AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { firstNonEmptyText } from '@/lib/or-lookup';

/**
 * Tìm bệnh nhân đăng ký mổ — form lọc thật (zyh / ksrq / jsrq / djzt, đúng tên
 * field của OR.API QueryRequest cho ORPatList). Submit gọi BFF
 * /api/or/patients; backend đang BLOCKED-NO-API (ORPatList cần token mà
 * GetToken từ chối cấp — GETTOKEN_DISABLED) nên kết quả là trạng thái chặn
 * thật, bảng giữ trống có lý do.
 */
export function PatientSearch() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; error?: string; detail?: string; endpoint?: string; unlock?: string } | null>(null);
  const [filters, setFilters] = useState({ zyh: '', ksrq: '', jsrq: '', djzt: '' });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const qs = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '')));
      const res = await fetch(`/api/or/patients?${qs.toString()}`);
      const json = (await res.json()) as { ok: boolean; error?: string; detail?: string; endpoint?: string; unlock?: string };
      setResult(json);
    } catch {
      setResult({ ok: false, error: 'Không kết nối được máy chủ, vui lòng thử lại' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Số nhập viện
            <input
              value={filters.zyh}
              onChange={(e) => setFilters({ ...filters, zyh: e.target.value })}
              placeholder="Số nhập viện của bệnh nhân"
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Trạng thái đăng ký
            <select
              value={filters.djzt}
              onChange={(e) => setFilters({ ...filters, djzt: e.target.value })}
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="1">Chờ đăng ký</option>
              <option value="2">Đã đăng ký</option>
              <option value="3">Hủy đăng ký</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Từ ngày
            <input
              type="date"
              value={filters.ksrq}
              onChange={(e) => setFilters({ ...filters, ksrq: e.target.value })}
              className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Đến ngày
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
            Tìm bệnh nhân mổ
          </AppButton>
        </div>
      </form>

      <div className="mt-4" data-testid="patient-search-result">
        {result && !result.ok ? (
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được danh sách bệnh nhân mổ"
            endpoint="Danh sách bệnh nhân đăng ký mổ (hệ thống gốc)"
            unlock={result.unlock}
          >
            <p className="mt-2 text-sm text-slate-600">{firstNonEmptyText(result.detail, result.error, 'Không rõ lỗi.')}</p>
          </BlockedPanel>
        ) : null}
        {!result ? (
          <AppTable
            caption="Danh sách bệnh nhân đăng ký mổ"
            columns={[
              { key: 'name', header: 'Họ tên', render: () => '—' },
              { key: 'zyh', header: 'Số nhập viện', render: () => '—' },
              { key: 'bed', header: 'Số giường', render: () => '—' },
              { key: 'djzt', header: 'Trạng thái đăng ký', render: () => '—' },
            ]}
            rows={[]}
            emptyTitle="Chưa có bệnh nhân để hiển thị"
            emptyDescription="Nhập điều kiện lọc rồi bấm “Tìm bệnh nhân mổ”. Danh sách thật chỉ tải được khi hệ thống gốc mở khóa — hiện chưa có dòng dữ liệu nào, không phải do bạn lọc sai."
          />
        ) : null}
      </div>
    </div>
  );
}
