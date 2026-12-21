'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { MedicineRow } from './MedicineSearch';
import { formatCellValue } from '@his-next/i18n';

function cell(v: unknown, key?: string): string {
  return formatCellValue(v, key);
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
 * dot-2128 (partial-fix82): `json.data` object trần — data chuỗi/số/
 * bool/mảng/`{}` từng thành trang chi tiết rỗng giả (mọi ô '—'), data
 * thuốc khác mã từng hiện dưới URL mã đã xin. Spec: BFF
 * /api/danh-muc/thuoc/[ypCode] chỉ trả data khi findMedicineByCode
 * khớp đúng `ypCode === mã đã xin`, dòng qua MedicineSchema
 * (nullableStr: chuỗi/số hữu hạn thành chuỗi, sai kiểu thành null;
 * nullableNum: chỉ số hữu hạn, sai kiểu thành null) trên
 * SysMedicineVVO (ypCode/ypmc Required, jl/bzs/lsj/pfj/zfbl decimal,
 * ypId int). Chỉ object không-mảng có ypCode chuỗi không trắng khớp
 * mã đã xin (trim hai phía) mới là thuốc thật; field hiển thị lệch
 * kiểu chuẩn hoá đúng nullableStr/nullableNum như BFF (không bịa
 * tên/giá), field hợp lệ giữ nguyên văn. Còn lại null để caller báo
 * lỗi tường minh thay vì chi tiết rỗng giả.
 */
export function medicineDetailRow(
  raw: unknown,
  requestedYpCode: string,
): (MedicineRow & Record<string, unknown>) | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const src = raw as Record<string, unknown>;
  const wanted = typeof requestedYpCode === 'string' ? requestedYpCode.trim() : '';
  if (!wanted || typeof src.ypCode !== 'string' || src.ypCode.trim() !== wanted) return null;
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
    ypId: num(src.ypId),
    ypCode: src.ypCode,
    ypmc: str(src.ypmc),
    py: str(src.py),
    dlCode: str(src.dlCode),
    jx: str(src.jx),
    ypgg: str(src.ypgg),
    jl: num(src.jl),
    jldw: str(src.jldw),
    bzs: num(src.bzs),
    bzdw: str(src.bzdw),
    zxdw: str(src.zxdw),
    djdw: str(src.djdw),
    ycmc: str(src.ycmc),
    lsj: num(src.lsj),
    pfj: num(src.pfj),
    ybdm: str(src.ybdm),
    zfxz: str(src.zfxz),
    zfbl: num(src.zfbl),
    zt: str(src.zt),
    ybbz: str(src.ybbz),
    yfCode: str(src.yfCode),
  };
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
 * dot-1955: nhãn py 'Chữ đầu phiên âm'/ypgg 'Quy cách thuốc'/jl 'Hệ số chuyển
 * đổi liều'/jldw 'Đơn vị liều'/zxdw 'Đơn vị nhỏ nhất' đúng formTitle
 * SysMedicineAdd (trước 'Mã vần'/'Quy cách'/'Hàm lượng'/'Đơn vị hàm lượng'/
 * 'Đơn vị nhỏ', đồng bộ dot-1927 ở danh-muc-he-thong).
 * dot-1967: dlCode 'Nhóm lớn (mã)' đúng formTitle SysMedicineAdd
 * (select dlCode required, trước 'Mã đại loại thuốc'); bzs 'Hệ số
 * chuyển đổi kho thuốc' đúng placeholder/validation SysMedicineAdd
 * (trước 'Số lượng đóng gói' sai ngữ nghĩa hệ số); bzdw giữ 'Đơn vị
 * đóng gói' theo colModel SysMedicine/Index.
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
          ok?: unknown;
          error?: unknown;
          data?: unknown;
        } | null;
        if (seq !== seqRef.current) return;
        // dot-2128: envelope trần — json null từng ném vào catch thành
        // 'Không kết nối' sai nguyên nhân, ok truthy ('false'/1) từng
        // qua như ok thật. BFF luôn trả object {ok: boolean, ...}.
        const payload =
          json && typeof json === 'object' && !Array.isArray(json) ? json : null;
        const row = payload && payload.ok === true ? medicineDetailRow(payload.data, ypCode) : null;
        if (!res.ok || !row) {
          setError(
            payload && typeof payload.error === 'string' && payload.error.trim()
              ? payload.error.trim()
              : `Không tải được thông tin thuốc (HTTP ${res.status})`,
          );
          setRow(null);
        } else {
          setRow(row);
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
              {field('Chữ đầu phiên âm', row.py, 'medicine-detail-py')}
              {field('Mã thuốc nội bộ', row.ypId, 'medicine-detail-ypid')}
              {field('Nhóm lớn (mã)', row.dlCode, 'medicine-detail-dlcode')}
            </>,
          )}
          {section(
            'Dạng bào chế và liều lượng',
            'Dạng bào chế chỉ có mã jx — hiện mã, không dịch mã thành tên (API không trả tên dạng).',
            <>
              {field('Dạng bào chế — mã jx', row.jx, 'medicine-detail-jx')}
              {field('Quy cách thuốc', row.ypgg, 'medicine-detail-ypgg')}
              {field('Hệ số chuyển đổi liều', row.jl, 'medicine-detail-jl')}
              {field('Đơn vị liều', row.jldw, 'medicine-detail-jldw')}
              {field('Hệ số chuyển đổi kho thuốc', row.bzs, 'medicine-detail-bzs')}
              {field('Đơn vị đóng gói', row.bzdw, 'medicine-detail-bzdw')}
              {field('Đơn vị nhỏ nhất', row.zxdw, 'medicine-detail-zxdw')}
              {field('Đơn vị định giá', row.djdw, 'medicine-detail-djdw')}
            </>,
          )}
          {section(
            'Cung ứng và giá',
            'Tên nhà máy dược hiển thị đúng tên gốc (chưa dịch). Không có giá trúng thầu/BHYT — chỉ có giá bán lẻ và giá bán buôn; không suy ra giá trúng thầu/BHYT từ giá bán lẻ.',
            <>
              {field('Tên nhà máy dược', row.ycmc, 'medicine-detail-ycmc')}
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
              {field('Cờ BHYT', row.ybbz, 'medicine-detail-ybbz')}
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
        <Link prefetch={false} href="/danh-muc-thuoc" className="text-sm font-medium text-teal-700 hover:underline">
          ← Quay lại danh sách thuốc
        </Link>
      </p>
    </div>
  );
}
