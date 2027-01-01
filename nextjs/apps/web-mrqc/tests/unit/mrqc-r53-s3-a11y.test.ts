import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 53 — S3 tiếp cận (a11y), nền V2.2 2885f269f, phạm vi
 * DUY NHẤT PatientSearch + StaffByDuty + SysConfigClient + test
 * này. Không chạm ChamDiem/HangMuc/DonXin/Shell/CSS/docs/lib
 * (nút nhóm menu Shell đã bỏ aria-haspopup ở vòng 52 theo mẫu
 * disclosure — không khôi phục, khóa hồi quy bên dưới). Không
 * HO71, không secret dạng thật, không đổi endpoint/payload/logic
 * nghiệp vụ, không disabled gốc.
 *
 * Khuyết thật còn sót:
 * (1) Label-in-Name khi bận — nút Thử lại của cả 3 component:
 *     nút gửi đã đổi chữ hiện + tên truy cập sang "Đang xử lý…"
 *     (vòng 49/51) nhưng nút Thử lại đang được focus suốt lúc
 *     thử lại vẫn hiện "Thử lại" và tên truy cập vẫn "Thử lại …"
 *     kèm aria-disabled — nhìn như còn bấm được, tên không nói
 *     đang bận (chỉ aria-busy cho trình đọc, mờ opacity cho
 *     mắt). Sửa cùng mẫu nút gửi: chữ hiện "Đang xử lý…" và
 *     aria-label bắt đầu đúng chữ đó + ngữ cảnh thử lại; rảnh
 *     giữ nguyên chữ/tên cũ. Nút vẫn mounted + focus được
 *     (aria-disabled, không disabled gốc) nên focus không rơi
 *     về body, thành công vẫn chuyển focus tới dòng đếm.
 * (2) Vùng sống PatientSearch: (a) đoạn lỗi khoảng ngày
 *     id="mrqc-patient-date-range-error" luôn mounted nhưng
 *     không role — chữ lỗi nạp vào khi đang focus ở ô Đến ngày
 *     thì im lặng, aria-describedby chỉ được đọc khi focus lại
 *     (mẫu SysConfig: đích describedby mang role="alert").
 *     Thêm role="alert". (b) dòng status "hồ sơ đang chọn
 *     thuộc lần tìm trước" vòng 47 chỉ luôn mounted TRONG khối
 *     {selected && zyh} — khối tháo khi tải lỗi rồi lắp lại kèm
 *     sẵn chữ cảnh báo (thử lại thành công trong khi bộ lọc đã
 *     đổi) thì vùng sống mount kèm nội dung, không thông báo
 *     tin cậy. Đưa dòng status ra ngoài khối điều kiện, luôn
 *     mounted, chỉ hiện chữ khi có hồ sơ chọn + bộ lọc đã đổi.
 * (3) name/autoComplete SysConfigClient: ô Giá trị mới đã có
 *     name + autoComplete="off" nhưng thiếu
 *     autoCapitalize="none"/autoCorrect="off"/spellCheck={false}
 *     như ô Mã cấu hình ngay cạnh — giá trị cấu hình thường là
 *     đường dẫn/JSON/mã, bàn phím di động tự viết hoa/tự sửa có
 *     thể lặng lẽ làm sai giá trị trước khi lưu.
 *
 * Kiểm còn lại trong phạm vi: vùng sống alert/status còn lại
 * của 3 component đã luôn mounted trống sr-only, nút gửi
 * Label-in-Name khi bận đúng, mọi ô nhập/chọn có name +
 * autoComplete="off", thử lại thành công chuyển focus khỏi nút
 * sắp tháo — khóa hồi quy bên dưới, không sửa thêm.
 *
 * Assertion cũ parent cần cập nhật khi merge:
 * - mrqc-r11-s3-a11y + mrqc-r26-s3-a11y + mrqc-r41-s3-a11y khóa
 *   nguyên văn 'aria-label="Thử lại tìm hồ sơ"' /
 *   'aria-label="Thử lại tải danh sách nhân viên"' (r26/r41 kèm
 *   ' aria-disabled={loading || undefined} aria-busy=…') — nay
 *   aria-label điều kiện theo loading, nhánh rảnh giữ nguyên
 *   chữ đó. mrqc-r12-s3-a11y + r26 + r41 + mrqc-r46-s3-a11y
 *   khóa tương tự 'aria-label="Thử lại tải danh sách cấu hình"'.
 * - dot1576-mrqc-residual khóa
 *   'onClick={() => void load(requestedFilters ?? filters)}>Thử lại</button>'
 *   và '…load(requestedFor ?? { dutyCode, keyword })}>Thử lại</button>';
 *   dot1550/dot1608 khóa
 *   'onClick={() => void load(requestedKeyword)}>Thử lại</button>'
 *   — nay chữ hiện điều kiện {loading ? 'Đang xử lý…' : 'Thử lại'}
 *   nên hậu tố '>Thử lại</button>' không còn.
 * - mrqc-r41-s3-a11y khóa nguyên văn thẻ p lỗi khoảng ngày
 *   '<p id="mrqc-patient-date-range-error" className={…}>' —
 *   nay có role="alert" chen giữa id và className.
 * - mrqc-r47-s3-a11y khóa
 *   "<p className={filtersChanged ? 'mt-1 text-sm text-amber-800' : 'sr-only'} role=\"status\">"
 *   + "{filtersChanged ? 'Hồ sơ đang chọn thuộc lần tìm trước; …' : ''}"
 *   — nay dòng status nằm ngoài khối hồ sơ đang chọn, điều
 *   kiện selected && zyh && filtersChanged, lớp mt-4.
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — residual, không nhận đã kiểm bằng screen reader, không
 * giả PASS; test chỉ khóa cấu trúc ARIA/vùng sống/tên truy cập
 * trong mã. Không login thật, không ghi dữ liệu thật.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const patient = read('src/components/PatientSearch.tsx');
const staff = read('src/components/StaffByDuty.tsx');
const sysConfig = read('src/components/SysConfigClient.tsx');
const shell = read('src/components/Shell.tsx');

describe('MRQC r53 S3 a11y — nút Thử lại Label-in-Name khi bận (3 component)', () => {
  it('PatientSearch: đang thử lại hiện "Đang xử lý…" và tên truy cập bắt đầu đúng chữ đó', () => {
    expect(patient).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tìm hồ sơ' : 'Thử lại tìm hồ sơ'}",
    );
    expect(patient).toContain("{loading ? 'Đang xử lý…' : 'Thử lại'}</button>");
    expect(patient).not.toContain('aria-label="Thử lại tìm hồ sơ"');
  });

  it('StaffByDuty: đang thử lại hiện "Đang xử lý…" và tên truy cập bắt đầu đúng chữ đó', () => {
    expect(staff).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tải danh sách nhân viên' : 'Thử lại tải danh sách nhân viên'}",
    );
    expect(staff).toContain("{loading ? 'Đang xử lý…' : 'Thử lại'}</button>");
    expect(staff).not.toContain('aria-label="Thử lại tải danh sách nhân viên"');
  });

  it('SysConfigClient: đang thử lại hiện "Đang xử lý…" và tên truy cập bắt đầu đúng chữ đó', () => {
    expect(sysConfig).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tải danh sách cấu hình' : 'Thử lại tải danh sách cấu hình'}",
    );
    expect(sysConfig).toContain("{loading ? 'Đang xử lý…' : 'Thử lại'}</button>");
    expect(sysConfig).not.toContain('aria-label="Thử lại tải danh sách cấu hình"');
  });

  it('nút Thử lại vẫn aria-disabled/aria-busy, không disabled gốc, focus không rơi body', () => {
    for (const src of [patient, staff, sysConfig]) {
      expect(src).toContain('aria-disabled={loading || undefined} aria-busy={loading || undefined}');
      expect(src).not.toMatch(/(?<!aria-)disabled=\{/);
      expect(src).toContain('if (document.activeElement === loadRetryRef.current)');
      expect(src).toContain('requestAnimationFrame(() => resultCountRef.current?.focus())');
    }
  });
});

describe('MRQC r53 S3 a11y — PatientSearch vùng sống luôn mounted', () => {
  it('đoạn lỗi khoảng ngày mang role="alert", luôn mounted trống sr-only khi hợp lệ', () => {
    expect(patient).toContain(
      '<p id="mrqc-patient-date-range-error" role="alert" className={dateRangeInvalid ? \'text-sm text-red-700\' : \'sr-only\'}>',
    );
    expect(patient).toContain(
      "aria-describedby={dateRangeInvalid ? 'mrqc-patient-date-range-error' : undefined}",
    );
  });

  it('status hồ sơ thuộc lần tìm trước nằm ngoài khối {selected && zyh}, luôn mounted', () => {
    const statusAt = patient.indexOf(
      "<p className={selected && zyh && filtersChanged ? 'mt-4 text-sm text-amber-800' : 'sr-only'} role=\"status\">",
    );
    expect(statusAt).toBeGreaterThan(-1);
    expect(patient).toContain(
      "{selected && zyh && filtersChanged ? 'Hồ sơ đang chọn thuộc lần tìm trước; bộ lọc đã thay đổi nhưng chưa được tìm lại.' : ''}",
    );
    // Vùng sống phải đứng trước (ngoài) khối điều kiện hồ sơ đang chọn.
    expect(statusAt).toBeLessThan(patient.indexOf('{selected && zyh ? ('));
    expect(patient).not.toContain(
      "<p className={filtersChanged ? 'mt-1 text-sm text-amber-800' : 'sr-only'} role=\"status\">",
    );
  });
});

describe('MRQC r53 S3 a11y — SysConfigClient ô Giá trị chống tự sửa', () => {
  it('ô Giá trị mới có autoCapitalize/autoCorrect/spellCheck như ô Mã, giữ name/autoComplete', () => {
    expect(sysConfig).toContain(
      'name="value" autoComplete="off" enterKeyHint="done" autoCapitalize="none" autoCorrect="off" spellCheck={false}',
    );
    expect(sysConfig).toContain(
      'name="code" autoComplete="off" enterKeyHint="done" autoCapitalize="none" autoCorrect="off" spellCheck={false}',
    );
  });
});

describe('MRQC r53 S3 a11y — hồi quy phạm vi đã đúng giữ nguyên', () => {
  it('nút gửi Label-in-Name khi bận + vùng sống alert/status luôn mounted', () => {
    expect(patient).toContain("aria-label={loading ? 'Đang xử lý… tìm hồ sơ' : 'Tìm hồ sơ'}");
    expect(staff).toContain("aria-label={loading ? 'Đang xử lý… tìm nhân viên' : 'Tìm nhân viên'}");
    expect(sysConfig).toContain("aria-label={loading ? 'Đang tải… danh sách cấu hình' : undefined}");
    expect(sysConfig).toContain("aria-label={busy ? 'Đang lưu… cấu hình' : undefined}");
    for (const src of [patient, staff, sysConfig]) {
      expect(src).toContain('role="alert"');
      expect(src).toContain('role="status"');
      expect(src).toContain("'sr-only'");
    }
  });

  it('mọi ô nhập/chọn có name + autoComplete="off" (đếm khớp từng file)', () => {
    const counts: [string, number][] = [
      [patient, 4],
      [staff, 2],
      [sysConfig, 3],
    ];
    for (const [src, n] of counts) {
      expect(src.match(/autoComplete="off"/g)).toHaveLength(n);
      expect(src.match(/\bname=(?:"|\{`)/g)?.length ?? 0).toBeGreaterThanOrEqual(n);
    }
  });

  it('Shell không khôi phục aria-haspopup (vòng 52, mẫu disclosure)', () => {
    expect(shell).not.toContain('aria-haspopup');
    expect(shell).toContain('aria-expanded={open}');
  });
});
