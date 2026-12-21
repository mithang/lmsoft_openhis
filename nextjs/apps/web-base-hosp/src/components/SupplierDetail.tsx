'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { SupplierRow } from './SupplierSearch';

function cell(v: unknown): string {
  // dot-2050: object/bool/số không hữu hạn không hiện thô
  // ('[object Object]'/'true'/'Infinity'); chuỗi đệm trim, trắng -> —.
  if (typeof v === 'string') return v.trim() === '' ? '—' : v.trim();
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '—';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  return '—';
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

/**
 * Chi tiết 1 nhà cung cấp thuốc (dot-77 #70).
 * Tra đúng NCC bằng BFF /api/hosp/suppliers?keyword=<gysCode> rồi khớp chính xác
 * theo mã (HOSP.API không có endpoint chi tiết riêng; Query theo keyword trả list).
 * Chỉ đọc; đủ 4 trạng thái loading / không tìm thấy / lỗi / có dữ liệu.
 * KHÔNG có endpoint trả thuốc theo NCC nên mục thuốc chỉ ghi rõ "chưa có dữ liệu
 * thuốc theo NCC" (không suy ra từ bảng thuốc nếu không có khóa nối).
 * Thêm/sửa NCC và đặt hàng là ghi — chờ quyết #1 — chỉ ghi chú, không nút giả.
 */
export function SupplierDetail({ gysCode }: { gysCode: string }) {
  const [row, setRow] = useState<SupplierRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const seqRef = useRef(0);

  useEffect(() => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    fetch(`/api/hosp/suppliers?keyword=${encodeURIComponent(gysCode)}&pageSize=100`)
      .then(async (res) => {
        const json = (await res.json()) as {
          ok: boolean;
          error?: string;
          data?: SupplierRow[];
        };
        if (seq !== seqRef.current) return;
        if (!res.ok || !json.ok || !Array.isArray(json.data)) {
          setError(typeof json.error === 'string' && json.error.trim() ? json.error.trim() : `Không tải được thông tin nhà cung cấp (HTTP ${res.status})`);
          setRow(null);
        } else {
          // dot-1924: BFF keyword zod trim; ma dem trang hai phia cung mot NCC.
          setRow(json.data.find((r) => (r.gysCode ?? '').trim() === gysCode.trim() && gysCode.trim() !== '') ?? null);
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
  }, [gysCode]);

  return (
    <div className="space-y-4" data-testid="supplier-detail-board">
      {loading && <p data-testid="supplier-detail-loading">Đang tải dữ liệu…</p>}
      {!loading && error && (
        <p data-testid="supplier-detail-error" role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {!loading && !error && searched && !row && (
        <p data-testid="supplier-detail-empty">
          Không tìm thấy nhà cung cấp nào với mã {gysCode}.
        </p>
      )}
      {!loading && !error && row && (
        <>
          <section
            aria-label="Thông tin nhà cung cấp"
            className="rounded-lg border border-slate-200 bg-white p-4"
          >
            <h2 className="text-lg font-semibold text-slate-900" data-testid="supplier-detail-name">
              {cell(row.gysmc)}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Nguồn: API gốc 5333 POST api/MedicineSupplier/Query — tra theo mã nhà cung cấp.
              Tên hiển thị đúng dữ liệu gốc (chưa dịch).
            </p>
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {field('Tên nhà cung cấp', row.gysmc, 'supplier-detail-gysmc')}
              {field('Mã nhà cung cấp', row.gysCode, 'supplier-detail-gyscode')}
              {field('Mã đầu chữ', row.py, 'supplier-detail-py')}
              {field('Mã nội bộ', row.gysId, 'supplier-detail-gysid')}
              {field('Trạng thái', 'Đang hoạt động (chỉ trả nhà cung cấp còn hiệu lực)')}
            </dl>
          </section>

          <section
            aria-label="Thuốc do nhà cung cấp này cung cấp"
            className="rounded-lg border border-slate-200 bg-white p-4"
          >
            <h2 className="text-lg font-semibold text-slate-900">Thuốc do nhà cung cấp này cung cấp</h2>
            <p className="mt-2 text-sm text-slate-600" data-testid="supplier-detail-no-drugs">
              Chưa có dữ liệu thuốc theo nhà cung cấp — API gốc không có điểm cuối trả danh sách thuốc của một
              nhà cung cấp (MedicineSupplier/Query chỉ trả tên, mã, mã vần của NCC). Không suy ra từ bảng thuốc
              khi không có khóa nối NCC–thuốc.
            </p>
          </section>

          <section
            aria-label="Thao tác chưa mở"
            className="rounded-lg border border-amber-200 bg-amber-50 p-4"
          >
            <h2 className="text-sm font-semibold text-amber-900">Chưa mở (ghi — chờ quyết)</h2>
            <p className="mt-1 text-sm text-amber-800">
              Thêm/sửa nhà cung cấp và đặt hàng là thao tác ghi, chờ quyết mở khóa ghi nên chưa mở ở trang chỉ-đọc này.
            </p>
          </section>
        </>
      )}
      <p>
        <Link prefetch={false} href="/du-lieu-co-ban/nha-cung-cap-thuoc" className="text-sm font-medium text-teal-700 hover:underline">
          ← Quay lại danh sách nhà cung cấp
        </Link>
      </p>
    </div>
  );
}
