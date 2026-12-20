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
  // dot-2070: cột xuất là mã/tên/tuổi/trạng thái — bool/Infinity/NaN
  // trước đây String(value) lọt 'true'/'Infinity'/'NaN' vào file; nay
  // ô trống như object/mảng. Chuỗi thật 'Infinity' giữ nguyên văn.
  let text =
    typeof value === 'string'
      ? value
      : typeof value === 'number' && Number.isFinite(value)
        ? String(value)
        : '';
  // Chống CSV formula injection khi mở bằng bảng tính: ô bắt đầu
  // bằng = + - @ (kể cả sau khoảng trắng/tab) được tiền tố dấu nháy.
  if (/^[\s\t]*[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Tong so dong payload luoi ({records} jqGrid / {total}); khong ro -> undefined. */
export function recordsTotalOf(data: unknown): number | undefined {
  const d = data as { records?: unknown; total?: unknown } | null;
  for (const v of [d?.records, d?.total]) {
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) return Math.floor(v);
  }
  return undefined;
}

/**
 * CSV UTF-8 có BOM để bảng tính đọc đúng tiếng Việt; CRLF theo RFC 4180.
 * dot-2047: bi cat o tran 500 dong thi dong dau file ghi ro da xuat bao
 * nhieu tren tong bao nhieu (truoc day file cat im lang, nhin nhu du);
 * khong cat thi giu nguyen header o dong dau nhu cu.
 */
export function buildRecordsCsv(
  rows: readonly Record<string, unknown>[],
  total?: number,
): string {
  const exported = Math.min(rows.length, RECORDS_EXPORT_MAX_ROWS);
  // dot-2049: route xin MAX+1 dòng để biết chắc bị cắt kể cả khi
  // payload lưới không có records/total (trước đây đúng 500 dòng thì
  // không phân biệt được đủ hay bị cắt). Có total thật thì ghi tổng;
  // chỉ biết còn dòng thừa thì ghi còn dòng chưa xuất, không bịa tổng.
  const knownTotal =
    typeof total === 'number' && Number.isFinite(total) && total > exported
      ? Math.floor(total)
      : undefined;
  const lines: string[] = [];
  if (knownTotal !== undefined) {
    lines.push(
      `# Chỉ xuất ${exported} dòng đầu trên tổng ${knownTotal} dòng — thu hẹp bộ lọc để xuất phần còn lại.`,
    );
  } else if (rows.length > exported) {
    lines.push(
      `# Chỉ xuất ${exported} dòng đầu — còn dòng chưa xuất, thu hẹp bộ lọc để xuất phần còn lại.`,
    );
  }
  lines.push(RECORDS_EXPORT_COLUMNS.map((c) => csvCell(c.label)).join(','));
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
