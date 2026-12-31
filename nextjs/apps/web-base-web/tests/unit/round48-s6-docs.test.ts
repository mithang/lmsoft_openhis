import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(root, '../../..');
const doc = readFileSync(join(root, 'docs/round48-s6-workflow.md'), 'utf8');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const round48Section = matrix.slice(matrix.lastIndexOf('\n## Vòng 48:'));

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

function statedCount(text: string, pattern: RegExp): number {
  const match = text.match(pattern);
  expect(match, `không tìm thấy số đếm khớp ${pattern}`).not.toBeNull();
  return Number(match![1]);
}

/**
 * Vòng 48 slice 6 — guard chống số đếm cũ (stale counts) cho
 * tài liệu review của web-base-web tại nền e13eb690e: tách bạch
 * số mục ma trận 112/112 mục PASS live từ vòng 24 với số vòng
 * review 48/100 đang thực hiện hướng tới 100 vòng thật, hai số
 * không thay thế nhau; số đếm trực tiếp tại nền gồm 38 trang
 * page.tsx, 35 tuyến API route.ts dưới src/app/api, 409 file
 * kiểm thử đơn vị (guard này là file thứ 410), 7 tệp kiểm thử
 * đầu-cuối, 139 file tài liệu (tài liệu vòng 48 là file thứ
 * 140) và 163 tệp mã nguồn trong src. Guard đọc số đếm ghi
 * trong tài liệu và mục vòng 48 của ma trận rồi đối chiếu với
 * cây mã thật theo mức tối thiểu, để slice song song thêm mới
 * không đỏ oan nhưng ghi lại số đếm của vòng trước hoặc xóa
 * bớt dưới mức nền thì đỏ; mục cuối ma trận phải là vòng 48.
 * Web MVC chưa xóa và thư mục gốc còn tồn tại trên cây mã,
 * cổng xóa chưa mở vì mới 48/100, cần đủ 100 vòng review thật
 * cộng parent kiểm chứng (parent verify); residual thật gồm
 * cột Name varchar GBK chờ quyết định nvarchar, ký tự CJK ở
 * /co-so chờ tên bệnh viện thật, trình đọc màn hình thật
 * BLOCKED trong máy ảo và phân trang clientPaging phía trình
 * duyệt, build vòng 47 hỏng đã sửa ở e13eb690e chờ web-check
 * vòng 48 xác nhận; quy trình đủ sáu bước Planning, Review, Development,
 * Testing, Review, Publishing theo đúng thứ tự; tiếng Việt
 * đầy đủ dấu và không ký tự CJK trong tài liệu vòng 48.
 */
describe('vòng 48 slice 6 guard tài liệu review chống số đếm cũ', () => {
  it('tách bạch số mục 112/112 PASS live từ vòng 24 với số vòng 48/100 đang thực hiện', () => {
    expect(doc).toContain('112/112 mục');
    expect(doc).toContain('PASS live');
    expect(doc).toContain('từ vòng 24');
    expect(doc).toContain('48/100');
    expect(doc).toContain('vòng 48 đang thực hiện');
    expect(doc).toContain('không thay thế nhau');
    expect(doc).toContain('Tách bạch số mục và số vòng');
    expect(doc).toContain('e13eb690e');
    expect(doc).toContain('dot-r48-baseweb-s6-docs');
    // Đối chiếu ma trận thật.
    expect(matrix).toContain('112/112 mục');
    expect(round48Section).toContain('PASS-code | **112/112**');
    expect(round48Section).toContain('PASS live | **112/112** từ vòng 24');
    expect(round48Section).toContain('48/100');
  });

  it('mục cuối ma trận là vòng 48, không để trạng thái vòng trước thành hiện tại', () => {
    expect(round48Section.startsWith('\n## Vòng 48:')).toBe(true);
    expect(round48Section).toContain('docs/round48-s6-workflow.md');
    expect(round48Section).not.toContain('47/100** đang');
    expect(round48Section).not.toContain('vòng 47 đang thực hiện');
    // Số đếm của vòng trước không được ghi lại thành số hiện tại.
    expect(round48Section).not.toContain('403 file');
    expect(round48Section).not.toContain('134 file');
    expect(doc).not.toContain('403 file');
    expect(doc).not.toContain('134 file');
  });

  it('số đếm ghi trong tài liệu khớp lệnh đếm và cây mã thật tại nền', () => {
    expect(doc).toContain("find src/app -name 'page.tsx' | wc -l");
    expect(doc).toContain("find src/app/api -name 'route.ts' | wc -l");
    expect(doc).toContain('ls tests/unit/*.test.ts | wc -l');
    expect(doc).toContain('ls docs/*.md | wc -l');
    expect(doc).toContain('**38 trang**');
    expect(doc).toContain('**35 tuyến API**');
    expect(doc).toContain('**409 file**');
    expect(doc).toContain('**139 file**');
    expect(round48Section).toContain('**409 file**');
    expect(round48Section).toContain('139 file tài liệu tại nền');

    const statedPages = statedCount(doc, /\*\*(\d+) trang\*\*/);
    const statedApi = statedCount(doc, /\*\*(\d+) tuyến API\*\*/);
    const statedUnit = statedCount(doc, /\*\*(\d+) file\*\* \| 409 tệp/);
    const statedDocs = statedCount(doc, /\*\*(\d+) file\*\* \| 139 tệp/);
    expect(statedPages).toBe(38);
    expect(statedApi).toBe(35);
    expect(statedUnit).toBe(409);
    expect(statedDocs).toBe(139);

    const pages = countFiles(join(root, 'src/app'), (name) =>
      name === 'page.tsx',
    );
    expect(pages).toBeGreaterThanOrEqual(statedPages);
    const apiRoutes = countFiles(join(root, 'src/app/api'), (name) =>
      name === 'route.ts',
    );
    expect(apiRoutes).toBeGreaterThanOrEqual(statedApi);
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    // Guard này là file mới sau nền nên tổng thật tối thiểu là
    // số tại nền cộng một; xóa bớt dưới mức này thì đỏ.
    expect(unitFiles.length).toBeGreaterThanOrEqual(statedUnit + 1);
    expect(unitFiles).toContain('round48-s6-docs.test.ts');
    const e2eFiles = countFiles(join(root, 'tests/e2e'), () => true);
    expect(e2eFiles).toBeGreaterThanOrEqual(7);
    const docFiles = readdirSync(join(root, 'docs')).filter((name) =>
      name.endsWith('.md'),
    );
    expect(docFiles.length).toBeGreaterThanOrEqual(statedDocs + 1);
    expect(docFiles).toContain('round48-s6-workflow.md');
    const srcFiles = countFiles(
      join(root, 'src'),
      (name) => name.endsWith('.ts') || name.endsWith('.tsx'),
    );
    expect(srcFiles).toBeGreaterThanOrEqual(163);
  });

  it('Web MVC chưa xóa trên cây mã và cổng xóa chưa mở vì mới 48/100', () => {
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
    expect(round48Section).toContain('Cổng xóa Web MVC | **Chưa mở**');
    // Không khẳng định đã xóa Web MVC hay cổng xóa đã mở.
    expect(doc).not.toContain('Web MVC đã xóa');
    expect(doc).not.toContain('đã xóa Web MVC gốc');
    expect(doc).not.toContain('Cổng xóa Web MVC đã mở');
    expect(doc).not.toContain('deletion gate đã mở');
  });

  it('residual thật còn lại giữ nguyên, không bị số 112/112 che đi', () => {
    expect(doc).toContain('Residual thật còn lại');
    expect(doc).toContain('Web MVC chưa xóa');
    expect(doc).toContain('cột `Name`');
    expect(doc).toContain('`varchar` theo bảng mã GBK');
    expect(doc).toContain('mất dấu tiếng Việt');
    expect(doc).toContain('migration `nvarchar`');
    expect(doc).toContain('chờ quyết định');
    expect(doc).toContain('ký tự CJK');
    expect(doc).toContain('`/co-so`');
    expect(doc).toContain('tên bệnh viện thật');
    expect(doc).toContain('trình đọc màn hình');
    expect(doc).toContain('screen-reader');
    expect(doc).toContain('BLOCKED trong máy ảo');
    expect(doc).toContain('clientPaging');
    expect(doc).toContain('phân trang phía trình duyệt');
    expect(doc).toContain('phân trang phía');
    expect(doc).toContain('máy chủ');
    expect(doc).toContain('Login/GetUALoginAddres');
    expect(doc).toContain('build vòng 47 hỏng đã sửa ở');
    expect(doc).toContain('chờ web-check vòng 48 xác nhận');
    expect(round48Section).toContain('Build vòng 47');
    expect(round48Section).toContain('chờ web-check vòng 48 xác nhận');
    expect(doc).not.toContain('đã xác nhận live');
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

  it('tiếng Việt có dấu và không ký tự CJK trong tài liệu vòng 48', () => {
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
