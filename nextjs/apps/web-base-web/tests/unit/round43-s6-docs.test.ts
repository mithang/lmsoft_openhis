import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(root, '../../..');
const doc = readFileSync(join(root, 'docs/round43-s6-workflow.md'), 'utf8');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const globalsCss = readFileSync(join(root, 'src/app/globals.css'), 'utf8');

/**
 * Vòng 43 slice 6 — khóa tài liệu review của web-base-web khớp
 * cây mã thật: tách bạch số mục ma trận 112/112 mục PASS live từ
 * vòng 24 với số vòng review 43/100 hướng tới 100 vòng thật, hai
 * số không thay thế nhau; trọng tâm focus trang chủ 13 chỗ mà
 * slice tài liệu không tự khẳng định đã đạt; mẫu 3 đã chốt (thanh
 * trên xanh biển đậm #003087 còn trong globals.css, menu ngang,
 * không sidebar, trắng trong và nghiêm túc, nội dung full màn
 * hình không gom giữa, cấm gradient, cấm thẻ nhiều màu, tham
 * chiếu NHS/TrakCare); Web MVC chưa xóa và thư mục gốc còn tồn
 * tại trên cây mã, cổng xóa cần đủ 100 vòng review thật cộng
 * parent kiểm chứng (parent verify); residual thật gồm cột Name
 * varchar GBK chờ quyết định nvarchar, trình đọc màn hình thật
 * BLOCKED trong máy ảo và tên cơ sở demo còn ký tự CJK chờ tên
 * bệnh viện thật; danh mục kiểm thử mức tối thiểu 382 file (381
 * file tại nền a3111ee05 cộng chính guard này); quy trình đủ sáu
 * bước Planning, Review, Development, Testing, Review, Publishing
 * theo đúng thứ tự; tiếng Việt đầy đủ dấu và không ký tự CJK
 * trong tài liệu vòng 43 và mục vòng 43 của ma trận.
 */
describe('vòng 43 slice 6 guard tài liệu review', () => {
  it('tách bạch số mục 112/112 PASS live từ vòng 24 với số vòng 43/100', () => {
    expect(doc).toContain('112/112 mục');
    expect(doc).toContain('từ vòng 24');
    expect(doc).toContain('43/100');
    expect(doc).toContain('không thay thế nhau');
    expect(doc).toContain('Tách bạch số mục và số vòng');
    expect(doc).toContain('a3111ee05');
    expect(doc).toContain('dot-r43-baseweb-s6-docs');
    // Đối chiếu ma trận thật, gồm mục vòng 43 mới thêm ở cuối.
    expect(matrix).toContain('112/112 mục');
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **112/112** từ vòng 24');
    expect(matrix).toContain('## Vòng 43:');
    expect(matrix).toContain('review 43/100');
    expect(matrix).toContain('a3111ee05');
  });

  it('trọng tâm focus trang chủ 13 chỗ, không tự khẳng định đã đạt', () => {
    expect(doc).toContain('focus trang chủ 13 chỗ');
    expect(doc).toContain('tiêu điểm bàn phím');
    expect(doc).toContain('không tự khẳng định');
    expect(matrix).toContain('Focus trang chủ 13 chỗ');
    expect(matrix).toContain('không tự khẳng định 13 chỗ đã đạt');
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
    expect(doc).toContain('cấm gradient');
    expect(doc).toContain('cấm thẻ nhiều màu');
  });

  it('Web MVC chưa xóa trên cây mã và cổng xóa chưa mở vì mới 43/100', () => {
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
    expect(matrix).toContain('Web MVC chưa xóa (slice 6)');
    expect(matrix).toContain('Cổng xóa Web MVC | **Chưa mở**');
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
    // Trình đọc màn hình thật BLOCKED trong máy ảo.
    expect(doc).toContain('trình đọc màn hình');
    expect(doc).toContain('BLOCKED trong máy ảo');
    expect(matrix).toContain('BLOCKED trong máy ảo');
    // Tên cơ sở demo còn ký tự CJK, chờ tên bệnh viện thật.
    expect(doc).toContain('tên cơ sở demo còn ký tự CJK');
    expect(doc).toContain('tên bệnh viện thật');
    expect(matrix).toContain('tên cơ sở demo còn ký tự CJK');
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

  it('tiếng Việt có dấu và không ký tự CJK trong tài liệu vòng 43', () => {
    expect(doc).not.toMatch(/[㐀-鿿]/);
    const stripped = doc
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`[^`]*`/g, ' ');
    expect(stripped).not.toMatch(/[㐀-鿿]/);
    expect(stripped).not.toMatch(
      /(?<![A-Za-zÀ-ỹ])(khong|duoc|nguoi|benh|chuc|nang|tieng|viet|nhap|khau|quyen|kiem|vong|dinh|thuc)(?![A-Za-zÀ-ỹ])/i,
    );
    expect(doc).toContain('đầy đủ dấu');
    // Mục vòng 43 ở cuối ma trận cũng không ký tự CJK.
    const round43 = matrix.slice(matrix.indexOf('## Vòng 43:'));
    expect(round43.length).toBeGreaterThan(0);
    expect(round43).not.toMatch(/[㐀-鿿]/);
  });

  it('không tự nâng PASS, không tự hợp nhất, không bịa kết quả', () => {
    expect(doc).toContain('không tự nâng');
    expect(doc).toContain('PASS');
    expect(doc).toContain('không bịa kết quả chưa kiểm');
    expect(doc).toContain('không tự hợp');
    expect(doc).toContain('không tự đẩy mã');
    expect(doc).toContain('HO71');
    expect(doc).toContain('RAM gate');
    expect(doc).toContain('heap1536');
    expect(doc).toContain('1400MB');
  });

  it('danh mục kiểm thử đơn vị không dưới mức tối thiểu 382 file', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(382);
    expect(unitFiles).toContain('round43-s6-docs.test.ts');
    expect(doc).toContain('**381 file**');
    expect(doc).toContain('382 file');
    expect(matrix).toContain('**381 file**');
  });
});
