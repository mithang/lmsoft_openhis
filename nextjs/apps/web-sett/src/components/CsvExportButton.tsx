'use client';

import { useState } from 'react';
import { AppButton } from '@his-next/ui-web';
import {
  CSV_BUTTON_LABEL,
  CSV_EMPTY_NOTE,
  CSV_WARNING,
  downloadCsv,
  shouldEnableCsvExport,
} from '@/lib/csv-export';

/**
 * Nút "Xuất CSV" dùng chung — tính năng #28 (Sett dot-19).
 * Một pattern duy nhất cho 4 trang (#3 hàng đợi, #11 dashboard vận hành,
 * #6 timeline, #2 tra cứu bệnh nhân): tải file CSV đúng các dòng ĐANG HIỂN
 * THỊ trên trang (nội dung + tên file do trang gọi truyền vào — component
 * này không tự lấy dữ liệu, không gọi API). Thuần client-side (Blob download).
 * Nút chỉ BẬT khi có dòng đang hiển thị; khi rỗng thì disabled kèm ghi chú
 * — KHÔNG xuất file rỗng. Cảnh báo riêng tư (file chứa tên BN) hiện ngay
 * dưới nút trên giao diện.
 */
export function CsvExportButton({
  csv,
  fileName,
  hasData,
  loading = false,
  error = false,
  testId = 'csv-export-button',
}: {
  /** Nội dung CSV đã dựng sẵn từ dữ liệu đang hiển thị (lib/csv-export.ts). */
  csv: string;
  /** Tên file gợi ý (lib/csv-export.ts csvFileName). */
  fileName: string;
  hasData: boolean;
  loading?: boolean;
  error?: boolean;
  testId?: string;
}) {
  const enabled = shouldEnableCsvExport({ hasData, loading, error });
  // dot-1720: banner "Đã tải tệp …" chỉ đúng khi dữ liệu đang hiện vẫn
  // là dữ liệu đã xuất — tra cứu mới/auto-refresh đổi dòng thì ẩn banner
  // cũ. So nội dung bỏ dòng giờ xuất (buildCsvDocument đóng dấu mỗi lần
  // parent render, so nguyên văn sẽ ẩn banner oan dù dữ liệu không đổi).
  const csvBody = (value: string) =>
    value
      .split(/\r\n|\n/)
      .filter((line) => !line.startsWith('# Ngày giờ xuất:'))
      .join('\n');
  const [downloaded, setDownloaded] = useState<{ fileName: string; body: string } | null>(null);
  const downloadedFile = downloaded && downloaded.body === csvBody(csv) ? downloaded.fileName : null;

  return (
    <div className="no-print mt-3" data-testid={`${testId}-wrap`}>
      <AppButton
        type="button"
        disabled={!enabled}
        onClick={() => {
          if (downloadCsv(fileName, csv)) setDownloaded({ fileName, body: csvBody(csv) });
        }}
        aria-label={CSV_BUTTON_LABEL}
        data-testid={testId}
      >
        {CSV_BUTTON_LABEL}
      </AppButton>
      <p className="mt-1 text-xs text-slate-500" data-testid={`${testId}-warning`}>
        {CSV_WARNING}
      </p>
      {!enabled ? (
        <p className="mt-1 text-xs text-slate-500" data-testid={`${testId}-empty-note`}>
          {CSV_EMPTY_NOTE}
        </p>
      ) : null}
      {downloadedFile ? (
        <p className="mt-1 text-xs text-slate-600" role="status" data-testid={`${testId}-downloaded`}>
          Đã tải tệp {downloadedFile} — mở bằng Excel để xem.
        </p>
      ) : null}
    </div>
  );
}
