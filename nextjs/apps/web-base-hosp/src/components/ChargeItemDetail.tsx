'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { ChargeItemRow } from './ChargeItemSearch';
import { mzzybzLabelClient } from './ChargeItemSearch';
import { formatCellValue } from '@his-next/i18n';

function cell(v: unknown, key?: string): string {
  // dot-1962: gia tri dem/trang dem hien nguyen van/o trong.
  const s = formatCellValue(v, key).trim();
  return s || '—';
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

/**
 * Chi tiết 1 hạng mục thu phí (dot-81 #81).
 * Tra đúng hạng mục bằng BFF /api/danh-muc/thu-phi/[sfxmCode] ← WebAPI.Manage 8016
 * `GetChargeItemPage` với queryParams.keyword = sfxmCode. Chỉ đọc; đủ 4 trạng thái
 * loading / không tìm thấy / lỗi / có dữ liệu.
 * Tên hạng mục hiển thị đúng giá trị gốc (demo còn tiếng Trung chưa dịch).
 * Cùng mã có thể có nhiều dòng (join nhiều dllx) — BFF trả dòng đầu + số dòng trùng,
 * UI ghi rõ. Thêm/sửa/xóa hạng mục là ghi — chờ quyết #1 — chỉ ghi chú, không nút giả.
 */
export function ChargeItemDetail({ sfxmCode }: { sfxmCode: string }) {
  const [row, setRow] = useState<ChargeItemRow | null>(null);
  const [duplicateCount, setDuplicateCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const seqRef = useRef(0);

  useEffect(() => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    fetch(`/api/danh-muc/thu-phi/${encodeURIComponent(sfxmCode)}`)
      .then(async (res) => {
        const json = (await res.json()) as {
          ok: boolean;
          error?: string;
          data?: ChargeItemRow;
          duplicateCount?: number;
        };
        if (seq !== seqRef.current) return;
        if (!res.ok || !json.ok || !json.data) {
          setError(typeof json.error === 'string' && json.error.trim() ? json.error.trim() : `Không tải được thông tin hạng mục thu phí (HTTP ${res.status})`);
          setRow(null);
        } else {
          setRow(json.data);
          setDuplicateCount(json.duplicateCount ?? 1);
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
  }, [sfxmCode]);

  return (
    <div className="space-y-4" data-testid="charge-item-detail-board">
      {loading && <p data-testid="charge-item-detail-loading">Đang tải dữ liệu…</p>}
      {!loading && error && (
        <p data-testid="charge-item-detail-error" role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {!loading && !error && searched && !row && (
        <p data-testid="charge-item-detail-empty">
          Không tìm thấy hạng mục thu phí nào với mã {sfxmCode}.
        </p>
      )}
      {!loading && !error && row && (
        <>
          <section
            aria-label="Thông tin hạng mục thu phí"
            className="rounded-lg border border-slate-200 bg-white p-4"
          >
            <h2 className="text-lg font-semibold text-slate-900" data-testid="charge-item-detail-name">
              {cell(row.sfxmmc)}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Nguồn: danh mục phí từ hệ thống gốc
              (queryParams.keyword = mã hạng mục). Tên hiển thị đúng dữ liệu gốc (chưa dịch).
              {duplicateCount > 1
                ? ` Mã này có ${duplicateCount} dòng dữ liệu (khác loại thu phí dllx) — trang hiện dòng đầu tiên.`
                : ''}
            </p>
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {field('Tên hạng mục', row.sfxmmc, 'charge-item-detail-sfxmmc')}
              {field('Mã hạng mục', row.sfxmCode, 'charge-item-detail-sfxmcode')}
              {field('Mã nội bộ', row.sfxmId, 'charge-item-detail-sfxmid')}
              {field('Mã nhóm thu phí', row.sfdlCode, 'charge-item-detail-sfdlcode')}
              {field('Loại thu phí', row.dllx, 'charge-item-detail-dllx')}
              {field('Mã đầu chữ', row.py, 'charge-item-detail-py')}
              {field('Đơn vị', row.dw, 'charge-item-detail-dw')}
              {field('Đơn giá', row.dj, 'charge-item-detail-dj', 'dj')}
              {field('Tính chất tự trả (mã)', row.zfxz, 'charge-item-detail-zfxz')}
              {field('Tỷ lệ tự trả', row.zfbl, 'charge-item-detail-zfbl')}
              {field('Ngoại / nội trú', mzzybzLabelClient(row.mzzybz), 'charge-item-detail-mzzybz')}
              {field('Trạng thái thu phí', row.sfbz, 'charge-item-detail-sfbz')}
              {field('Quy cách', row.gg, 'charge-item-detail-gg')}
              {field('Nhà sản xuất (tên gốc)', row.sccj, 'charge-item-detail-sccj')}
              {field('Mã BHYT', row.ybdm, 'charge-item-detail-ybdm')}
            </dl>
          </section>

          <section
            aria-label="Thao tác chưa mở"
            className="rounded-lg border border-amber-200 bg-amber-50 p-4"
          >
            <h2 className="text-sm font-semibold text-amber-900">Chưa mở (ghi — chờ quyết)</h2>
            <p className="mt-1 text-sm text-amber-800">
              Thêm/sửa/xóa hạng mục thu phí là thao tác ghi, chờ quyết mở khóa ghi nên chưa mở ở trang chỉ-đọc này.
            </p>
          </section>
        </>
      )}
      <p>
        <Link prefetch={false} href="/du-lieu-co-ban/danh-muc-thu-phi" className="text-sm font-medium text-teal-700 hover:underline">
          ← Quay lại danh sách hạng mục thu phí
        </Link>
      </p>
    </div>
  );
}
