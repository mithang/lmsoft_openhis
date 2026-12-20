'use client';

import { bffErrorText, bffNoteText, bffObjectRows } from '@/lib/bff-envelope';
import { useRef, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { formatCountValue } from '@/lib/booking-esb';
import { formatDateTimeVi, formatTextValue } from '@/lib/money';

/**
 * Tra cứu bệnh nhân nội trú — dữ liệu THẬT qua BFF /api/sett/in-hos-patients
 * (Sett.API 7002 InHosPatientQuery, không cần JWT).
 * Đúng tên field gốc .NET (ParaData): kh / zjh / xm / zyh.
 */
interface InHosRow {
  zyh?: string | null;
  xm?: string | null;
  kh?: string | null;
  bqmc?: string | null;
  cw?: string | null;
  ryrq?: string | null;
  zyts?: number | null;
}

export function InHosPatientSearch() {
  const [loading, setLoading] = useState(false);
  const seqRef = useRef(0); // dot-1692: Enter khi nút disabled vẫn submit, tra cũ chậm ghi đè tra mới
  const [rows, setRows] = useState<InHosRow[] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({ kh: '', zjh: '', xm: '', zyh: '' });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    setNote(null);
    setRows(null);
    try {
      // dot-1819: filter toan khoang trang khong thanh khoa tra cuu gia,
      // khoa that trim nhu BFF in-hos-patients (BFF trim tung field).
      const qs = new URLSearchParams(
        Object.fromEntries(
          Object.entries(filters)
            .filter(([, v]) => v.trim() !== '')
            .map(([k, v]) => [k, v.trim()] as const),
        ),
      );
      const res = await fetch(`/api/sett/in-hos-patients?${qs.toString()}`);
      // dot-1770: envelope unknown + guard/bffObjectRows, không cast thẳng.
      const json = (await res.json().catch(() => null)) as { ok?: unknown; error?: unknown; note?: unknown; data?: unknown } | null;
      if (seq !== seqRef.current) return;
      if (!json?.ok || !Array.isArray(json.data)) {
        setError(bffErrorText(json?.error, 'Không tải được dữ liệu'));
        return;
      }
      setRows(bffObjectRows<InHosRow>(json.data));
      setNote(bffNoteText(json?.note));
    } catch {
      if (seq === seqRef.current) setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <div className="grid gap-4 md:grid-cols-2">
          {(
            [
              ['kh', 'Số thẻ'],
              ['zjh', 'Số giấy tờ'],
              ['xm', 'Họ tên'],
              ['zyh', 'Số nội trú'],
            ] as const
          ).map(([name, label]) => (
            <label key={name} className="flex flex-col gap-1 text-sm font-medium text-slate-800">
              {label}
              <input
                value={filters[name]}
                onChange={(e) => setFilters({ ...filters, [name]: e.target.value })}
                placeholder={label}
                className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
              />
            </label>
          ))}
        </div>
        <div>
          <AppButton type="submit" disabled={loading}>{loading ? 'Đang tra cứu...' : 'Tra cứu bệnh nhân nội trú'}</AppButton>
        </div>
      </form>
      {error ? (
        <div data-testid="inhos-search-result" className="mt-4">
          <BlockedPanel kind="BLOCKED-NO-API" title="Chưa tải được dữ liệu" endpoint="Sett.API — API gốc" unlock="Kiểm tra Sett.API đang chạy.">
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}
      {rows ? (
        <div data-testid="inhos-search-result" className="mt-4">
          <div className="overflow-x-auto">
            <AppTable
              caption="Danh sách bệnh nhân nội trú"
              columns={[
                { key: 'zyh', header: 'Số nội trú', render: (r) => formatTextValue(r.zyh) },
                { key: 'xm', header: 'Họ tên', render: (r) => formatTextValue(r.xm) },
                { key: 'kh', header: 'Số thẻ', render: (r) => formatTextValue(r.kh) },
                { key: 'bqmc', header: 'Khu', render: (r) => formatTextValue(r.bqmc) },
                { key: 'cw', header: 'Giường', render: (r) => formatTextValue(r.cw) },
                { key: 'ryrq', header: 'Ngày vào viện', render: (r) => formatDateTimeVi(r.ryrq) },
                // dot-1575: zyts là count như PatientLookup dot-1561 — chuỗi chữ/object/bool/Infinity -> '—', 0 thật giữ 0.
                { key: 'zyts', header: 'Số ngày nằm viện', render: (r) => formatCountValue(r.zyts) },
              ]}
              rows={rows}
              emptyTitle="Không có bệnh nhân nội trú khớp điều kiện"
              emptyDescription={note ?? 'Danh sách rỗng là kết quả đúng khi không có bản ghi khớp — không phải lỗi.'}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
