'use client';
import { friendlyErrorMessage } from '@his-next/i18n';
import { errorText, identityText } from '@/lib/identity-text';

import { useEffect, useRef, useState } from 'react';
import { AppTable, ErrorState, LoadingState } from '@his-next/ui-web';
import type { Row } from '../CatalogClient';

/**
 * Bảng bác sĩ ngoại trú theo chức vụ — tải qua BFF
 * GET /api/danh-muc/bac-si-theo-chuc-vu?dutyCode=...
 * LƯU Ý TRUNG THỰC: endpoint BaseAPI GetStaffByDutyCode hiện trả rỗng với mọi
 * chức vụ (lỗi vendor: controller không truyền DutyCode, service lọc DutyCode=NULL
 * nên không bao giờ khớp — probe dot-55 đã thử cả Data="gatjys" vẫn 0 dòng).
 * Khi 0 dòng, trang hiện đúng trạng thái rỗng kèm ghi chú này, không bịa dòng nào.
 */
function cellText(v: unknown): string {
  // dot-2050: object/bool/số không hữu hạn không hiện thô
  // ('[object Object]'/'true'/'Infinity'); chuỗi đệm trim, trắng -> —.
  if (typeof v === 'string') return v.trim() === '' ? '—' : v.trim();
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '—';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  return '—';
}

export function DutyDoctors({ dutyCode, dutyName }: { dutyCode: string; dutyName: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  // Vòng 13 S4: thử tải lại tại chỗ khi lỗi, đồng bộ mẫu dot-3397.
  const [reloadSeq, setReloadSeq] = useState(0);
  // Vòng 23 S3 (a11y): panel chỉ xuất hiện khi chọn một chức vụ —
  // đưa tiêu điểm tới tiêu đề panel khi mở/đổi chức vụ thay vì để
  // người dùng bàn phím tự tìm khối mới ở dưới bảng.
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, [dutyCode]);

  useEffect(() => {
    let cancelled = false;
    setRows(null);
    setLoadError(null);
    fetch(`/api/danh-muc/bac-si-theo-chuc-vu?dutyCode=${encodeURIComponent(dutyCode)}`, {
      credentials: 'same-origin',
    })
      .then(async (r) => {
        const body = (await r.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
        if (!r.ok || body?.ok !== true) {
          throw new Error(errorText(body?.error, `Không tải được dữ liệu (HTTP ${r.status})`));
        }
        if (!Array.isArray(body.data)) throw new Error('Máy chủ trả dữ liệu không phải danh sách.');
        // dot-2054: dòng không phải object bỏ (render crash).
        if (!cancelled)
          setRows(
            (body.data as unknown[]).filter(
              (r): r is Row => !!r && typeof r === 'object' && !Array.isArray(r),
            ),
          );
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      });
    return () => {
      cancelled = true;
    };
  }, [dutyCode, reloadSeq]);

  // Vòng 25 S3 (senior tự duyệt, mẫu thẻ chi tiết HIS/EMR vòng
  // 20–24): thẻ trắng vạch gradient xanh biển, eyebrow + tiêu đề
  // phân cấp + huy hiệu phạm vi bằng chữ, trạng thái rỗng viền
  // đứt, số đếm huy hiệu vạch trái. Chỉ trình bày — không đổi
  // API, nghiệp vụ, route, data-testid hay nhãn truy cập.
  return (
    <section aria-labelledby="duty-doctors-heading" className="relative mt-6 min-w-0 overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4 pt-5 shadow-[var(--his-shadow-sm)] sm:p-5 sm:pt-6" data-testid="duty-doctors">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Dữ liệu cơ bản · Nhân sự</p>
          <h2 ref={headingRef} id="duty-doctors-heading" tabIndex={-1} className="mt-1 break-words rounded-lg text-xl font-extrabold tracking-tight text-[var(--his-ocean-deep)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
            Bác sĩ ngoại trú — chức vụ “{dutyName || 'chưa rõ tên chức vụ'}”{dutyCode ? ` (${dutyCode})` : ''}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[var(--his-ocean-text-muted)]">Danh sách chỉ đọc theo chức vụ đã chọn ở bảng trên.</p>
        </div>
        <span className="inline-flex min-h-[44px] shrink-0 items-center rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-3 py-1 text-xs font-bold text-[var(--his-ocean-header)]">Chỉ đọc · Theo chức vụ</span>
      </div>
      {loadError ? (
        <div className="mt-4" data-testid="duty-doctors-error">
          <ErrorState title="Không tải được danh sách bác sĩ" description={loadError} onRetry={() => setReloadSeq((n) => n + 1)} />
        </div>
      ) : rows === null ? (
        <div className="mt-4 rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-3 sm:p-4" data-testid="duty-doctors-loading">
          <LoadingState label="Đang tải danh sách bác sĩ…" />
        </div>
      ) : rows.length === 0 ? (
        <div data-testid="duty-doctors-empty">
          <p role="status" className="mt-4 flex min-h-[44px] items-center justify-center rounded-xl border border-dashed border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-6 text-center text-sm font-medium leading-relaxed text-[var(--his-ocean-deep)]">
            Chưa có bác sĩ ngoại trú nào cho chức vụ này — hệ thống gốc hiện trả rỗng (lỗi của nhà cung cấp gốc:
            không truyền mã chức vụ khi truy vấn). Không phải do chưa chọn chức vụ.
          </p>
          <p className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--his-ocean-border)] bg-white px-3 py-1 text-sm font-medium text-[var(--his-ocean-text-muted)]">
            <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />
            Nguồn: bác sĩ theo chức vụ từ hệ thống gốc.
          </p>
        </div>
      ) : (
        <div className="his-crud-table mt-4 min-w-0 max-w-full rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-2 sm:p-3" data-testid="duty-doctors-table">
          <AppTable
            caption="Danh sách bác sĩ ngoại trú theo chức vụ"
            columns={[
              { key: 'staffName', header: 'Tên bác sĩ', render: (r: Row) => cellText(r.staffName) },
              { key: 'staffGh', header: 'Mã nhân viên', render: (r: Row) => cellText(r.staffGh) },
              { key: 'staffPY', header: 'Mã vần', render: (r: Row) => cellText(r.staffPY) },
              { key: 'dutyCode', header: 'Mã chức vụ', render: (r: Row) => cellText(r.dutyCode) },
            ]}
            rows={rows}
            getRowKey={(r, i) => `${identityText(r.staffGh)}-${identityText(r.dutyCode)}-${i}`}
            emptyTitle="Chưa có bác sĩ ngoại trú nào"
          />
          <p role="status" aria-live="polite" className="mt-3 inline-flex min-h-[44px] items-center rounded-[var(--his-radius-sm)] border border-[var(--his-ocean-border)] border-l-4 border-l-[var(--his-ocean-primary)] bg-[var(--his-ocean-tint)] px-3 py-1 text-sm font-semibold tabular-nums text-[var(--his-ocean-deep)]" data-testid="duty-doctors-count">
            Tổng số: {rows.length.toLocaleString('vi-VN')} bác sĩ.
          </p>
        </div>
      )}
    </section>
  );
}
