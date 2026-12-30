'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useState } from 'react';
import { AppTable, ErrorState, LoadingState } from '@his-next/ui-web';
import type { Row } from './CatalogClient';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2722 X-36
import { GridEmptyState } from './DataStates'; // dot-3035

/**
 * Bảng bác sĩ ngoại trú theo chức vụ — tải qua BFF
 * GET /api/danh-muc/bac-si-theo-chuc-vu?dutyCode=...
 * LƯU Ý TRUNG THỰC: endpoint BaseAPI GetStaffByDutyCode hiện trả rỗng với mọi
 * chức vụ (lỗi vendor: controller không truyền DutyCode, service lọc DutyCode=NULL
 * nên không bao giờ khớp — probe dot-55 đã thử cả Data="gatjys" vẫn 0 dòng).
 * Khi 0 dòng, trang hiện đúng trạng thái rỗng kèm ghi chú này, không bịa dòng nào.
 */
function cell(v: unknown): string {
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
          throw new Error(typeof body?.error === 'string' && body.error.trim() ? body.error.trim() : `Không tải được dữ liệu (HTTP ${r.status})`);
        }
        if (!Array.isArray(body.data)) throw new Error('máy chủ trả dữ liệu không phải danh sách.');
        // dot-2174: BFF catalogOk data là mảng dòng object (DutyStaffSchema
        // zod passthrough); dòng không phải object là vi phạm hợp đồng ->
        // lỗi tường minh, KHÔNG lọc lặng thành thiếu/rỗng giả (dot-2137).
        // [] thật (vendor luôn rỗng) vẫn qua trạng thái rỗng bên dưới.
        if (
          !(body.data as unknown[]).every(
            (r) => !!r && typeof r === 'object' && !Array.isArray(r),
          )
        )
          throw new Error('máy chủ trả dòng dữ liệu không hợp lệ.');
        if (!cancelled) setRows(body.data as Row[]);
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      });
    return () => {
      cancelled = true;
    };
  }, [dutyCode]);

  // dot-2722 (review132 X-36, respawn dot-2717): nhãn đếm bền
  // vững 3 trạng thái phía trên branch loading/lỗi/rỗng/bảng;
  // thành công/rỗng thật giữ nguyên văn "Tổng số: N bác sĩ."
  // (rỗng thật nay hiện Tổng số: 0), loading/lỗi chưa xác định
  // thay vì không nhãn/tổng giả. Đổi chức vụ reset rows=null
  // nên không giữ tổng của chức vụ cũ. Không phân trang:
  // showPage:false.
  const countLabel =
    rows !== null && !loadError
      ? `Tổng số: ${rows.length} bác sĩ.`
      : pagedCountStateLabel({
          loading: rows === null && !loadError,
          error: loadError ?? '',
          total: null,
          unit: 'bác sĩ',
          page: 1,
          totalPages: null,
          showPage: false,
        });

  return (
    <section id="duty-doctors-panel" aria-label="Bác sĩ ngoại trú theo chức vụ" className="mt-6 w-full max-w-none rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6" data-testid="duty-doctors">
      <h2 className="text-lg font-semibold text-slate-900">
        Bác sĩ ngoại trú — chức vụ “{dutyName.trim() || '—'}” ({dutyCode.trim() || '—'})
      </h2>
      <p className="mt-2 text-sm text-slate-600" data-testid="duty-doctors-count" aria-live="polite">{countLabel}</p>
      {loadError ? (
        <div data-testid="duty-doctors-error">
          <ErrorState title="Không tải được danh sách bác sĩ" description={loadError} />
        </div>
      ) : rows === null ? (
        <div data-testid="duty-doctors-loading">
          <LoadingState label="Đang tải danh sách bác sĩ…" />
        </div>
      ) : rows.length === 0 ? (
        <div data-testid="duty-doctors-empty">
          <GridEmptyState
            title="Chưa có bác sĩ ngoại trú nào cho chức vụ này"
            description="Điểm cuối hiện trả rỗng (lỗi của nhà cung cấp gốc: không truyền DutyCode). Không phải do chưa chọn chức vụ, và không phải lỗi tải dữ liệu."
          />
          <p className="mt-2 text-sm text-slate-600">
            Nguồn: bác sĩ theo chức vụ từ hệ thống gốc.
          </p>
        </div>
      ) : (
        <div className="mt-2" data-testid="duty-doctors-table">
          <AppTable
            caption="Danh sách bác sĩ ngoại trú theo chức vụ"
            columns={[
              { key: 'staffName', header: 'Tên bác sĩ', render: (r: Row) => cell(r.staffName) },
              { key: 'staffGh', header: 'Mã nhân viên', render: (r: Row) => cell(r.staffGh) },
              { key: 'staffPY', header: 'Mã đầu chữ', render: (r: Row) => cell(r.staffPY) },
              { key: 'dutyName', header: 'Chức vụ', render: (r: Row) => cell(r.dutyName) },
            ]}
            rows={rows}
            getRowKey={(r, i) => (typeof r.staffId === 'string' || (typeof r.staffId === 'number' && Number.isFinite(r.staffId)) ? String(r.staffId).trim() : '') || String(i)}
            emptyTitle="Chưa có bác sĩ ngoại trú nào"
          />
        </div>
      )}
    </section>
  );
}
