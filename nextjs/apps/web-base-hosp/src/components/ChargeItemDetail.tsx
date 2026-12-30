'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { ChargeItemRow } from './ChargeItemSearch';
import { mzzybzLabelClient } from './ChargeItemSearch';
import { formatCellValue } from '@his-next/i18n';
import { formatViDecimalCell } from '@/lib/culture'; // dot-2544

function cell(v: unknown, key?: string): string {
  // dot-1962: gia tri đệm/trắng đệm hiện nguyên van/o trong.
  const s = (formatViDecimalCell(v, key) ?? formatCellValue(v, key)).trim();
  return s || '—';
}

function field(label: string, value: unknown, testId?: string, key?: string) {
  return (
    <div className="min-w-0 border-t border-slate-200 pt-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-600">{label}</dt>
      <dd className="mt-1 break-words text-sm text-slate-900" data-testid={testId}>
        {cell(value, key)}
      </dd>
    </div>
  );
}

/**
 * dot-2131 (partial-fix85): `json.data`/`duplicateCount` trần — data
 * chuỗi/số/bool/mảng/`{}` thành chi tiết rỗng giả, hạng mục khác mã
 * hiện dưới URL mã đã xin, duplicateCount '5'/2.5 hiện thô trong câu
 * trùng dòng. Spec BFF /api/danh-muc/thu-phi/[sfxmCode]: chỉ trả data
 * khi findChargeItemByCode khớp đúng sfxmCode đã xin (duplicateCount =
 * matches.length, nguyên >= 1), dòng qua ChargeItemSchema (optStr:
 * chuỗi/số hữu hạn thành chuỗi, sai kiểu null; optNum: chỉ số hữu
 * hạn) trên SysChargeItemVO. Chỉ object không-mảng có sfxmCode chuỗi
 * không trắng khớp mã đã xin (trim hai phía) mới là hạng mục thật.
 */
export function chargeItemDetailRow(
  raw: unknown,
  requestedSfxmCode: string,
): ChargeItemRow | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const src = raw as Record<string, unknown>;
  const wanted = typeof requestedSfxmCode === 'string' ? requestedSfxmCode.trim() : '';
  if (!wanted || typeof src.sfxmCode !== 'string' || src.sfxmCode.trim() !== wanted) return null;
  const str = (v: unknown): string | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : null;
  const num = (v: unknown): number | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'number' && Number.isFinite(v)
        ? v
        : null;
  return {
    ...src,
    sfxmId: num(src.sfxmId),
    sfxmCode: src.sfxmCode,
    sfxmmc: str(src.sfxmmc),
    sfdlCode: str(src.sfdlCode),
    py: str(src.py),
    dw: str(src.dw),
    dj: num(src.dj),
    zfbl: num(src.zfbl),
    zfxz: str(src.zfxz),
    mzzybz: str(src.mzzybz),
    sfbz: str(src.sfbz),
    ybdm: str(src.ybdm),
    gg: str(src.gg),
    sccj: str(src.sccj),
    dllx: str(src.dllx),
  };
}

/** dot-2131: duplicateCount BFF là matches.length (nguyên >= 1 khi có
 * dòng); rác lùi 1 (không bịa câu trùng dòng). */
export function chargeItemDuplicateCount(v: unknown): number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 1 ? v : 1;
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
        const json = (await res.json().catch(() => null)) as {
          ok?: unknown;
          error?: unknown;
          data?: unknown;
          duplicateCount?: unknown;
        } | null;
        if (seq !== seqRef.current) return;
        // dot-2131: envelope trần như MedicineDetail — BFF luôn trả
        // object {ok: boolean, ...}, ok truthy không phải ok thật.
        const payload =
          json && typeof json === 'object' && !Array.isArray(json) ? json : null;
        const detailRow =
          payload && payload.ok === true ? chargeItemDetailRow(payload.data, sfxmCode) : null;
        if (!res.ok || !detailRow) {
          setError(
            payload && typeof payload.error === 'string' && payload.error.trim()
              ? payload.error.trim()
              : `Không tải được thông tin hạng mục thu phí (HTTP ${res.status})`,
          );
          setRow(null);
        } else {
          setRow(detailRow);
          setDuplicateCount(chargeItemDuplicateCount(payload?.duplicateCount));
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

  const announcerText =
    loading || error
      ? ''
      : row
        ? `Đã tải hạng mục thu phí ${cell(row.sfxmmc)}.`
        : searched
          ? `Không tìm thấy hạng mục thu phí nào với mã ${sfxmCode}.`
          : '';
  return (
    <div
      className="w-full max-w-none space-y-4"
      data-testid="charge-item-detail-board"
      role="region"
      aria-label="Chi tiết hạng mục thu phí"
      aria-busy={loading}
    >
      {/* dot-2731 (review133 X-21): announcer sr-only thường trực
          báo đã tải xong/rỗng — role="status" Đang tải unmount cùng
          lúc nội dung hiện nên không tự báo được; lỗi giữ
          role="alert" sẵn có, không báo trùng. */}
      <p role="status" className="sr-only" data-testid="charge-item-detail-announcer">
        {announcerText}
      </p>
      {loading && <p role="status" data-testid="charge-item-detail-loading">Đang tải dữ liệu…</p>}
      {!loading && error && (
        <p data-testid="charge-item-detail-error" role="alert" className="break-words text-sm text-red-700">
          {error}
        </p>
      )}
      {!loading && !error && searched && !row && (
        <p data-testid="charge-item-detail-empty" className="break-words">
          Không tìm thấy hạng mục thu phí nào với mã {sfxmCode}.
        </p>
      )}
      {!loading && !error && row && (
        <>
          <section
            aria-label="Thông tin hạng mục thu phí"
            className="w-full max-w-none rounded-lg border border-slate-200 bg-white p-4 sm:p-6"
          >
            <h2 className="break-words text-lg font-bold text-slate-900" data-testid="charge-item-detail-name">
              {cell(row.sfxmmc)}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Nguồn: danh mục phí từ hệ thống gốc
              (queryParams.keyword = mã hạng mục). Tên hiển thị đúng dữ liệu gốc (chưa dịch).
              {duplicateCount > 1
                ? ` Mã này có ${duplicateCount} dòng dữ liệu (khác loại thu phí dllx) — trang hiện dòng đầu tiên.`
                : ''}
            </p>
            <dl className="mt-4 grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {field('Tên hạng mục', row.sfxmmc, 'charge-item-detail-sfxmmc')}
              {field('Mã hạng mục', row.sfxmCode, 'charge-item-detail-sfxmcode')}
              {field('Mã nội bộ', row.sfxmId, 'charge-item-detail-sfxmid')}
              {field('Mã nhóm thu phí', row.sfdlCode, 'charge-item-detail-sfdlcode')}
              {field('Loại thu phí', row.dllx, 'charge-item-detail-dllx')}
              {field('Mã đầu chữ', row.py, 'charge-item-detail-py')}
              {field('Đơn vị', row.dw, 'charge-item-detail-dw')}
              {field('Đơn giá', row.dj, 'charge-item-detail-dj', 'dj')}
              {field('Tính chất tự trả (mã)', row.zfxz, 'charge-item-detail-zfxz')}
              {field('Tỷ lệ tự trả', row.zfbl, 'charge-item-detail-zfbl', 'zfbl')}
              {field('Ngoại / nội trú', mzzybzLabelClient(row.mzzybz), 'charge-item-detail-mzzybz')}
              {field('Trạng thái thu phí', row.sfbz, 'charge-item-detail-sfbz')}
              {field('Quy cách', row.gg, 'charge-item-detail-gg')}
              {field('Nhà sản xuất (tên gốc)', row.sccj, 'charge-item-detail-sccj')}
              {field('Mã BHYT', row.ybdm, 'charge-item-detail-ybdm')}
            </dl>
          </section>

          <section
            aria-label="Thao tác chưa mở"
            className="w-full max-w-none rounded-lg border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white p-4 sm:p-6"
          >
            <h2 className="text-sm font-semibold text-[#212b32]">Chưa mở (ghi — chờ quyết)</h2>
            <p className="mt-1 text-sm text-[#212b32]">
              Thêm/sửa/xóa hạng mục thu phí là thao tác ghi, chờ quyết mở khóa ghi nên chưa mở ở trang chỉ-đọc này.
            </p>
          </section>
        </>
      )}
      <p>
        <Link prefetch={false} href="/du-lieu-co-ban/danh-muc-thu-phi" className="inline-flex min-h-[44px] items-center font-semibold text-[#003087] hover:underline">
          ← Quay lại danh sách hạng mục thu phí
        </Link>
      </p>
    </div>
  );
}
