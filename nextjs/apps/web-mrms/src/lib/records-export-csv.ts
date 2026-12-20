/**
 * dot-2007 (verify28) — CSV danh sách trang đầu bệnh án từ dữ liệu
 * lưới thật `MainRecord/GetGridList` (cùng cột trang /trang-dau-benh-an
 * hiển thị), stream qua BFF để tải về.
 *
 * KHÔNG phải xuất gốc `MedicalRecordExportQuery` (proc
 * usp_sync_basy_Exportscv + ghi file N041 xuống đĩa máy chủ) — action
 * đó vẫn HARD-BAN, không bao giờ gọi. Cột ở đây cố định theo lưới,
 * không lấy khóa tùy ý từ payload nên field nhạy cảm đã strip ở
 * callParity cũng không lọt vào file.
 */
export const RECORDS_EXPORT_COLUMNS = [
  { key: 'BAH', label: 'Số bệnh án' },
  { key: 'ZYH', label: 'Số nội trú' },
  { key: 'XM', label: 'Tên bệnh nhân' },
  { key: 'XB', label: 'Giới tính' },
  { key: 'NL', label: 'Tuổi' },
  { key: 'CYKB', label: 'Khoa xuất viện' },
  { key: 'MZZD', label: 'Chẩn đoán' },
  { key: 'bazt', label: 'Trạng thái bệnh án' },
] as const;

/** Trần dòng một lần xuất — tránh kéo toàn bộ bảng qua BFF. */
export const RECORDS_EXPORT_MAX_ROWS = 500;

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let text =
    typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
      ? String(value)
      : '';
  // Chống CSV formula injection khi mở bằng bảng tính: ô bắt đầu
  // bằng = + - @ (kể cả sau khoảng trắng/tab) được tiền tố dấu nháy.
  if (/^[\s\t]*[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** CSV UTF-8 có BOM để bảng tính đọc đúng tiếng Việt; CRLF theo RFC 4180. */
export function buildRecordsCsv(rows: readonly Record<string, unknown>[]): string {
  const lines = [RECORDS_EXPORT_COLUMNS.map((c) => csvCell(c.label)).join(',')];
  for (const row of rows.slice(0, RECORDS_EXPORT_MAX_ROWS)) {
    lines.push(RECORDS_EXPORT_COLUMNS.map((c) => csvCell(row[c.key])).join(','));
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

/** Lấy mảng dòng từ payload GetGridList ({rows} hoặc mảng thẳng). */
export function recordsRowsOf(data: unknown): Record<string, unknown>[] {
  const rows = Array.isArray(data)
    ? data
    : Array.isArray((data as { rows?: unknown } | null)?.rows)
      ? ((data as { rows: unknown[] }).rows)
      : [];
  return rows.filter(
    (r): r is Record<string, unknown> => !!r && typeof r === 'object' && !Array.isArray(r),
  );
}
