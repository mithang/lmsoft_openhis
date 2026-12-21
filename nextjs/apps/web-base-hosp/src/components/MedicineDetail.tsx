'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { MedicineRow } from './MedicineSearch';
import { formatCellValue } from '@his-next/i18n';
import { identityText, isNonFiniteText } from '@/lib/identity-text';

function cell(v: unknown, key?: string): string {
  // dot-1962: gia tri dem/trang dem hien nguyen van/o trong.
  const s = formatCellValue(v, key).trim();
  return s || '—';
}

/** dot-1557: nhãn Cờ BHYT — select form gốc SysMedicine/
 * SysMedicineAdd.cshtml:176-180 (1 Có / 0 Không); giá trị khác/rỗng
 * giữ fallback formatCellValue (mã gốc/—), không bịa nhãn. */
export function ybbzLabelClient(code: unknown): string {
  // dot-1962: co dem trang (' 1 ') truoc day rot nhan hien ma tho.
  // dot-2062: mang [1]/['0']/bool/object/Infinity truoc day thanh
  // nhan Co/Khong gia hoac 'true'/'[object Object]'/'Infinity';
  // identityText chi nhan chuoi/so huu han, rac -> '' -> '—'.
  const c = identityText(code);
  if (isNonFiniteText(c)) return '—';
  if (c === '1') return 'Có';
  if (c === '0') return 'Không';
  return cell(c);
}

function field(label: string, value: unknown, testId?: string, key?: string) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm text-slate-900" data-testid={testId}>
        {cell(value, key)}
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
 * Chi tiết 1 thuốc (dot-81 #81).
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
          setError(typeof json.error === 'string' && json.error.trim() ? json.error.trim() : `Không tải được thông tin thuốc (HTTP ${res.status})`);
          setRow(null);
        } else {
          setRow(json.data);
        }
        setSearched(true);
      })
      .catch(() => {
        if (seq !== seqRef.current) return;
        setError('Không kết nối được máy chủ, vui lòng thử lại');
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
            'Nguồn: danh mục thuốc từ hệ thống gốc — tra theo mã thuốc. Tên hiển thị đúng dữ liệu gốc (chưa dịch).',
            <>
              {field('Tên thuốc', row.ypmc, 'medicine-detail-ypmc')}
              {field('Mã thuốc', row.ypCode, 'medicine-detail-ypcode')}
              {field('Mã đầu chữ', row.py, 'medicine-detail-py')}
              {field('Mã nội bộ', row.ypId, 'medicine-detail-ypid')}
              {field('Mã đại loại thuốc', row.dlCode, 'medicine-detail-dlcode')}
            </>,
          )}
          {section(
            'Dạng bào chế và liều lượng',
            'Dạng bào chế chỉ có mã jx — hiện mã, không dịch mã thành tên (API không trả tên dạng).',
            <>
              {field('Dạng bào chế — mã jx', row.jx, 'medicine-detail-jx')}
              {field('Quy cách', row.ypgg, 'medicine-detail-ypgg')}
              {field('Hàm lượng', row.jl, 'medicine-detail-jl')}
              {field('Đơn vị hàm lượng', row.jldw, 'medicine-detail-jldw')}
              {field('Số lượng đóng gói', row.bzs, 'medicine-detail-bzs')}
              {field('Đơn vị đóng gói', row.bzdw, 'medicine-detail-bzdw')}
              {field('Đơn vị nhỏ', row.zxdw, 'medicine-detail-zxdw')}
              {field('Đơn vị định giá', row.djdw, 'medicine-detail-djdw')}
            </>,
          )}
          {section(
            'Cung ứng và giá',
            'Nhà sản xuất hiển thị đúng tên gốc (chưa dịch). Không có giá trúng thầu/BHYT — chỉ có giá bán lẻ và giá bán buôn; không suy ra giá trúng thầu/BHYT từ giá bán lẻ.',
            <>
              {field('Nhà sản xuất (tên gốc)', row.ycmc, 'medicine-detail-ycmc')}
              {field('Giá bán lẻ', row.lsj, 'medicine-detail-lsj', 'lsj')}
              {field('Giá bán buôn', row.pfj, 'medicine-detail-pfj', 'pfj')}
              {field('Mã BHYT', row.ybdm, 'medicine-detail-ybdm')}
              {field('Tính chất tự trả (mã)', row.zfxz, 'medicine-detail-zfxz')}
              {field('Tỷ lệ tự trả', row.zfbl, 'medicine-detail-zfbl')}
            </>,
          )}
          {section(
            'Trạng thái',
            null,
            <>
              {field('Trạng thái', row.zt, 'medicine-detail-zt', 'zt')}
              {field('Cờ BHYT', ybbzLabelClient(row.ybbz), 'medicine-detail-ybbz')}
              {field('Mã đường dùng', row.yfCode, 'medicine-detail-yfcode')}
            </>,
          )}
          <section
            aria-label="Thao tác chưa mở"
            className="rounded-lg border border-amber-200 bg-amber-50 p-4"
          >
            <h2 className="text-sm font-semibold text-amber-900">Chưa mở (ghi — chờ quyết)</h2>
            <p className="mt-1 text-sm text-amber-800">
              Thêm/sửa/xóa thuốc là thao tác ghi, chờ quyết mở khóa ghi nên chưa mở ở trang chỉ-đọc này.
            </p>
          </section>
        </>
      )}
      <p>
        <Link prefetch={false} href="/du-lieu-co-ban/danh-muc-thuoc" className="text-sm font-medium text-teal-700 hover:underline">
          ← Quay lại danh sách thuốc
        </Link>
      </p>
    </div>
  );
}
