'use client';

import { useEffect, useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import {
  PRINT_BUTTON_LABEL,
  PRINT_CLINICAL_LIMIT,
  PRINT_DISCLAIMER,
  PRINT_EMPTY_NOTE,
  printNow,
  shouldShowPrintButton,
} from '@/lib/print';

/**
 * Nút "In / Lưu PDF" dùng chung — tính năng #18 (Sett dot-16).
 * Một pattern duy nhất cho cả 5 trang tra cứu: gọi window.print(), trình
 * duyệt in đúng nội dung đang hiển thị (print stylesheet ở globals.css ẩn
 * nav Shell, form tra cứu, nút bấm, panel chặn; khối rỗng ẩn khỏi bản in).
 * Nút chỉ BẬT khi có dữ liệu thật (hasData); khi rỗng thì disabled kèm ghi
 * chú — KHÔNG in khối rỗng. Disclaimer hiện ngay dưới nút trên giao diện.
 */
export function PrintButton({
  hasData,
  loading = false,
  error = false,
  testId = 'print-button',
}: {
  hasData: boolean;
  loading?: boolean;
  error?: boolean;
  testId?: string;
}) {
  const enabled = shouldShowPrintButton({ hasData, loading, error });
  return (
    <div className="no-print mt-3" data-testid={`${testId}-wrap`}>
      <AppButton
        type="button"
        disabled={!enabled}
        onClick={() => printNow()}
        aria-label={PRINT_BUTTON_LABEL}
        data-testid={testId}
      >
        {PRINT_BUTTON_LABEL}
      </AppButton>
      <p className="mt-1 text-xs text-slate-500" data-testid={`${testId}-disclaimer`}>
        {PRINT_DISCLAIMER}
      </p>
      {!enabled ? (
        <p className="mt-1 text-xs text-slate-500" data-testid={`${testId}-empty-note`}>
          {PRINT_EMPTY_NOTE}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Đầu trang bản in — chỉ hiện khi in (.print-only, xem globals.css).
 * Tiêu đề trang + ngày in (giờ bệnh viện Asia/Ho_Chi_Minh, dot-2047:
 * trước đây theo TZ máy mở trang nên máy lệch múi giờ in sai ngày).
 */
export function PrintHeader({ title }: { title: string }) {
  const [printedOn, setPrintedOn] = useState(() => new Date().toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }));
  // dot-1739: trang mở qua đêm (ca trực) mà không render lại thì ngày in
  // đóng băng ở ngày mở trang — bản in hôm sau vẫn ghi ngày hôm trước. Làm
  // mới ngay trước khi in (beforeprint) + kiểm mỗi phút để qua nửa đêm là
  // đúng ngày; chỉ setState khi chuỗi ngày thật sự đổi.
  useEffect(() => {
    const refresh = () => {
      const today = new Date().toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
      setPrintedOn((prev) => (prev === today ? prev : today));
    };
    refresh();
    window.addEventListener('beforeprint', refresh);
    const id = window.setInterval(refresh, 60_000);
    return () => {
      window.removeEventListener('beforeprint', refresh);
      window.clearInterval(id);
    };
  }, []);
  return (
    <div className="print-only" data-testid="print-header">
      <p className="print-header-title">Viet HIS — Sett · {title}</p>
      <p className="print-header-sub">Bản in sao dữ liệu tra cứu · In ngày {printedOn}</p>
    </div>
  );
}

/**
 * Cuối trang bản in — chỉ hiện khi in (.print-only, xem globals.css).
 * Disclaimer bắt buộc + giới hạn lâm sàng (không có endpoint lâm sàng).
 */
export function PrintFooter() {
  return (
    <div className="print-only" data-testid="print-footer">
      <p className="print-footer-text">{PRINT_DISCLAIMER}</p>
      <p className="print-footer-text">{PRINT_CLINICAL_LIMIT}</p>
    </div>
  );
}
