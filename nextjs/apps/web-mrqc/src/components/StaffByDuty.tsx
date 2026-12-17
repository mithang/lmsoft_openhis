'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';

type Row = Record<string, unknown>;

function fmt(v: unknown): string {
  return v === null || v === undefined || v === '' ? '—' : String(v);
}

/**
 * Nhân viên theo chức vụ (SystemManage/Common/GetStaffListByDutyCode gốc,
 * dot-143) — selector hỗ trợ chọn người nhận/phụ trách QC.
 */
export function StaffByDuty() {
  const [dutyCode, setDutyCode] = useState('');
  const [keyword, setKeyword] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ dutyCode, keyword });
      const res = await fetch(`/api/qc/nhan-vien?${qs.toString()}`);
      const json = (await res.json()) as { ok: boolean; data?: Row[]; error?: string };
      if (!json.ok) throw new Error(json.error ?? 'Không tải được danh sách nhân viên');
      setRows(json.data ?? []);
    } catch (err) {
      setError(friendlyErrorMessage(err, 'Không kết nối được máy chủ BFF'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  const inputCls =
    'min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600';

  return (
    <section className="mt-6" aria-label="Nhân viên theo chức vụ">
      <h2 className="text-lg font-semibold text-slate-900">Nhân viên theo chức vụ</h2>
      <form onSubmit={load} className="mt-2 flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Mã chức vụ (dutyCode, để trống = tất cả)
            <input value={dutyCode} onChange={(e) => setDutyCode(e.target.value)} className={inputCls} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
            Từ khóa tên/mã nhân viên
            <input value={keyword} onChange={(e) => setKeyword(e.target.value)} className={inputCls} />
          </label>
        </div>
        <div>
          <AppButton type="submit" loading={loading}>
            Tìm nhân viên
          </AppButton>
        </div>
      </form>
      {error ? (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          {error}
        </p>
      ) : null}
      <div className="mt-4">
        <AppTable
          caption="Nhân viên theo chức vụ"
          columns={[
            { key: 'name', header: 'Họ tên', render: (r: Row) => fmt(r.StaffName) },
            { key: 'gh', header: 'Mã nhân viên', render: (r: Row) => fmt(r.StaffGh) },
            { key: 'dept', header: 'Khoa', render: (r: Row) => fmt(r.ksmc ?? r.ks) },
          ]}
          rows={rows}
          loading={loading}
          getRowKey={(r: Row, i: number) => `${String(r.StaffGh ?? i)}`}
          emptyTitle="Chưa có nhân viên để hiển thị"
          emptyDescription="Nhập mã chức vụ hoặc từ khóa rồi bấm Tìm nhân viên."
        />
      </div>
    </section>
  );
}
