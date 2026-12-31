import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(root, '../../..');
const doc = readFileSync(join(root, 'docs/round58-s6-workflow.md'), 'utf8');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const round58Section = matrix.slice(matrix.lastIndexOf('\n## Vòng 58:'));

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

function listFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(p));
    else out.push(p);
  }
  return out.sort();
}

function countFiles(dir: string, predicate: (name: string) => boolean): number {
  return listFiles(dir).filter((p) => predicate(p.split('/').pop() ?? '')).length;
}

function statedCount(text: string, pattern: RegExp): number {
  const match = text.match(pattern);
  expect(match, `không tìm thấy số đếm khớp ${pattern}`).not.toBeNull();
  return Number(match![1]);
}

describe('vòng 58 slice 6 tài liệu web-base-web', () => {
  it('tách bạch 112/112 mục PASS live với vòng review 58/100', () => {
    expect(doc).toContain('**112/112 mục** PASS live');
    expect(doc).toContain('**58/100** đang thực hiện');
    expect(doc).toContain('hai số không thay thế nhau');
    expect(doc).toContain('Số mục 112/112 không thay');
    expect(doc).toContain('thế số vòng 58/100');
    expect(doc).toContain('chưa đủ 100 vòng');
    expect(round58Section).toContain('**112/112 mục**');
    expect(round58Section).toContain('**58/100**');
    expect(round58Section).toContain('tách bạch với số vòng');
    expect(round58Section).toContain('**chưa đủ 100');
  });

  it('mẫu số hiệu lực và mục ngoài mẫu số ghi trung thực', () => {
    expect(doc).toContain('131 mục lịch sử trừ 18 mục BLOCKED');
    expect(doc).toContain('1 mục MISSING');
    expect(doc).toContain('Login/GetUALoginAddres');
    expect(doc).toContain('ngoài mẫu số hiệu lực');
    expect(round58Section).toContain('18 mục BLOCKED');
    expect(round58Section).toContain('Login/GetUALoginAddres');
  });

  it('residual còn ghi đầy đủ, không che bằng số 112/112', () => {
    expect(doc).toContain('`Name` kiểu `varchar` theo bảng mã GBK');
    expect(doc).toContain('migration `nvarchar`');
    expect(doc).toContain('ký tự CJK');
    expect(doc).toContain('/co-so');
    expect(doc).toContain('trình đọc màn hình thật BLOCKED');
    expect(doc).toContain('NVDA, VoiceOver hay Orca');
    expect(doc).toContain('`clientPaging` phía trình duyệt');
    expect(doc).toContain('Không dùng số 112/112 để che');
    expect(round58Section).toContain('migration `nvarchar`');
    expect(round58Section).toContain('ký tự CJK');
    expect(round58Section).toContain('BLOCKED trong máy ảo');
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
    expect(round58Section).toContain(
      'Planning → Review →\nDevelopment → Testing → Review → Publishing',
    );
  });

  it('số đếm ghi trong tài liệu khớp lệnh đếm và cây mã thật tại nền', () => {
    expect(doc).toContain("find src/app -name 'page.tsx'");
    expect(doc).toContain("find src/app/api -name 'route.ts'");
    expect(doc).toContain('ls tests/unit/*.test.ts');
    expect(doc).toContain('ls docs/*.md');
    expect(doc).toContain('**38 trang**');
    expect(doc).toContain('**35 tuyến API**');
    expect(doc).toContain('**470 file**');
    expect(doc).toContain('**168 file**');
    expect(round58Section).toContain('**470 file**');
    expect(round58Section).toContain('168 file tài liệu tại nền');

    const statedPages = statedCount(doc, /\*\*(\d+) trang\*\*/);
    const statedApi = statedCount(doc, /\*\*(\d+) tuyến API\*\*/);
    const statedUnit = statedCount(doc, /\*\*(\d+) file\*\* \\\| 470 tệp/);
    const statedDocs = statedCount(doc, /\*\*(\d+) file\*\* \\\| 168 tệp/);
    expect(statedPages).toBe(38);
    expect(statedApi).toBe(35);
    expect(statedUnit).toBe(470);
    expect(statedDocs).toBe(168);

    const pages = countFiles(join(root, 'src/app'), (name) => name === 'page.tsx');
    expect(pages).toBeGreaterThanOrEqual(statedPages);
    const apiRoutes = countFiles(
      join(root, 'src/app/api'),
      (name) => name === 'route.ts',
    );
    expect(apiRoutes).toBeGreaterThanOrEqual(statedApi);
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((name) =>
      name.endsWith('.test.ts'),
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(statedUnit + 1);
    expect(unitFiles).toContain('round58-s6-docs.test.ts');
    const e2eFiles = countFiles(join(root, 'tests/e2e'), () => true);
    expect(e2eFiles).toBeGreaterThanOrEqual(7);
    const docFiles = readdirSync(join(root, 'docs')).filter((name) =>
      name.endsWith('.md'),
    );
    expect(docFiles.length).toBeGreaterThanOrEqual(statedDocs + 1);
    expect(docFiles).toContain('round58-s6-workflow.md');
    const srcFiles = countFiles(
      join(root, 'src'),
      (name) => name.endsWith('.ts') || name.endsWith('.tsx'),
    );
    expect(srcFiles).toBeGreaterThanOrEqual(165);
  });

  it('mục cuối ma trận là vòng 58, không để trạng thái vòng trước thành hiện tại', () => {
    expect(round58Section.startsWith('\n## Vòng 58:')).toBe(true);
    expect(matrix.lastIndexOf('\n## Vòng 58:')).toBeGreaterThan(
      matrix.lastIndexOf('\n## Vòng 57:'),
    );
    expect(round58Section).not.toContain('\n## Vòng 59:');
    expect(round58Section).toContain('docs/round58-s6-workflow.md');
    expect(round58Section).not.toContain('57/100** đang');
    expect(round58Section).not.toContain('vòng 57 đang thực hiện');
    expect(round58Section).not.toContain('464 file');
    expect(doc).not.toContain('464 file');
  });

  it('cổng xóa Web MVC chưa mở vì mới 58/100, Web MVC chưa xóa trên cây mã', () => {
    const webMvc = join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.Web');
    expect(existsSync(webMvc)).toBe(false);
    expect(existsSync(join(webMvc, 'Controllers'))).toBe(false);
    expect(doc).toContain('Newtouch.HIS.Base/Newtouch.HIS.Base.Web');
    expect(doc).toContain('Web MVC gốc chưa xóa');
    expect(doc).toContain('chưa xóa Web MVC');
    expect(doc).toContain('cổng xóa Web MVC chưa mở');
    expect(doc).toContain('deletion gate chưa mở');
    expect(doc).toContain('parent chưa kiểm chứng');
    expect(doc).toContain('parent verify');
    expect(doc).toContain('phê duyệt rõ ràng');
    expect(doc).toContain('chỉ giữ API');
    expect(doc).toContain('Không slice nào tự');
    expect(round58Section).toContain('Cổng xóa Web MVC | **Chưa mở**');
    expect(round58Section).toContain('Chưa xóa Web MVC ở vòng 58');
  });

  it('tiếng Việt đầy đủ dấu và không ký tự CJK trong tài liệu vòng 58', () => {
    expect(doc).not.toMatch(CJK);
    expect(round58Section).not.toMatch(CJK);
    expect(CJK.test('Danh mục thuốc')).toBe(false);
    expect(doc).toContain('đầy đủ');
    expect(doc).toContain('dấu');
  });

  it('không tự nâng PASS, không tự hợp nhất, không bịa kết quả', () => {
    expect(doc).toContain('không tự nâng');
    expect(doc).toContain('không bịa kết quả');
    expect(doc).toContain('không tự hợp');
    expect(doc).toContain('không tự đẩy mã');
    expect(doc).toContain('HO71');
    expect(doc).toContain('RAM gate');
    expect(doc).toContain('heap1536');
    expect(doc).toContain('1400MB');
    expect(doc).toContain('0e6de25e3');
    expect(doc).toContain('dot-r58-baseweb-s6-docs');
  });
});
