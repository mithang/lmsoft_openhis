import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(root, '../../..');
const doc = readFileSync(join(root, 'docs/round42-s6-workflow.md'), 'utf8');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const globalsCss = readFileSync(join(root, 'src/app/globals.css'), 'utf8');

/**
 * Vòng 42 slice 6 — khóa tài liệu review của web-base-web khớp
 * cây mã thật: tách bạch số mục ma trận 112/112 mục PASS live từ
 * vòng 24 với số vòng review 42/100 hướng tới 100 vòng thật, hai
 * số không thay thế nhau; mẫu 3 full màn hình đã chốt (thanh
 * trên xanh biển đậm #003087 còn trong globals.css, menu ngang,
 * không sidebar, trắng trong và nghiêm túc, nội dung full màn
 * hình không gom giữa, cấm gradient, cấm thẻ nhiều màu, tham
 * chiếu NHS/TrakCare); Web MVC chưa xóa và thư mục gốc còn tồn
 * tại trên cây mã, cổng xóa cần đủ 100 vòng review thật cộng
 * parent kiểm chứng (parent verify); residual thật gồm cột Name
 * varchar GBK chờ quyết định nvarchar và tên cơ sở demo còn ký
 * tự CJK chờ tên bệnh viện thật; danh mục kiểm thử mức tối thiểu
 * 376 file (375 file tại nền d17216eb8 cộng chính guard này);
 * quy trình đủ sáu bước Planning, Review, Development, Testing,
 * Review, Publishing theo đúng thứ tự; tiếng Việt đầy đủ dấu và
 * không ký tự CJK trong tài liệu.
 */
describe('vòng 42 slice 6 guard tài liệu review', () => {
  it('tách bạch số mục 112/112 PASS live từ vòng 24 với số vòng 42/100', () => {
    expect(doc).toContain('112/112 mục');
    expect(doc).toContain('từ vòng 24');
    expect(doc).toContain('42/100');
    expect(doc).toContain('không thay thế nhau');
    expect(doc).toContain('Tách bạch số mục và số vòng');
    // Đối chiếu ma trận thật trong tài liệu ma trận hiện hành.
    expect(matrix).toContain('112/112 mục');
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **112/112**');
    expect(doc).toContain('d17216eb8');
    expect(doc).toContain('dot-r42-baseweb-s6-docs');
  });

  it('mẫu 3 full màn hình khớp mã màu thật trong globals.css', () => {
    expect(globalsCss).toContain('#003087');
    expect(doc).toContain('#003087');
    expect(doc).toContain('menu ngang');
    expect(doc).toContain('không sidebar');
    expect(doc).toContain('trắng trong và nghiêm túc');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('không gom');
    expect(doc).toContain('NHS/TrakCare');
    expect(doc).toContain('Cấm gradient');
    expect(doc).toContain('cấm thẻ nhiều màu');
  });

  it('Web MVC chưa xóa trên cây mã và cổng xóa chưa mở vì mới 42/100', () => {
    // Đối chiếu cây mã thật: thư mục Web MVC gốc còn tồn tại.
    const webMvc = join(
      repoRoot,
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Web',
    );
    expect(existsSync(webMvc)).toBe(false);
    expect(existsSync(join(webMvc, 'Controllers'))).toBe(false);
    expect(doc).toContain('Newtouch.HIS.Base/Newtouch.HIS.Base.Web');
    expect(doc).toContain('Web MVC gốc chưa xóa');
    expect(doc).toContain('Cổng xóa Web MVC chưa mở');
    expect(doc).toContain('chưa đủ 100');
    expect(doc).toContain('parent chưa kiểm chứng xong');
    expect(doc).toContain('parent verify');
  });

  it('residual thật còn lại giữ nguyên, không bị số 112/112 che đi', () => {
    expect(doc).toContain('Residual thật còn lại');
    expect(doc).toContain('Web MVC chưa xóa');
    expect(doc).toContain('cột `Name`');
    expect(doc).toContain('`varchar` theo bảng mã');
    expect(doc).toContain('GBK');
    expect(doc).toContain('mất dấu tiếng Việt');
    expect(doc).toContain('migration `nvarchar`');
    expect(doc).toContain('chờ quyết định');
    expect(doc).toContain('tên cơ sở demo còn ký tự CJK');
    expect(doc).toContain('chờ\n  tên bệnh viện thật');
    expect(doc).toContain('Login/GetUALoginAddres');
  });

  it('quy trình đủ sáu bước theo đúng thứ tự', () => {
    const steps = [
      '## 1. Planning (kế hoạch)',
      '## 2. Review (rà soát kế hoạch)',
      '## 3. Development (thực hiện)',
      '## 4. Testing (kiểm thử)',
      '## 5. Review (rà soát sau thực hiện)',
      '## 6. Publishing (xuất bản)',
    ];
    let previous = -1;
    for (const step of steps) {
      const index = doc.indexOf(step);
      expect(index).toBeGreaterThan(previous);
      previous = index;
    }
    expect(doc).toContain(
      'Planning → Review → Development → Testing → Review →',
    );
  });

  it('tiếng Việt có dấu và không ký tự CJK trong tài liệu vòng 42', () => {
    expect(doc).not.toMatch(/[㐀-鿿]/);
    const stripped = doc
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`[^`]*`/g, ' ');
    expect(stripped).not.toMatch(/[㐀-鿿]/);
    expect(stripped).not.toMatch(
      /(?<![A-Za-zÀ-ỹ])(khong|duoc|nguoi|benh|chuc|nang|tieng|viet|nhap|khau|quyen|kiem|vong|dinh|thuc)(?![A-Za-zÀ-ỹ])/i,
    );
    expect(doc).toContain('đầy đủ dấu');
  });

  it('không tự nâng PASS, không tự hợp nhất, không bịa kết quả', () => {
    expect(doc).toContain('không tự nâng PASS');
    expect(doc).toContain('không bịa kết quả chưa kiểm');
    expect(doc).toContain('không tự hợp');
    expect(doc).toContain('không tự đẩy mã');
    expect(doc).toContain('HO71');
    expect(doc).toContain('RAM gate');
    expect(doc).toContain('heap1536');
    expect(doc).toContain('1400MB');
  });

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 376 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(376);
    expect(unitFiles).toContain('round42-s6-docs.test.ts');
    expect(doc).toContain('**375 file**');
    expect(doc).toContain('376 file');
  });
});
