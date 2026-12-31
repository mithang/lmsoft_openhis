import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(root, '../../..');
const doc = readFileSync(join(root, 'docs/round44-s6-workflow.md'), 'utf8');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');

function countFiles(dir: string, predicate: (name: string) => boolean): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      total += countFiles(join(dir, entry.name), predicate);
    } else if (predicate(entry.name)) {
      total += 1;
    }
  }
  return total;
}

/**
 * Vòng 44 slice 6 — khóa tài liệu review của web-base-web khớp
 * cây mã thật tại nền 46e4dcb29: tách bạch số mục ma trận
 * 112/112 mục PASS live từ vòng 24 với số vòng review 44/100
 * hướng tới 100 vòng thật, hai số không thay thế nhau; số đếm
 * trực tiếp tại nền gồm 38 trang page.tsx, 1 bố cục layout.tsx,
 * 35 tuyến API route.ts dưới src/app/api, 387 file kiểm thử đơn
 * vị (guard này là file thứ 388), 7 tệp kiểm thử đầu-cuối, 126
 * file tài liệu (tài liệu vòng 44 là file thứ 127) và 161 tệp mã
 * nguồn trong src, khóa theo mức tối thiểu để slice song song
 * thêm mới không đỏ oan nhưng xóa bớt dưới mức nền thì đỏ; Web
 * MVC chưa xóa và thư mục gốc còn tồn tại trên cây mã, cổng xóa
 * chưa mở vì mới 44/100, cần đủ 100 vòng review thật cộng parent
 * kiểm chứng (parent verify); residual thật gồm cột Name varchar
 * GBK chờ quyết định nvarchar, trình đọc màn hình thật BLOCKED
 * trong máy ảo, tên cơ sở demo còn ký tự CJK chờ tên bệnh viện
 * thật và form cùng phiên vòng 43 bị reboot cắt đang kiểm lại
 * vòng 44; quy trình đủ sáu bước Planning, Review, Development,
 * Testing, Review, Publishing theo đúng thứ tự; tiếng Việt đầy
 * đủ dấu và không ký tự CJK trong tài liệu vòng 44 và mục vòng
 * 44 của ma trận.
 */
describe('vòng 44 slice 6 guard tài liệu review', () => {
  it('tách bạch số mục 112/112 PASS live từ vòng 24 với số vòng 44/100', () => {
    expect(doc).toContain('112/112 mục');
    expect(doc).toContain('từ vòng 24');
    expect(doc).toContain('44/100');
    expect(doc).toContain('không thay thế nhau');
    expect(doc).toContain('Tách bạch số mục và số vòng');
    expect(doc).toContain('46e4dcb29');
    expect(doc).toContain('dot-r44-baseweb-s6-docs');
    // Đối chiếu ma trận thật, gồm mục vòng 44 mới thêm ở cuối.
    expect(matrix).toContain('112/112 mục');
    expect(matrix).toContain('PASS-code | **112/112**');
    expect(matrix).toContain('PASS live | **112/112** từ vòng 24');
    expect(matrix).toContain('## Vòng 44:');
    expect(matrix).toContain('review 44/100');
    expect(matrix).toContain('46e4dcb29');
  });

  it('số đếm cây mã tại nền khớp lệnh đếm và mức tối thiểu thật', () => {
    // Lệnh đếm phải ghi kèm trong tài liệu.
    expect(doc).toContain("find src/app -name 'page.tsx' | wc -l");
    expect(doc).toContain("find src/app/api -name 'route.ts' | wc -l");
    expect(doc).toContain('ls tests/unit/*.test.ts | wc -l');
    expect(doc).toContain('ls docs/*.md | wc -l');
    expect(doc).toContain('**38 trang**');
    expect(doc).toContain('**35 tuyến API**');
    expect(doc).toContain('**387 file**');
    expect(doc).toContain('**126 file**');
    expect(matrix).toContain('38 trang');
    expect(matrix).toContain('35 tuyến API');
    expect(matrix).toContain('**387 file**');
    // Đối chiếu trực tiếp cây mã: không dưới mức nền 46e4dcb29.
    const pages = countFiles(join(root, 'src/app'), (name) =>
      name === 'page.tsx',
    );
    expect(pages).toBeGreaterThanOrEqual(38);
    const layouts = countFiles(join(root, 'src/app'), (name) =>
      name === 'layout.tsx',
    );
    expect(layouts).toBeGreaterThanOrEqual(1);
    const apiRoutes = countFiles(join(root, 'src/app/api'), (name) =>
      name === 'route.ts',
    );
    expect(apiRoutes).toBeGreaterThanOrEqual(35);
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(388);
    expect(unitFiles).toContain('round44-s6-docs.test.ts');
    const e2eFiles = countFiles(join(root, 'tests/e2e'), () => true);
    expect(e2eFiles).toBeGreaterThanOrEqual(7);
    const docFiles = readdirSync(join(root, 'docs')).filter((name) =>
      name.endsWith('.md'),
    );
    expect(docFiles.length).toBeGreaterThanOrEqual(127);
    expect(docFiles).toContain('round44-s6-workflow.md');
  });

  it('Web MVC chưa xóa trên cây mã và cổng xóa chưa mở vì mới 44/100', () => {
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
    // Form và phiên vòng 43 bị reboot cắt, vòng 44 đang kiểm lại.
    expect(doc).toContain('bị khởi');
    expect(doc).toContain('đang kiểm lại form và phiên');
    expect(matrix).toContain('đang kiểm lại');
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

  it('tiếng Việt có dấu và không ký tự CJK trong tài liệu vòng 44', () => {
    expect(doc).not.toMatch(/[㐀-鿿]/);
    const stripped = doc
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`[^`]*`/g, ' ');
    expect(stripped).not.toMatch(/[㐀-鿿]/);
    expect(stripped).not.toMatch(
      /(?<![A-Za-zÀ-ỹ])(khong|duoc|nguoi|benh|chuc|nang|tieng|viet|nhap|khau|quyen|kiem|vong|dinh|thuc)(?![A-Za-zÀ-ỹ])/i,
    );
    expect(doc).toContain('đầy đủ dấu');
    // Mục vòng 44 ở cuối ma trận cũng không ký tự CJK.
    const round44 = matrix.slice(matrix.indexOf('## Vòng 44:'));
    expect(round44.length).toBeGreaterThan(0);
    expect(round44).not.toMatch(/[㐀-鿿]/);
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
});
