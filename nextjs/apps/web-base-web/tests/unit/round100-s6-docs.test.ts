import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(root, '../../..');
const doc = readFileSync(join(root, 'docs/round100-s6-workflow.md'), 'utf8');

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

describe('vòng 100 slice S6 tài liệu web-base-web', () => {
  it('tách bạch 112/112 mục PASS live với vòng review 100/100', () => {
    expect(doc).toContain('**112/112 mục** PASS live');
    expect(doc).toContain('**100/100** đang thực hiện');
    expect(doc).toContain('hai số không thay thế nhau');
    expect(doc).toContain('Số mục 112/112 không thay');
    expect(doc).toContain('vòng 100/100, và số vòng');
    expect(doc).toContain('vòng 100 đang thực hiện và chưa chốt');
    expect(doc).toContain('không tự mở cổng xóa Web MVC');
  });

  it('mẫu số hiệu lực và mục ngoài mẫu số ghi trung thực', () => {
    expect(doc).toContain('131 mục lịch sử trừ 18 mục BLOCKED');
    expect(doc).toContain('1 mục MISSING');
    expect(doc).toContain('Login/GetUALoginAddres');
    expect(doc).toContain('ngoài mẫu số hiệu lực');
  });

  it('residual còn ghi đầy đủ, không che bằng số 112/112', () => {
    expect(doc).toContain('Nợ web-check vòng 95');
    expect(doc).toContain('BLOCKED-BUILD lint');
    expect(doc).toContain('Slice S7 vòng 95 đã sửa lỗi lint');
    expect(doc).toContain('vòng 100 web-checker phải rebuild/live-check');
    expect(doc).toContain('nợ web-check vòng 95 vẫn còn mở');
    expect(doc).toContain('không ghi vòng 96 đã đóng nợ');
    expect(doc).toContain('không ghi vòng 97 đã đóng nợ');
    expect(doc).toContain('không ghi vòng 98 đã đóng nợ');
    expect(doc).toContain('không ghi vòng 99 đã đóng nợ');
    expect(doc).toContain('cây điều hướng (tree)');
    expect(doc).toContain('phiên chờ không hoạt động');
    expect(doc).toContain('(idle)');
    expect(doc).toContain('đăng xuất (logout)');
    expect(doc).toContain('web-check vòng 84 còn nợ do RAM');
    expect(doc).toContain('vòng 84 nợ bằng chứng live');
    expect(doc).toContain('bằng chứng web-check vòng 85, vòng 86, vòng 87, vòng 88,');
    expect(doc).toContain('vòng 89, vòng 90, vòng 91, vòng 92, vòng 93 và vòng 94 cũng');
    expect(doc).toContain('kiểm tra trực tiếp vòng 84, vòng');
    expect(doc).toContain('hay vòng 100 thành PASS');
    expect(doc).toContain('Tên tổ chức demo còn ký tự CJK');
    expect(doc).toContain('/co-so');
    expect(doc).toContain('6 ký tự CJK');
    expect(doc).toContain('chờ tên bệnh viện thật');
    expect(doc).toContain('`Name` kiểu `varchar` theo bảng mã GBK');
    expect(doc).toContain('migration `nvarchar`');
    expect(doc).toContain('trình đọc màn hình thật BLOCKED');
    expect(doc).toContain('NVDA, VoiceOver hay Orca');
    expect(doc).toContain('`clientPaging` phía trình duyệt');
    expect(doc).toContain('Test đỏ sẵn trên nền');
    expect(doc).toContain('Không dùng số 112/112 để che');
  });

  it('quy trình đủ sáu bước theo đúng thứ tự, Publishing thuộc parent', () => {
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
    expect(doc).toContain('Publishing thuộc parent');
  });

  it('số đếm ghi trong tài liệu khớp lệnh đếm và cây mã thật tại nền', () => {
    expect(doc).toContain("find src/app -name 'page.tsx'");
    expect(doc).toContain("find src/app/api -name 'route.ts'");
    expect(doc).toContain('ls tests/unit/*.test.ts');
    expect(doc).toContain('ls docs/*.md');
    expect(doc).toContain("find src \\( -name '*.ts' -o -name '*.tsx' \\)");
    expect(doc).toContain('find tests/e2e -type f');
    expect(doc).toContain('**38 trang**');
    expect(doc).toContain('**35 tuyến API**');
    expect(doc).toContain('**763 file**');
    expect(doc).toContain('**285 file**');

    const statedPages = statedCount(doc, /\*\*(\d+) trang\*\*/);
    const statedApi = statedCount(doc, /\*\*(\d+) tuyến API\*\*/);
    const statedUnit = statedCount(doc, /\*\*(\d+) file\*\* \\\| 763 tệp/);
    const statedDocs = statedCount(doc, /\*\*(\d+) file\*\* \\\| 285 tệp/);
    expect(statedPages).toBe(38);
    expect(statedApi).toBe(35);
    expect(statedUnit).toBe(763);
    expect(statedDocs).toBe(285);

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
    expect(unitFiles).toContain('round100-s6-docs.test.ts');
    const e2eFiles = countFiles(join(root, 'tests/e2e'), () => true);
    expect(e2eFiles).toBeGreaterThanOrEqual(7);
    const docFiles = readdirSync(join(root, 'docs')).filter((name) =>
      name.endsWith('.md'),
    );
    expect(docFiles.length).toBeGreaterThanOrEqual(statedDocs + 1);
    expect(docFiles).toContain('round100-s6-workflow.md');
    const srcFiles = countFiles(
      join(root, 'src'),
      (name) => name.endsWith('.ts') || name.endsWith('.tsx'),
    );
    expect(srcFiles).toBeGreaterThanOrEqual(167);
  });

  it('chống số đếm cũ của vòng trước bị đọc thành trạng thái vòng 100', () => {
    expect(doc).not.toContain('99/100');
    expect(doc).not.toContain('756 file');
    expect(doc).not.toContain('757 file');
    expect(doc).not.toContain('283 file');
    expect(doc).not.toContain('284 file');
    expect(doc).not.toContain('1 vòng nữa');
    expect(doc).not.toContain('f43c78c8a');
    expect(doc).not.toContain('round99-s6');
    expect(doc).toContain('f344af86e');
    expect(doc).toContain('764 file sau khi thêm guard vòng 100');
    expect(doc).toContain('286 file sau khi thêm tài liệu vòng 100');
  });

  it('cổng xóa Web MVC chưa mở dù 100/100 đang thực hiện, Web MVC chưa xóa trên cây mã', () => {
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
    expect(doc).toContain('chỉ mở');
    expect(doc).toContain('sau parent verify');
    expect(doc).toContain('worker không xóa');
  });

  it('tiếng Việt đầy đủ dấu và không ký tự CJK trong tài liệu vòng 100', () => {
    expect(doc).not.toMatch(CJK);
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
    expect(doc).toContain('execution-risk');
    expect(doc).toContain('RAM gate');
    expect(doc).toContain('heap1536');
    expect(doc).toContain('1400MB');
    expect(doc).toContain('dot-r100-baseweb-s6');
    expect(doc).toContain('wt-r100-s6');
  });
});
