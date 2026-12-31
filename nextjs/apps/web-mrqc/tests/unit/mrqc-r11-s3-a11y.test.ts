import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 11 — S3 tiếp cận (a11y), chỉ src/components
 * (PatientSearch/StaffByDuty/DrgGroupForm/BllxTree — tránh src/app
 * của S2), không lib/globals/docs (nền 1827640a6). Khuyết thật:
 * 1) Khoảng ngày hồ sơ ngược (Từ ngày > Đến ngày): máy chủ trả 400
 *    nhưng hai ô ngày không aria-invalid/describedby nên trình đọc
 *    màn hình không biết ô nào sai; ô từ khóa thiếu type/name/
 *    autocomplete/enterKeyHint như các ô tìm kiếm khác.
 * 2) Mất focus khi đang tải: nút Thử lại (hồ sơ/nhân viên) và nút
 *    Nhóm DRG/hàng loạt bị disabled ngay sau khi bấm (đang focus)
 *    làm focus rơi về body; đổi aria-disabled + chặn handler, giữ
 *    focus. Vùng kết quả/form thiếu aria-busy khi đang tải lại.
 * 3) BllxTree: nút xem chi tiết loại/mẫu không có trạng thái chọn
 *    (aria-pressed) theo dòng, bấm lại không đóng được; dấu +/−
 *    không aria-hidden; vùng chi tiết aria-label trùng tiêu đề
 *    thay vì aria-labelledby; ô tìm thiếu name.
 * Giữ nguyên nghiệp vụ/payload/testid, mẫu 3 một xanh #003087,
 * tiếng Việt có dấu, đích chạm 44px giữ nguyên.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED —
 * không có trong VM; test chỉ khóa cấu trúc ARIA/focus/44px, không
 * chứng minh trải nghiệm đọc màn hình thật.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const comp = (name: string) => read(`src/components/${name}`);

const patient = comp('PatientSearch.tsx');
const staff = comp('StaffByDuty.tsx');
const drg = comp('DrgGroupForm.tsx');
const bllx = comp('BllxTree.tsx');

describe('MRQC r11 S3 a11y — khoảng ngày hồ sơ + ô tìm kiếm', () => {
  it('Từ ngày > Đến ngày: cả hai ô aria-invalid + describedby tới gợi ý lỗi', () => {
    expect(patient).toContain(
      "const dateRangeInvalid = filters.ksrq !== '' && filters.jsrq !== '' && filters.ksrq > filters.jsrq;",
    );
    expect(patient.match(/aria-invalid=\{dateRangeInvalid \? true : undefined\}/g)).toHaveLength(2);
    expect(
      patient.match(/aria-describedby=\{dateRangeInvalid \? 'mrqc-patient-date-range-error' : undefined\}/g),
    ).toHaveLength(2);
    expect(patient).toContain('id="mrqc-patient-date-range-error"');
    expect(patient).toContain('Từ ngày phải trước hoặc bằng Đến ngày');
    // Không chặn gửi tại chỗ: máy chủ vẫn là nguồn phán quyết 400.
    expect(patient).toContain('void load(filters);');
  });

  it('ô tìm hồ sơ/nhân viên có name, autocomplete, enterKeyHint, type search đúng chỗ', () => {
    expect(patient).toContain('name="srz"');
    expect(patient).toContain('name="ksrq"');
    expect(patient).toContain('name="jsrq"');
    expect(patient).toContain('name="brbz"');
    expect(staff).toContain('name="dutyCode"');
    expect(staff).toContain('name="keyword"');
    for (const src of [patient, staff]) {
      expect(src).toContain('type="search"');
      expect(src).toContain('enterKeyHint="search"');
      expect(src).toContain('autoComplete="off"');
    }
    expect(bllx).toContain('name="bllx-query"');
    expect(drg).toContain('name="zyh"');
    expect(drg).toContain('autoComplete="off"');
    expect(drg).toContain('enterKeyHint="search"');
  });
});

describe('MRQC r11 S3 a11y — giữ focus khi đang tải + aria-busy', () => {
  it('nút Thử lại hồ sơ/nhân viên: aria-disabled + chặn onClick, không disabled', () => {
    expect(patient).toContain('aria-label="Thử lại tìm hồ sơ"');
    expect(patient).toContain('aria-disabled={loading || undefined}');
    expect(patient).toContain('onClick={() => { if (!loading) void load(requestedFilters ?? filters); }}');
    expect(patient).not.toContain('disabled={loading}');
    expect(staff).toContain('aria-label="Thử lại tải danh sách nhân viên"');
    expect(staff).toContain('aria-disabled={loading || undefined}');
    expect(staff).toContain(
      'onClick={() => { if (!loading) void load(requestedFor ?? { dutyCode, keyword }); }}',
    );
    expect(staff).not.toContain('disabled={loading}');
  });

  it('nút DRG một hồ sơ/hàng loạt: aria-disabled + chặn, không disabled làm mất focus', () => {
    expect(drg).toContain("aria-disabled={phase === 'loading' || undefined}");
    expect(drg).toContain("aria-disabled={batchPhase === 'loading' || undefined}");
    expect(drg).not.toContain("disabled={phase === 'loading'}");
    expect(drg).not.toContain("disabled={batchPhase === 'loading'}");
    // Chặn gửi trùng khi đang tải (Enter/bấm lại), giữ nguyên race guard.
    expect(drg).toContain("if (phase === 'loading') return;");
    expect(drg).toContain("if (batchPhase === 'loading') return;");
  });

  it('form/vùng kết quả aria-busy theo trạng thái tải', () => {
    expect(patient).toContain('aria-busy={loading}');
    expect(staff).toContain('aria-busy={loading}');
    expect(drg).toContain("aria-busy={phase === 'loading'}");
    expect(drg).toContain("aria-busy={batchPhase === 'loading'}");
  });
});

describe('MRQC r11 S3 a11y — BllxTree trạng thái chọn theo dòng', () => {
  it('nút chi tiết loại/mẫu aria-pressed theo đúng dòng đang chọn, bấm lại đóng', () => {
    expect(bllx).toContain('aria-pressed={selectedType === node.type}');
    expect(bllx.match(/aria-pressed=\{selectedTemplate === tpl\}/g)).toHaveLength(2);
    expect(bllx).toContain('setSelectedType(selectedType === node.type ? null : node.type);');
    expect(bllx.match(/setSelectedTemplate\(selectedTemplate === tpl \? null : tpl\);/g)).toHaveLength(2);
  });

  it('dấu +/− trang trí aria-hidden, chi tiết aria-labelledby tiêu đề', () => {
    expect(bllx).toContain('<span aria-hidden="true">{isOpen ?');
    expect(bllx).toContain('aria-labelledby="mrqc-bllx-detail-heading"');
    expect(bllx).toContain('id="mrqc-bllx-detail-heading"');
    expect(bllx).not.toContain('aria-label={selected.title}');
  });

  it('đích chạm 44px giữ nguyên ở nút cây/chi tiết', () => {
    expect(bllx).toContain('min-h-[44px] min-w-[44px]');
    expect(patient).toContain('min-h-[44px]');
    expect(drg).toContain('min-h-[44px]');
  });
});
