/**
 * Xuất CSV — tính năng #28 (Sett dot-19, nghiên cứu 2026-12-12 §3 #28).
 *
 * Thuần client-side, KHÔNG endpoint mới, KHÔNG BFF mới, KHÔNG endpoint ghi:
 * chỉ xuất đúng dữ liệu đã fetch về và ĐANG HIỂN THỊ trên trang (dòng đã lọc
 * theo từ khóa, không phải toàn bộ DB). File mở được bằng Excel (BOM UTF-8),
 * kèm 3 dòng tiêu đề ghi nguồn trang + ngày giờ xuất (giờ Việt Nam).
 *
 * Chống công thức ẩn (formula injection — pattern Medicura/HealthOS, xem
 * RESEARCH-FEATURES-4 §#28): ô bắt đầu bằng `=`, `+`, `-`, `@` (kể cả sau
 * khoảng trắng đầu) được thêm tiền tố `'` để Excel coi là văn bản, không
 * chạy công thức. Ô chứa `,`, `"`, xuống dòng thì bọc ngoặc kép theo RFC 4180.
 *
 * RIÊNG TƯ: file CSV chứa tên bệnh nhân — giao diện phải ghi rõ không gửi
 * qua kênh không an toàn; KHÔNG có audit log phía server cho lần xuất (không
 * endpoint ghi log nào trong 8+3) nên không giả vờ có audit — chỉ ghi rõ
 * "file xuất từ máy này" trong tiêu đề file.
 *
 * File này KHÔNG chứa dữ liệu bệnh nhân/doanh nghiệp thật, không gọi API.
 * Logic thuần để unit test được (vitest, môi trường node, không có window).
 */

import type { QueueRow } from './queue-board';
import { isDischarged, type InHosRow, type OpdRow } from './ops-dashboard';
import type { PaymentObjectGroup } from './payment-object-groups';
import type { VisitTimelineEntry } from './visit-timeline';
import { formatDischargeDate, type DischargeEntry } from './discharge-list';
import { formatDateVi, outDateOf, type BookingRow } from './booking-esb';
import { fieldLabel, formatCellValue } from '@his-next/i18n';
import { dynamicColumnKeys } from './dynamic-columns';
import { hasNonexistentIsoDate, hasRollingSettDateTime } from './money';

/** Tra cứu ô theo tên cột, không phân biệt hoa/thường — như các component Sett.API. */
function validRows<T>(rows: T[]): T[] {
  return Array.isArray(rows)
    ? rows.filter((r) => typeof r === 'object' && r !== null && !Array.isArray(r))
    : [];
}

function cell(row: BookingRow, name: string): unknown {
  if (typeof row !== 'object' || row === null || Array.isArray(row)) return undefined;
  const key = Object.keys(row).find((k) => k.toLowerCase() === name.toLowerCase());
  return key ? row[key] : undefined;
}

/** Chuỗi buổi trực Y009: mô tả + khoảng giờ (vd "Buổi sáng (07:30 – 11:30)"). */
function schedulePeriod(row: BookingRow): string {
  const start = cell(row, 'PeriodStart');
  const end = cell(row, 'PeriodEnd');
  const desc = cell(row, 'PeriodDesc');
  const span =
    typeof start === 'string' && start.trim() && typeof end === 'string' && end.trim()
      ? `${start.trim()} – ${end.trim()}`
      : '—';
  return typeof desc === 'string' && desc.trim() ? `${desc.trim()} (${span})` : span;
}

/** Nhãn nút xuất CSV dùng chung cho 4 trang. */
export const CSV_BUTTON_LABEL = 'Xuất CSV';

/** Cảnh báo riêng tư bắt buộc: hiện ngay dưới nút xuất trên giao diện. */
export const CSV_WARNING =
  'Tập tin CSV chứa tên bệnh nhân — chỉ lưu trên máy làm việc, không gửi qua kênh không an toàn ' +
  '(email cá nhân, tin nhắn công khai, USB lạ). Tập tin xuất từ máy này, không có nhật ký xuất phía máy chủ.';

/** Ghi chú khi nút xuất bị vô hiệu vì chưa có dòng nào đang hiển thị. */
export const CSV_EMPTY_NOTE = 'Chưa có dữ liệu để xuất — chỉ xuất các dòng đang hiển thị trên trang này.';

/** Một bảng trong file CSV: tiêu đề khối + tiêu đề cột + các dòng (giá trị thô). */
export interface CsvSection {
  title: string;
  headers: string[];
  rows: unknown[][];
}

/** Ngày giờ xuất định dạng vi-VN, múi giờ Asia/Ho_Chi_Minh. */
export function formatExportTimestamp(date: Date): string {
  const safe = date instanceof Date && Number.isFinite(date.getTime()) ? date : new Date();
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(safe);
}

/**
 * Escape một ô CSV: null/undefined -> ''; số giữ nguyên dạng số (Excel đọc
 * được, không bị coi là công thức); chuỗi bắt đầu bằng `= + - @` (kể cả sau
 * khoảng trắng/tab đầu) thêm tiền tố `'`; chuỗi chứa `, " \n \r` thì bọc
 * ngoặc kép, ngoặc kép trong chuỗi nhân đôi (RFC 4180).
 * dot-1561: object/array (kể cả lồng trong cột động generic PatientLookup)
 * trước đây String(value) thành "[object Object]"/"1,2" lọt ra file; nay
 * mọi giá trị không phải chuỗi/số hữu hạn/bool -> ô trống fail-closed,
 * không đoán key lạ, số thô hữu hạn giữ nguyên cho Excel.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  if (typeof value === 'boolean') return value ? 'Có' : 'Không';
  if (typeof value !== 'string') return '';
  let s = value;
  if (/^[\s]*[=+\-@]/.test(s)) s = `'${s}`;
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/** Một dòng CSV từ các ô đã escape, nối bằng dấu phẩy. */
export function csvLine(cells: unknown[]): string {
  return (Array.isArray(cells) ? cells : []).map(escapeCsvCell).join(',');
}

/**
 * Dựng toàn bộ nội dung file CSV: BOM UTF-8 (Excel mở đúng tiếng Việt) +
 * 3 dòng tiêu đề `# ...` (nguồn trang, ngày giờ xuất giờ Việt Nam, phạm vi
 * chỉ các dòng đang hiển thị) + từng khối: dòng `# <tiêu đề khối>`, dòng tiêu
 * đề cột, các dòng dữ liệu. Khối 0 dòng bị bỏ qua (không xuất khối rỗng);
 * mọi khối đều rỗng -> chỉ còn phần tiêu đề (nút xuất đã disabled ở UI).
 */
export function buildCsvDocument(args: {
  source: string;
  exportedAt?: Date;
  sections: CsvSection[];
}): string {
  const safeArgs = (args ?? {}) as typeof args;
  const exportedAt = safeArgs.exportedAt ?? new Date();
  // dot-1664: source/title chứa CR/LF (vd presId người dùng gõ trong
  // tiêu đề khối) chèn dòng CSV giả/công thức; gộp về một dòng tiêu đề.
  const oneLine = (v: unknown, fallback: string): string =>
    typeof v === 'string' && v.trim() !== '' ? v.replace(/[\r\n]+/g, ' ').trim() : fallback;
  const source = oneLine(safeArgs.source, 'web-sett');
  const lines: string[] = [
    `# Xuất từ: ${source}`,
    `# Ngày giờ xuất: ${formatExportTimestamp(exportedAt)} (giờ Việt Nam)`,
    '# Chỉ gồm các dòng đang hiển thị trên trang lúc xuất — tập tin xuất từ máy này, không có nhật ký xuất phía máy chủ.',
  ];
  for (const section of Array.isArray(safeArgs.sections) ? safeArgs.sections : []) {
    if (typeof section !== 'object' || section === null || !Array.isArray(section.rows)) continue;
    const rows = section.rows.filter((r) => Array.isArray(r));
    if (rows.length === 0) continue;
    lines.push('');
    lines.push(`# ${oneLine(section.title, 'Dữ liệu')}`);
    lines.push(csvLine(Array.isArray(section.headers) ? section.headers : []));
    for (const row of rows) lines.push(csvLine(row));
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

/** Tên file gợi ý: <tên trang>_<yyyy-MM-dd_HHmm>.csv (giờ Việt Nam). */
export function csvFileName(pageSlug: string, date = new Date()): string {
  const safeDate = date instanceof Date && Number.isFinite(date.getTime()) ? date : new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(safeDate);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const slug = (typeof pageSlug === 'string' ? pageSlug.trim() : '').replace(/[^a-z0-9-]+/gi, '-') || 'sett';
  return `${slug}_${get('year')}-${get('month')}-${get('day')}_${get('hour')}${get('minute')}.csv`;
}

/**
 * Nút xuất chỉ BẬT khi có dòng đang hiển thị, không loading, không lỗi.
 * Khi rỗng: nút vẫn render nhưng disabled kèm CSV_EMPTY_NOTE — KHÔNG xuất
 * file rỗng, không xuất dữ liệu không hiển thị.
 */
export function shouldEnableCsvExport(args: { hasData: boolean; loading: boolean; error: boolean }): boolean {
  return !!args && args.hasData === true && args.loading !== true && args.error !== true;
}

/**
 * Tải file CSV về máy người dùng (tạo Blob + thẻ <a> tạm, thuần client-side).
 * Trả false khi không có document/window (vd unit test node) — không ném lỗi.
 */
export function downloadCsv(fileName: string, content: string): boolean {
  if (typeof fileName !== 'string' || fileName.trim() === '' || typeof content !== 'string') return false;
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return false;
  }
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return true;
}

/**
 * Giá trị thô Sett.API -> ô CSV: null -> '' (ô trống), chuỗi/số hữu hạn
 * giữ thô cho Excel. dot-1561: bool trước đây String(v) thành
 * "true"/"false" (lệch escapeCsvCell Có/Không) và object/array thành
 * "[object Object]"/"1,2" trước khi tới escape; nay bool -> Có/Không,
 * số không hữu hạn/object/array/giá trị lạ -> '' fail-closed như
 * escapeCsvCell (hai lớp cùng một quy tắc, section nào cũng đúng).
 */
function text(v: unknown): string | number | '' {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : '';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  return '';
}

/** Hàng đợi #3: đúng các dòng ĐANG HIỂN THỊ (đã lọc theo từ khóa ở component). */
export function queueRowsToSection(rows: QueueRow[]): CsvSection {
  return {
    title: 'Bảng hàng đợi khám ngoại trú',
    headers: ['Số thứ tự', 'Họ tên', 'Số khám bệnh', 'Số bệnh án', 'Khoa', 'Bác sĩ', 'Giờ đăng ký', 'Loại khám', 'Đối tượng'],
    rows: validRows(rows).map((r) => [
      text(r.queno),
      text(r.brxm),
      text(r.mzh),
      text(r.blh),
      text(r.ksmc),
      text(r.ysxm),
      text(r.ghsj),
      text(r.mjzbzValue ?? r.mjzbz),
      text(r.brxzmc),
    ]),
  };
}

/** Dashboard vận hành #11: 2 khối — ca chờ khám ngoại trú + BN nội trú đang hiển thị. */
export function opsDashboardToSections(opdRows: OpdRow[], inHosRows: InHosRow[]): CsvSection[] {
  return [
    {
      title: 'Ngoại trú — đang chờ khám',
      headers: ['Họ tên', 'Số khám bệnh', 'Khoa', 'Bác sĩ', 'Số thứ tự', 'Giờ đăng ký', 'Trạng thái'],
      rows: validRows(opdRows).map((r) => [
        text(r.brxm),
        text(r.mzh),
        text(r.ksmc),
        text(r.ysxm),
        text(r.queno),
        text(r.ghsj),
        text(r.mjzbzValue ?? r.mjzbz),
      ]),
    },
    {
      title: 'Nội trú',
      headers: ['Họ tên', 'Số nhập viện', 'Khu/buồng', 'Giường', 'Ngày vào viện', 'Ngày ra viện', 'Số ngày nằm', 'Trạng thái'],
      rows: validRows(inHosRows).map((r) => [
        text(r.xm),
        text(r.zyh),
        text(r.bqmc),
        text(r.cw),
        text(r.ryrq),
        text(r.cyrq),
        text(r.zyts),
        // dot-1888: so tho === '3' lam zybz " 3 "/so 3 xuat CSV thanh ma tho,
        // trong khi dashboard hien thi da trim (OpsDashboard) — dung chung isDischarged.
        isDischarged(r.zybz) ? 'Đã xuất viện (mã 3)' : text(r.zybz),
      ]),
    },
  ];
}

/** Dashboard #36: nhóm chờ khám theo đối tượng thanh toán + phí khám (đã gom). */
export function paymentObjectGroupsToSection(groups: PaymentObjectGroup[]): CsvSection {
  return {
    title: 'Chờ khám + phí khám theo đối tượng thanh toán (góc nhìn thu ngân)',
    headers: ['Đối tượng thanh toán', 'Số ca chờ khám', 'Số ca có dữ liệu phí', 'Tổng phí khám đã trả (VND)', 'Phí trung bình/ca (VND)'],
    // dot-1561: qua text() như mọi ô khác — số hữu hạn giữ thô, object/
    // không hữu hạn runtime -> '' thay vì chờ escape ở lớp cuối.
    rows: validRows(groups).map((g) => [
      text(g.label),
      text(g.count),
      text(g.feeCases),
      text(g.totalFee),
      text(g.avgFee),
    ]),
  };
}

/** Timeline #6: các lần khám ngoại trú đang hiển thị, mới nhất lên đầu như trên trang. */
export function visitTimelineToSection(entries: VisitTimelineEntry[]): CsvSection {
  return {
    title: 'Lịch sử khám ngoại trú',
    headers: [
      'Ngày đăng ký',
      'Họ tên',
      'Số khám bệnh',
      'Số bệnh án',
      'Khoa',
      'Bác sĩ',
      'Số thứ tự',
      'Phí khám VND',
      'Phí chẩn đoán VND',
      'Tổng phí VND',
      'Đối tượng',
      'Trạng thái',
    ],
    rows: validRows(entries).map((e) => [
      text(e.visitDate),
      text(e.name),
      text(e.mzh),
      text(e.blh),
      text(e.ksmc),
      text(e.ysxm),
      text(e.queno),
      text(e.ghf),
      text(e.zlf),
      // dot-1561: tổng chỉ khi mọi phí có mặt đều hữu hạn; một bên
      // Infinity/object runtime -> '' (trước cộng thô ra Infinity/
      // "[object Object]0" rồi mới bị escape chặn một phần).
      e.ghf === null && e.zlf === null
        ? ''
        : (e.ghf === null || Number.isFinite(e.ghf)) && (e.zlf === null || Number.isFinite(e.zlf))
          ? (e.ghf ?? 0) + (e.zlf ?? 0)
          : '',
      text(e.brxzmc ?? e.brxz),
      text(e.mjzbzValue ?? e.mjzbz),
    ]),
  };
}

/** Chi tiết đơn thuốc Y029 (dot-37): đúng các hạng mục đang hiển thị ở /tra-cuu-thu-phi. */
export function billItemsToSection(rows: BookingRow[], presId: string | null): CsvSection {
  return {
    title: `Chi tiết đơn thuốc — đơn ${typeof presId === 'string' && presId.trim() !== '' ? presId : '—'}`,
    headers: ['Mã thuốc', 'Đơn giá', 'Số lượng', 'Thành tiền', 'Đơn vị', 'Liều dùng', 'Mã cách dùng', 'Số đơn', 'Loại đơn'],
    rows: validRows(rows).map((r) => [
      text(cell(r, 'yp')),
      text(cell(r, 'dj')),
      text(cell(r, 'sl')),
      text(cell(r, 'je')),
      text(cell(r, 'dw')),
      text(cell(r, 'yl')),
      text(cell(r, 'yfCode')),
      text(cell(r, 'cfh')),
      text(cell(r, 'cflxmc')),
    ]),
  };
}

/** Lịch trực bác sĩ Y009 (dot-37): chỉ các dòng ĐANG HIỂN THỊ ở trang hiện tại (20 dòng/trang). */
export function doctorScheduleToSection(rows: BookingRow[]): CsvSection {
  return {
    title: 'Lịch trực bác sĩ (trang đang xem)',
    headers: ['Ngày trực', 'Bác sĩ', 'Khoa', 'Hạng mục khám', 'Buổi trực', 'Phí khám', 'Số khám tối đa', 'Đã đặt hẹn'],
    rows: validRows(rows).map((r) => [
      text(cell(r, 'OutDate')),
      text(cell(r, 'ysxm')),
      text(cell(r, 'czksmc')),
      text(cell(r, 'ghxmmc')),
      schedulePeriod(r),
      text(cell(r, 'RegFee')),
      text(cell(r, 'TotalNum')),
      text(cell(r, 'YYNum')),
    ]),
  };
}

/** Sổ đặt lịch Y021 (dot-37): đúng các bản ghi đặt lịch đang hiển thị ở /lich-kham-sap-toi. */
export function bookRecordsToSection(rows: BookingRow[]): CsvSection {
  return {
    title: 'Lịch hẹn đã đặt — sổ đặt lịch',
    headers: ['Ngày hẹn', 'Trạng thái', 'Khoa', 'Bác sĩ', 'Số thứ tự', 'Phí khám', 'Đã trả', 'Số khám bệnh', 'Mã đặt lịch'],
    rows: validRows(rows).map((r) => [
      formatDateVi(outDateOf(r)),
      text(cell(r, 'yyzt')),
      text(cell(r, 'ks')),
      text(cell(r, 'ys')),
      text(cell(r, 'QueueNo')),
      text(cell(r, 'RegFee')),
      text(cell(r, 'PayFee')),
      text(cell(r, 'mzh')),
      text(cell(r, 'BookId')),
    ]),
  };
}

/** Danh sách ra viện #45 (dot-48): đúng các dòng ĐANG HIỂN THỊ ở /danh-sach-ra-vien.
 * Ngày vào/ra dùng formatDischargeDate — đúng chuỗi đang hiển thị trên trang
 * (vd "16:28:56 16/10/2024" / "24/10/2024", không sinh giờ giả). */
export function dischargeEntriesToSection(entries: DischargeEntry[]): CsvSection {
  return {
    title: 'Danh sách ra viện',
    headers: ['Họ tên', 'Số nội trú', 'Ngày nhập viện', 'Ngày ra viện', 'Số ngày nằm', 'Khu', 'Giường', 'Đối tượng'],
    rows: validRows(entries).map((e) => [
      text(e.xm),
      text(e.zyh),
      formatDischargeDate(e.ryrq),
      formatDischargeDate(e.cyrq),
      text(e.zyts), // dot-1561: null -> '', số hữu hạn giữ thô, object -> ''
      text(e.bqmc),
      text(e.cw),
      text(e.brxzmc),
    ]),
  };
}

/**
 * Bảng tra cứu #2: cột = hợp các key Sett.API trả về (thứ tự xuất hiện),
 * giống cách AppTable render — không đoán trước tên cột. Giá trị thô, số
 * giữ dạng số, null -> ô trống.
 */
export function genericRowsToSection(title: string, rows: Record<string, unknown>[]): CsvSection {
  // dot-190 + dot-1338: không bao giờ xuất cột cấm/kỹ thuật/nhạy cảm
  // (OrganizeId/CardNo/sfzh/zjh...) dù API lỡ trả về qua select *.
  const valid = validRows(rows);
  const keys = dynamicColumnKeys(valid);
  return {
    title: typeof title === 'string' && title.trim() !== '' ? title : 'Dữ liệu',
    // dot-288: tiêu đề cột tiếng Việt qua từ điển trường (không lộ mã trường);
    // ngày ISO định dạng dd/MM/yyyy, số giữ nguyên để Excel tính được.
    headers: keys.map((k) => fieldLabel(k)),
    rows: valid.map((r) =>
      keys.map((k) => {
        const v = r[k];
        // dot-1664: ngày không tồn tại giữ thô, không qua formatCellValue lăn tháng.
        if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2})?/.test(v) && !hasNonexistentIsoDate(v) && !hasRollingSettDateTime(v)) return formatCellValue(v, k); // dot-1675: 24:00 không qua formatCellValue lăn ngày
        return text(v as string | number | null | undefined);
      }),
    ),
  };
}
