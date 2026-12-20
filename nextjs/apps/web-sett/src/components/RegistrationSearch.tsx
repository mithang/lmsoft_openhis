'use client';

import { useRef, useState } from 'react';
import { AppButton, AppTable } from '@his-next/ui-web';
import { BlockedPanel } from './BlockedPanel';
import { formatCountValue } from '@/lib/booking-esb';
import { formatDateTimeVi, formatTextValue } from '@/lib/money';
import { bffCount, bffErrorText, bffObject, bffObjectRows } from '@/lib/bff-envelope';

/**
 * Tra cứu đăng ký chờ khám — dữ liệu THẬT qua BFF /api/sett/registration
 * (Sett.API 7002 OutPatientRegistrationQuery, không cần JWT).
 * Đúng tên field gốc .NET: keyword (tên/mzh/blh/py), pagination rows/page.
 * Giá trị jiuzhenbzValue/brxzmc... là dữ liệu demo thật trong DB (có cả
 * tiếng Trung chưa dịch) — hiển thị đúng như DB trả về, không tự dịch bừa.
 */
interface RegRow {
  mzh?: string | null;
  blh?: string | null;
  brxm?: string | null;
  ksmc?: string | null;
  ysxm?: string | null;
  ghsj?: string | null;
  mjzbzValue?: string | null;
  brxzmc?: string | null;
  zjh?: string | null;
  queno?: number | null;
}

export function RegistrationSearch() {
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<RegRow[] | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const seqRef = useRef(0); // dot-1692: Enter khi nút disabled vẫn submit, tra cũ chậm ghi đè tra mới

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    setRows(null);
    try {
      // dot-1819: tu khoa toan/quanh khoang trang trim nhu BFF registration.
      const qs = new URLSearchParams({ q: keyword.trim(), rows: '10', page: '1' });
      const res = await fetch(`/api/sett/registration?${qs.toString()}`);
      // dot-1770: envelope unknown + guard/bffObjectRows/bffCount.
      const json = (await res.json().catch(() => null)) as {
        ok?: unknown;
        error?: unknown;
        data?: unknown; // dot-1801: data/pagination qua bffObject duoi
      } | null;
      if (seq !== seqRef.current) return;
      const data = bffObject(json?.data);
      if (!json?.ok || !data || !Array.isArray(data.list)) {
        setError(bffErrorText(json?.error, 'Không tải được dữ liệu'));
        return;
      }
      // dot-1611: entry hỏng bỏ (không crash render), records âm/lẻ/
      // Infinity không thành tổng giả — fallback số dòng thật.
      const list = bffObjectRows<RegRow>(data.list);
      setRows(list);
      setTotal(bffCount(bffObject(data.pagination)?.records, list.length));
    } catch {
      if (seq === seqRef.current) setError('Không kết nối được máy chủ, vui lòng thử lại');
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }

  return (
    <div className="mt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4" role="search">
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          Từ khóa — tên / số khám bệnh / số bệnh án / mã vần
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Để trống để xem tất cả ca chờ khám..."
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600"
          />
        </label>
        <div>
          <AppButton type="submit" disabled={loading}>{loading ? 'Đang tra cứu...' : 'Tra cứu đăng ký chờ khám'}</AppButton>
        </div>
      </form>
      {error ? (
        <div data-testid="registration-search-result" className="mt-4">
          <BlockedPanel
            kind="BLOCKED-NO-API"
            title="Chưa tải được dữ liệu"
            endpoint="Sett.API — API gốc"
            unlock="Kiểm tra Sett.API đang chạy; nếu cơ sở dữ liệu Sett trống thì danh sách chờ khám rỗng là kết quả đúng."
          >
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </BlockedPanel>
        </div>
      ) : null}
      {rows ? (
        <div data-testid="registration-search-result" className="mt-4">
          <div className="overflow-x-auto">
            <AppTable
              caption="Danh sách đăng ký chờ khám"
              columns={[
                { key: 'mzh', header: 'Số khám bệnh', render: (r) => formatTextValue(r.mzh) },
                { key: 'brxm', header: 'Họ tên', render: (r) => formatTextValue(r.brxm) },
                { key: 'blh', header: 'Số bệnh án', render: (r) => formatTextValue(r.blh) },
                { key: 'ksmc', header: 'Khoa', render: (r) => formatTextValue(r.ksmc) },
                { key: 'ysxm', header: 'Bác sĩ', render: (r) => formatTextValue(r.ysxm) },
                { key: 'ghsj', header: 'Giờ đăng ký', render: (r) => formatDateTimeVi(r.ghsj) },
                { key: 'mjzbzValue', header: 'Loại khám', render: (r) => formatTextValue(r.mjzbzValue) },
                { key: 'brxzmc', header: 'Đối tượng', render: (r) => formatTextValue(r.brxzmc) },
                { key: 'queno', header: 'Số thứ tự', render: (r) => formatCountValue(r.queno) },
              ]}
              rows={rows}
              emptyTitle="Không có ca chờ khám khớp từ khóa"
              emptyDescription="Danh sách rỗng là kết quả đúng khi không có ca chờ khám — không phải lỗi."
            />
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Tổng {total ?? rows.length} ca chờ khám (dữ liệu thật từ Sett.API).
          </p>
        </div>
      ) : null}
    </div>
  );
}
