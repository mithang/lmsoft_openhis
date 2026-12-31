'use client';
// Vòng 83 S3 (a11y): đích nhận tiêu điểm chương trình trong tệp
// này thêm vòng nhấn khi nhận tiêu điểm và đủ bốn lớp viền
// Highlight ở forced-colors — trước đây nhánh tiêu điểm thường
// tắt viền, chỉ còn viền bàn phím nên sau bấm chuột vô hình.
import { friendlyErrorMessage } from '@his-next/i18n';
import { errorText, identityText } from '@/lib/identity-text';

import { useEffect, useRef, useState } from 'react';
import { AppTable } from '@his-next/ui-web';
import { Mau3ErrorState as ErrorState, Mau3LoadingState as LoadingState, mau3EmptyTableCls } from '@/components/Mau3States';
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

// Vòng 87 S3 a11y: ô trống hiện dấu gạch cho mắt nhưng trình
// đọc màn hình đọc rõ "Chưa có…" (mẫu vòng 45/85 S3) thay vì
// ô rỗng/dấu câu bị bỏ qua; chữ thật giữ nguyên.
function EmptyCellText({ text, srText }: { text: string; srText: string }) {
  if (text === '—' || text === '') {
    return (
      <>
        <span aria-hidden="true">—</span>
        <span className="sr-only">{srText}</span>
      </>
    );
  }
  return <>{text}</>;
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
  // Vòng 57 S3 (a11y): nút "Thử lại" tự gỡ khỏi DOM khi bấm
  // (màn lỗi -> đang tải) nên tiêu điểm rơi về body. Ghi ý định
  // khi thử lại, dữ liệu/lỗi về thì trả tiêu điểm về tiêu đề
  // panel như khi đổi chức vụ; tải đầu không ghi ý định.
  const retryFocusRef = useRef(false);
  useEffect(() => {
    if (reloadSeq > 0) retryFocusRef.current = true;
  }, [reloadSeq]);
  useEffect(() => {
    if (!retryFocusRef.current) return;
    if (loadError || rows !== null) {
      retryFocusRef.current = false;
      headingRef.current?.focus();
    }
  }, [rows, loadError]);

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

  // Vòng 37 S3 (mẫu 3): khối trắng full chiều rộng, viền xám
  // mỏng, một màu xanh #003087, không màu chuyển/huy hiệu tròn/
  // bóng đổ. Chỉ trình bày — không đổi API, nghiệp vụ, route,
  // data-testid hay nhãn truy cập.
  return (
    <section aria-labelledby="duty-doctors-heading" className="mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#d0d7de] bg-white p-4 text-[#1f2a33] shadow-none sm:p-5" data-testid="duty-doctors">
      <div className="flex w-full min-w-0 max-w-none flex-col items-start gap-3 bg-white text-left">
        <div className="w-full min-w-0 max-w-none text-left">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Dữ liệu cơ bản · Nhân sự</p>
          <h2 ref={headingRef} id="duty-doctors-heading" tabIndex={-1} className="mt-1 break-words rounded-sm text-xl font-bold text-[#1f2a33] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]">
            Bác sĩ ngoại trú — chức vụ “{dutyName || 'chưa rõ tên chức vụ'}”{dutyCode ? ` (${dutyCode})` : ''}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#425466]">Danh sách chỉ đọc theo chức vụ đã chọn ở bảng trên.</p>
        </div>
        <span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center text-left text-sm font-medium text-[#425466]">Chỉ đọc · Theo chức vụ</span>
      </div>
      {loadError ? (
        <div className="mt-4" data-testid="duty-doctors-error">
          <ErrorState title="Không tải được danh sách bác sĩ" description={loadError} onRetry={() => setReloadSeq((n) => n + 1)} />
        </div>
      ) : rows === null ? (
        <div className="mt-4 w-full max-w-none rounded-sm border border-[#d0d7de] bg-white p-3 shadow-none sm:p-4" data-testid="duty-doctors-loading">
          <LoadingState label="Đang tải danh sách bác sĩ…" />
        </div>
      ) : rows.length === 0 ? (
        <div data-testid="duty-doctors-empty">
          <p role="status" className="mt-4 flex min-h-[44px] w-full min-w-0 max-w-none items-center justify-start rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left text-sm font-medium leading-relaxed text-[#003087] shadow-none">
            <span className="w-full min-w-0 max-w-none break-words text-left text-[#1f2a33] [overflow-wrap:anywhere]">Chưa có bác sĩ ngoại trú nào cho chức vụ này — hệ thống gốc hiện trả rỗng (lỗi của nhà cung cấp gốc:
            không truyền mã chức vụ khi truy vấn). Không phải do chưa chọn chức vụ.</span>
          </p>
          <p className="mt-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words text-left text-sm font-medium text-[#425466]">
            Nguồn: bác sĩ theo chức vụ từ hệ thống gốc.
          </p>
        </div>
      ) : (
        <>
          {/* Vòng 46 S3 (a11y): vùng bảng cuộn ngang phải tới được
              bằng bàn phím như mọi bảng khác của cổng — role region
              có nhãn + tabIndex 0 + viền tiêu điểm, trước đây div
              thường nên bàn phím không cuộn ngang xem cột khuất được.
              Vòng 47 S7: bọc fragment — nhánh ternary không được mở
              bằng comment JSX đứng trước phần tử (lỗi cú pháp build). */}
          <div role="region" aria-label="Bảng danh sách bác sĩ ngoại trú theo chức vụ, cuộn ngang để xem thêm cột" tabIndex={0} className={`mt-4 w-full min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#d0d7de] bg-white p-2 shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] sm:p-3 [&_table]:w-full [&_table]:!bg-white [&_thead_th]:!bg-[#f0f4f5] [&_thead_th]:![background-image:none] [&_thead_th]:!text-[#1f2a33] [&_tbody_tr]:!bg-white [&_tbody_td]:!border-b [&_tbody_td]:!border-[#e5e9ec] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 ${mau3EmptyTableCls}`} data-testid="duty-doctors-table">
            <AppTable
              caption="Danh sách bác sĩ ngoại trú theo chức vụ"
              columns={[
                { key: 'staffName', header: 'Tên bác sĩ', render: (r: Row) => <EmptyCellText text={cellText(r.staffName)} srText="Chưa có tên bác sĩ" /> },
                { key: 'staffGh', header: 'Mã nhân viên', render: (r: Row) => <EmptyCellText text={cellText(r.staffGh)} srText="Chưa có mã nhân viên" /> },
                { key: 'staffPY', header: 'Mã vần', render: (r: Row) => <EmptyCellText text={cellText(r.staffPY)} srText="Chưa có mã vần" /> },
                { key: 'dutyCode', header: 'Mã chức vụ', render: (r: Row) => <EmptyCellText text={cellText(r.dutyCode)} srText="Chưa có mã chức vụ" /> },
              ]}
              rows={rows}
              getRowKey={(r, i) => `${identityText(r.staffGh)}-${identityText(r.dutyCode)}-${i}`}
              emptyTitle="Chưa có bác sĩ ngoại trú nào"
            />
            <p role="status" aria-live="polite" className="mt-3 flex min-h-[44px] items-center text-sm font-semibold tabular-nums text-[#1f2a33]" data-testid="duty-doctors-count">
              Tổng số: {rows.length.toLocaleString('vi-VN')} bác sĩ.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
