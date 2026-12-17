'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { MedicineRow } from './MedicineSearch';

function cell(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—';
  return String(v);
}

function field(label: string, value: unknown, testId?: string) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm text-slate-900" data-testid={testId}>
        {cell(value)}
      </dd>
    </div>
  );
}

function section(title: string, note: string | null, children: React.ReactNode) {
  return (
    <section aria-label={title} className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {note && <p className="mt-1 text-sm text-slate-600">{note}</p>}
      <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</dl>
    </section>
  );
}

/**
 * Chi tiết 1 thuốc (dot-115 #127 (mẫu HOSP dot-81)).
 * Tra đúng thuốc bằng BFF /api/danh-muc/thuoc/[ypCode] ← WebAPI.Manage 8016
 * `GetMedicinePage` với queryParams.ypdm. Chỉ đọc; đủ 4 trạng thái
 * loading / không tìm thấy / lỗi / có dữ liệu.
 * Tên thuốc / nhà sản xuất hiển thị đúng giá trị gốc (demo còn tiếng Trung chưa
 * dịch) — không tự dịch. Dạng bào chế chỉ có mã jx — hiện mã, không dịch mã
 * thành tên. Thêm/sửa/xóa thuốc là ghi — chờ quyết #1 — chỉ ghi chú, không nút giả.
 */
export function MedicineDetail({ ypCode }: { ypCode: string }) {
  const [row, setRow] = useState<(MedicineRow & Record<string, unknown>) | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const seqRef = useRef(0);

  useEffect(() => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    fetch(`/api/danh-muc/thuoc/${encodeURIComponent(ypCode)}`)
      .then(async (res) => {
        const json = (await res.json()) as {
          ok: boolean;
          error?: string;
          data?: MedicineRow & Record<string, unknown>;
        };
        if (seq !== seqRef.current) return;
        if (!res.ok || !json.ok || !json.data) {
          setError(json.error ?? `Không tải được thông tin thuốc (HTTP ${res.status})`);
          setRow(null);
        } else {
          setRow(json.data);
        }
        setSearched(true);
      })
      .catch(() => {
        if (seq !== seqRef.current) return;
        setError('Không kết nối được máy chủ BFF, vui lòng thử lại');
        setRow(null);
        setSearched(true);
      })
      .finally(() => {
        if (seq === seqRef.current) setLoading(false);
      });
  }, [ypCode]);

  return (
    <div className="space-y-4" data-testid="medicine-detail-board">
      {loading && <p data-testid="medicine-detail-loading">Đang tải dữ liệu…</p>}
      {!loading && error && (
        <p data-testid="medicine-detail-error" role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {!loading && !error && searched && !row && (
        <p data-testid="medicine-detail-empty">Không tìm thấy thuốc nào với mã {ypCode}.</p>
      )}
      {!loading && !error && row && (
        <>
          <h2 className="text-lg font-semibold text-slate-900" data-testid="medicine-detail-name">
            {cell(row.ypmc)}
          </h2>
          {section(
            'Nhận dạng',
            'Nguồn: WebAPI.Manage 8016 POST api/BaseData/GetMedicinePage (queryParams.ypdm) — tra theo mã thuốc (ypCode). Tên hiển thị đúng dữ liệu gốc (chưa dịch).',
            <>
              {field('Tên thuốc (ypmc)', row.ypmc, 'medicine-detail-ypmc')}
              {field('Mã thuốc (ypCode)', row.ypCode, 'medicine-detail-ypcode')}
              {field('Mã vần (py)', row.py, 'medicine-detail-py')}
              {field('Mã nội bộ (ypId)', row.ypId, 'medicine-detail-ypid')}
              {field('Mã đại loại thuốc (dlCode)', row.dlCode, 'medicine-detail-dlcode')}
            </>,
          )}
          {section(
            'Dạng bào chế và liều lượng',
            'Dạng bào chế chỉ có mã jx — hiện mã, không dịch mã thành tên (API không trả tên dạng).',
            <>
              {field('Dạng bào chế — mã jx', row.jx, 'medicine-detail-jx')}
              {field('Quy cách (ypgg)', row.ypgg, 'medicine-detail-ypgg')}
              {field('Hàm lượng (jl)', row.jl, 'medicine-detail-jl')}
              {field('Đơn vị hàm lượng (jldw)', row.jldw, 'medicine-detail-jldw')}
              {field('Số lượng đóng gói (bzs)', row.bzs, 'medicine-detail-bzs')}
              {field('Đơn vị đóng gói (bzdw)', row.bzdw, 'medicine-detail-bzdw')}
              {field('Đơn vị nhỏ (zxdw)', row.zxdw, 'medicine-detail-zxdw')}
              {field('Đơn vị định giá (djdw)', row.djdw, 'medicine-detail-djdw')}
            </>,
          )}
          {section(
            'Cung ứng và giá',
            'Nhà sản xuất hiển thị đúng tên gốc (chưa dịch). Không có giá trúng thầu/BHYT — chỉ có giá bán lẻ (lsj) và giá bán buôn (pfj); không suy ra giá trúng thầu/BHYT từ lsj.',
            <>
              {field('Nhà sản xuất (ycmc, tên gốc)', row.ycmc, 'medicine-detail-ycmc')}
              {field('Giá bán lẻ (lsj)', row.lsj, 'medicine-detail-lsj')}
              {field('Giá bán buôn (pfj)', row.pfj, 'medicine-detail-pfj')}
              {field('Mã BHYT (ybdm)', row.ybdm, 'medicine-detail-ybdm')}
              {field('Tính chất tự trả (zfxz, mã)', row.zfxz, 'medicine-detail-zfxz')}
              {field('Tỷ lệ tự trả (zfbl)', row.zfbl, 'medicine-detail-zfbl')}
            </>,
          )}
          {section(
            'Trạng thái',
            null,
            <>
              {field('Trạng thái (zt)', row.zt, 'medicine-detail-zt')}
              {field('Cờ BHYT (ybbz)', row.ybbz, 'medicine-detail-ybbz')}
              {field('Mã đường dùng (yfCode)', row.yfCode, 'medicine-detail-yfcode')}
            </>,
          )}
          <section
            aria-label="Thao tác chưa mở"
            className="rounded-lg border border-amber-200 bg-amber-50 p-4"
          >
            <h2 className="text-sm font-semibold text-amber-900">Chưa mở (ghi — chờ quyết)</h2>
            <p className="mt-1 text-sm text-amber-800">
              Thêm/sửa/xóa thuốc là thao tác ghi, chờ quyết #1 nên chưa mở ở trang chỉ-đọc này.
            </p>
          </section>
        </>
      )}
      <p>
        <Link prefetch={false} href="/danh-muc-thuoc" className="text-sm font-medium text-teal-700 hover:underline">
          ← Quay lại danh sách thuốc
        </Link>
      </p>
    </div>
  );
}
