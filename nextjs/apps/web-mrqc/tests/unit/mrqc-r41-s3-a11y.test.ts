import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 41 — S3 tiếp cận (a11y), nền ab61ee7bd, phạm vi
 * PatientSearch + StaffByDuty (chưa được vòng 34–40 sửa; residual
 * ghi rõ ở r39: vùng sống lỗi tải kèm nút Thử lại của hai
 * component này còn mount có điều kiện). Không globals.css/
 * Shell.tsx, không HO71.
 *
 * Khuyết thật còn lại:
 * (1) Vùng sống mount kèm nội dung: khối lỗi role="alert" và
 *     dòng đếm role="status" của cả hai component chỉ chèn vào
 *     DOM cùng lúc với chữ — trình đọc màn hình không thông báo
 *     tin cậy vùng sống mới xuất hiện (mẫu r31/r35–r39). Phải
 *     luôn mounted, trống thì sr-only, chữ đổi trong vùng đã
 *     hiện diện; nút Thử lại tách khỏi vùng sống nhưng vẫn còn
 *     mounted suốt lúc thử lại (không xóa lỗi lúc bắt đầu) và
 *     focus thử lại thành công về dòng đếm giữ nguyên (r26).
 * (2) Label in Name khi bận (WCAG 2.5.3): nút gửi hiện "Tìm hồ
 *     sơ"/"Tìm nhân viên" nhưng lúc tải chữ đổi thành "Đang xử
 *     lý…" trơ, mất ngữ cảnh đang tìm gì (mẫu SsoAdminGrids
 *     r37). Tên truy cập bắt đầu bằng đúng chữ đang hiện rồi
 *     mới tới ngữ cảnh; chữ nhìn thấy giữ nguyên.
 * (3) PatientSearch: khoảng ngày ngược đã aria-invalid/
 *     describedby (r11) nhưng bấm Tìm vẫn gửi yêu cầu chắc chắn
 *     bị máy chủ trả 400 và focus ở lại nút gửi — người dùng
 *     bàn phím/trình đọc màn hình không được đưa về ô sai đầu
 *     tiên. Chặn gửi khi khoảng ngày ngược, chuyển focus về ô
 *     Từ ngày; đoạn mô tả lỗi luôn mounted (sr-only khi hợp lệ)
 *     để aria-describedby không trỏ tới id vắng mặt. Hai ô ngày
 *     bổ sung autoComplete="off" như các ô còn lại (WCAG 1.3.5,
 *     name đã có từ trước).
 *
 * Không đổi endpoint/payload/điều kiện lọc, không disabled gốc,
 * aria-disabled/aria-busy giữ nguyên, không login thật.
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — không nhận đã kiểm bằng screen reader, không giả PASS;
 * test chỉ khóa cấu trúc ARIA/tên truy cập/focus trong mã.
 * Residual: dòng "hồ sơ đang chọn thuộc lần tìm trước"
 * role="status" trong section hồ sơ đang chọn vẫn mount có
 * điều kiện theo section; khối lỗi ErrorState dùng chung
 * (packages/ui-web, ngoài phạm vi app) vẫn như r36–r39 đã ghi.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const patient = read('src/components/PatientSearch.tsx');
const staff = read('src/components/StaffByDuty.tsx');

describe('MRQC r41 S3 a11y — PatientSearch vùng sống luôn mounted', () => {
  it('khối lỗi luôn mounted, trống sr-only, nút Thử lại ngoài vùng alert', () => {
    expect(patient).not.toMatch(/\{error \? \(\s*<div className="mt-4 flex/);
    expect(patient).toContain(
      "className={error ? 'mt-4 flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}",
    );
    expect(patient).toContain('<span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">');
    expect(patient).toContain(
      "{error ? `${error} Danh sách trống ở đây không có nghĩa là không có hồ sơ nào.` : ''}",
    );
    expect(patient).toContain(
      'aria-label="Thử lại tìm hồ sơ" aria-disabled={loading || undefined} aria-busy={loading || undefined}',
    );
    expect(patient).not.toMatch(/setLoading\(true\);\s*setError\(null\);/);
  });

  it('dòng đếm kết quả luôn mounted, chưa tải/lỗi thì sr-only trống', () => {
    expect(patient).not.toMatch(/\{loadedFilters !== null && !error \? \(\s*<p ref=\{resultCountRef\}/);
    expect(patient).toContain(
      "<p ref={resultCountRef} tabIndex={-1} className={loadedFilters !== null && !error ? 'mt-4 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role=\"status\">",
    );
    expect(patient).toContain('Số hồ sơ trong dữ liệu trả về cho điều kiện đã tìm: {rows.length}');
    expect(patient).toContain('requestAnimationFrame(() => resultCountRef.current?.focus());');
  });
});

describe('MRQC r41 S3 a11y — StaffByDuty vùng sống luôn mounted', () => {
  it('khối lỗi luôn mounted, trống sr-only, nút Thử lại ngoài vùng alert', () => {
    expect(staff).not.toMatch(/\{error \? \(\s*<div className="mt-4 flex/);
    expect(staff).toContain(
      "className={error ? 'mt-4 flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}",
    );
    expect(staff).toContain('<span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">');
    expect(staff).toContain(
      "{error ? `${error} Danh sách trống ở đây không có nghĩa là không có nhân viên nào.` : ''}",
    );
    expect(staff).toContain(
      'aria-label="Thử lại tải danh sách nhân viên" aria-disabled={loading || undefined} aria-busy={loading || undefined}',
    );
    expect(staff).not.toMatch(/setLoading\(true\);\s*setError\(null\);/);
  });

  it('dòng đếm kết quả luôn mounted, chưa tìm/lỗi thì sr-only trống', () => {
    expect(staff).not.toMatch(/\{loadedFor !== null && !error \? \(\s*<p ref=\{resultCountRef\}/);
    expect(staff).toContain(
      "<p ref={resultCountRef} tabIndex={-1} className={loadedFor !== null && !error ? 'mt-4 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role=\"status\">",
    );
    expect(staff).toContain('Số nhân viên trong dữ liệu trả về cho điều kiện đã tìm: {rows.length}');
    expect(staff).toContain('requestAnimationFrame(() => resultCountRef.current?.focus());');
  });
});

describe('MRQC r41 S3 a11y — tên nút gửi khi bận giữ ngữ cảnh (Label in Name)', () => {
  it('PatientSearch: tên truy cập bắt đầu bằng chữ đang hiện', () => {
    expect(patient).toContain("aria-label={loading ? 'Đang xử lý… tìm hồ sơ' : 'Tìm hồ sơ'}");
    expect(patient).toContain("{loading ? 'Đang xử lý…' : 'Tìm hồ sơ'}");
  });

  it('StaffByDuty: tên truy cập bắt đầu bằng chữ đang hiện', () => {
    expect(staff).toContain("aria-label={loading ? 'Đang xử lý… tìm nhân viên' : 'Tìm nhân viên'}");
    expect(staff).toContain("{loading ? 'Đang xử lý…' : 'Tìm nhân viên'}");
  });
});

describe('MRQC r41 S3 a11y — PatientSearch khoảng ngày ngược về ô sai đầu tiên', () => {
  it('bấm Tìm khi khoảng ngày ngược thì focus ô Từ ngày, không gửi yêu cầu', () => {
    expect(patient).toContain('const fromDateRef = useRef<HTMLInputElement | null>(null);');
    expect(patient).toContain('ref={fromDateRef}');
    expect(patient).toMatch(
      /if \(dateRangeInvalid\) \{\s*fromDateRef\.current\?\.focus\(\);\s*return;\s*\}/,
    );
  });

  it('đoạn mô tả lỗi khoảng ngày luôn mounted, hợp lệ thì sr-only trống', () => {
    expect(patient).not.toMatch(/\{dateRangeInvalid \? \(\s*<p id="mrqc-patient-date-range-error"/);
    expect(patient).toContain(
      '<p id="mrqc-patient-date-range-error" className={dateRangeInvalid ? \'text-sm text-red-700\' : \'sr-only\'}>',
    );
    expect(patient).toContain(
      "{dateRangeInvalid ? 'Từ ngày phải trước hoặc bằng Đến ngày — sửa khoảng ngày rồi bấm Tìm hồ sơ.' : ''}",
    );
  });

  it('hai ô ngày có name + autoComplete="off" như các ô còn lại', () => {
    expect(patient).toMatch(/name="ksrq"\s*\n\s*autoComplete="off"/);
    expect(patient).toMatch(/name="jsrq"\s*\n\s*autoComplete="off"/);
    expect(patient.match(/autoComplete="off"/g)).toHaveLength(4);
  });
});
