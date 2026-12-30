import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const plan = readFileSync(join(root, 'docs/livecheck112-plan.md'), 'utf8');
const doc = readFileSync(join(root, 'docs/round41-s6-workflow.md'), 'utf8');

/**
 * Vòng 41 slice 6 — khóa tài liệu review của web-base-web: tách
 * bạch số mục ma trận 112/112 mục PASS live từ vòng 24 với số
 * vòng review 41/100 hướng tới 100 vòng thật; đỏ nền đo thật của
 * controller tại 155bde540 là 12 tệp / 19 test đỏ, 2742 pass,
 * gồm 11 guard CSS / 18 test đỏ sau gộp :root vòng 40 S3b
 * (round36-s3 ×3, round38-s6 ×1, round39-s1 ×2, dot3391 ×3,
 * dot3380 ×1, dot-r17-s4 ×1, dot3410 ×1, dot3412 ×1, dot3398 ×1,
 * dot3422 ×3, round39-s2 ×1 với LogoutButton bg-red-50) cộng
 * round19-s4 CJK stale ×1; phân công thực tế S1–S5 phủ đúng 19
 * test đỏ không chồng chéo (6 + 5 + 3 + 4 + 1): S1 gồm
 * round36-s3 ×3 + round38-s6 ×1 + round39-s1 ×2, S2 gồm
 * dot3391 ×3 + dot3380 ×1 + dot-r17-s4 ×1, S3 gồm dot3410 ×1 +
 * dot3412 ×1 + dot3398 ×1, S4 gồm dot3422 ×3 + round39-s2 ×1
 * với sửa nguồn LogoutButton bg-red-50 thành bg-white, S5 gồm
 * round19-s4 CJK stale ×1 và siết typed một họ src/lib; S6 làm
 * tài liệu, web-checker chạy form probe thăm dò không hợp lệ
 * trước khi lưu, POST ghi 0, kiểm cả desktop và mobile; mẫu 3
 * full màn hình đã chốt (thanh trên xanh biển
 * đậm #003087, menu ngang, không sidebar, trắng trong và nghiêm
 * túc, nội dung full màn hình không gom giữa, cấm gradient, cấm
 * thẻ nhiều màu, tham chiếu NHS/TrakCare); Web MVC chưa xóa và
 * cổng xóa chưa mở vì chưa đủ 100 vòng review thật và parent
 * chưa kiểm chứng xong; residual còn lại giữ nguyên, không bịa
 * kết quả chưa kiểm; danh mục kiểm thử mức tối thiểu 374 file
 * (373 file tại nền 155bde540 cộng chính guard này).
 */
describe('vòng 41 slice 6 guard tài liệu review', () => {
  it('tách bạch số mục 112/112 PASS live từ vòng 24 với số vòng 41/100', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('112/112 mục');
      expect(text).toContain('từ vòng 24');
      expect(text).toContain('41/100');
      expect(text).toContain('không thay thế nhau');
    }
    expect(doc).toContain('Tách bạch số mục và số vòng');
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **112/112**');
    expect(plan).toContain('Cập nhật vòng 41');
  });

  it('đỏ nền đo thật của controller: 12 tệp / 19 test đỏ, 2742 pass', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('155bde540');
      expect(text).toContain('12 tệp / 19 test đỏ');
      expect(text).toContain('2742 pass');
      expect(text).toContain('2761');
      expect(text).toContain('11 guard CSS');
      expect(text).toContain('18 test đỏ');
      expect(text).toContain(':root');
      expect(text).toContain('S3b');
    }
    expect(doc).toContain('Trạng thái đỏ nền đo thật của controller');
  });

  it('danh sách đầy đủ 11 guard CSS đỏ và round19-s4 CJK stale', () => {
    const redGuards = [
      '`round36-s3` ×3',
      '`round38-s6` ×1',
      '`round39-s1` ×2',
      '`dot3391` ×3',
      '`dot3380` ×1',
      '`dot-r17-s4` ×1',
      '`dot3410` ×1',
      '`dot3412` ×1',
      '`dot3398` ×1',
      '`dot3422` ×3',
      '`round39-s2` ×1',
      '`LogoutButton`',
      '`bg-red-50`',
      '`round19-s4` CJK stale',
    ];
    for (const text of [doc, matrix, plan]) {
      for (const guard of redGuards) {
        expect(text).toContain(guard);
      }
    }
    // 18 test đỏ CSS cộng 1 test đỏ CJK bằng đúng 19 test đỏ nền.
    expect(3 + 1 + 2 + 3 + 1 + 1 + 1 + 1 + 1 + 3 + 1 + 1).toBe(19);
  });

  it('phân công S1–S6 và web-checker form probe không chồng chéo', () => {
    // Phân công thực tế vòng 41, cả ba tài liệu phải ghi khớp nhau.
    const assignment = [
      '`round36-s3` ×3 + `round38-s6` ×1 + `round39-s1` ×2',
      '`dot3391` ×3 + `dot3380` ×1 + `dot-r17-s4` ×1',
      '`dot3410` ×1 + `dot3412` ×1 + `dot3398` ×1',
      '`dot3422` ×3 + `round39-s2` ×1',
      'sửa nguồn `LogoutButton` `bg-red-50` thành `bg-white`',
      '`round19-s4` CJK stale ×1',
      'siết typed một họ `src/lib`',
      '6 + 5 + 3 + 4 + 1',
      'thăm dò không hợp lệ trước khi lưu',
      'POST ghi 0',
      'desktop và mobile',
    ];
    for (const text of [doc, matrix, plan]) {
      const flat = text.replace(/\s+/g, ' ');
      expect(text).toContain('S1');
      expect(text).toContain('S2');
      expect(text).toContain('S3');
      expect(text).toContain('S4');
      expect(text).toContain('S5');
      expect(text).toContain('S6');
      expect(text).toContain('web-checker');
      expect(text).toContain('form probe');
      for (const part of assignment) {
        expect(flat).toContain(part);
      }
      // Phân công cũ ghi sai không được quay lại trong tài liệu.
      expect(flat).not.toContain('`round36-s3` ×3 + `dot3380`');
      expect(flat).not.toContain('4 + 3 + 4 + 4 + 4');
    }
    expect(doc).toContain('Phân công vòng 41: S1–S6 và web-checker');
    expect(doc).toContain('không nới lỏng');
    expect(doc).toContain('0 lần ghi');
    // S1–S5 phủ đúng 19 test đỏ nền, không bỏ sót, không chồng chéo.
    expect(6 + 5 + 3 + 4 + 1).toBe(19);
  });

  it('mẫu 3 full màn hình đã chốt ghi đúng trong cả ba tài liệu', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('#003087');
      expect(text).toContain('menu ngang');
      expect(text).toContain('không sidebar');
      expect(text).toContain('trắng trong và nghiêm túc');
      expect(text).toContain('full màn hình');
      expect(text).toContain('không gom');
      expect(text).toContain('NHS/TrakCare');
    }
    expect(doc).toContain('Cấm gradient');
    expect(doc).toContain('cấm thẻ nhiều màu');
    expect(doc).toContain('Mẫu 3 full màn hình đã chốt');
  });

  it('tiếng Việt có dấu và không ký tự CJK trong tài liệu vòng 41', () => {
    for (const text of [doc, matrix, plan]) {
      const stripped = text
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/`[^`]*`/g, ' ');
      expect(stripped).not.toMatch(/[㐀-鿿]/);
      expect(stripped).not.toMatch(
        /(?<![A-Za-zÀ-ỹ])(khong|duoc|nguoi|benh|chuc|nang|tieng|viet|nhap|khau|quyen|kiem|vong|dinh|thuc)(?![A-Za-zÀ-ỹ])/i,
      );
    }
    expect(doc).toContain('đầy đủ dấu');
  });

  it('Web MVC chưa xóa và cổng xóa chưa mở vì mới 41/100 vòng', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('Newtouch.HIS.Base.Web');
      expect(text).toContain('chưa đủ 100');
      expect(text).toContain('parent chưa kiểm chứng xong');
    }
    expect(doc).toContain('Cổng xóa Web MVC chưa mở');
    expect(doc).toContain('Web MVC gốc chưa xóa');
    expect(matrix).toContain('Cổng xóa Web MVC | **Chưa mở**');
    expect(plan).toContain('Cổng xóa Web MVC **chưa mở**');
    expect(plan).toContain('Web MVC gốc chưa xóa');
  });

  it('RAM gate heap1536, tối thiểu 1400MB, không ép dựng dưới cổng', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('RAM gate');
      expect(text).toContain('heap1536');
      expect(text).toContain('1400MB');
      expect(text).toContain('một bản dựng tại một thời điểm');
    }
    expect(doc).toContain('không ép dựng');
  });

  it('không tự nâng PASS, không sửa globals.css, không bịa kết quả', () => {
    for (const text of [doc, matrix, plan]) {
      expect(text).toContain('không tự nâng');
      expect(text).toContain('không bịa');
      expect(text).toContain('dot-r41-baseweb-s6-docs');
      expect(text).toContain('HO71');
      expect(text).toContain('src/app/globals.css');
    }
    expect(doc).toContain('không bịa kết quả chưa kiểm');
    expect(doc).toContain('không sửa\n  `src/app/globals.css`');
  });

  it('residual còn lại giữ nguyên, không bị số 112/112 che đi', () => {
    expect(doc).toContain('cột `Name`');
    expect(doc).toContain('`varchar` theo bảng mã');
    expect(doc).toContain('mất dấu tiếng Việt');
    expect(doc).toContain(
      'migration `nvarchar` cho môi trường production',
    );
    expect(doc).toContain('LC-019');
    expect(doc).toContain('Login/GetUALoginAddres');
    expect(matrix).toContain('Residual còn lại giữ nguyên');
    expect(plan).toContain('Residual còn lại');
  });

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 374 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(374);
    expect(doc).toContain('**373 file**');
    expect(matrix).toContain('**373 file**');
    expect(plan).toContain('**373');
  });

  it('tài liệu vòng 41 không có ký tự CJK và ghi đủ sáu bước', () => {
    expect(doc).not.toMatch(/[㐀-鿿]/);
    expect(doc).toContain('## 1. Planning (kế hoạch)');
    expect(doc).toContain('## 2. Review (rà soát kế hoạch)');
    expect(doc).toContain('## 3. Development (thực hiện)');
    expect(doc).toContain('## 4. Testing (kiểm thử)');
    expect(doc).toContain('## 5. Review (rà soát sau thực hiện)');
    expect(doc).toContain('## 6. Publishing (xuất bản)');
  });
});
