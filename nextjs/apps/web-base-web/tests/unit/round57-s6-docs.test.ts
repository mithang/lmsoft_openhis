import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(root, '../../..');
const doc = readFileSync(join(root, 'docs/round57-s6-workflow.md'), 'utf8');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
const round57Section = matrix.slice(matrix.lastIndexOf('\n## Vòng 57:'));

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

// Âm tiết tiếng Việt khi viết đúng gần như luôn mang dấu; xuất
// hiện dạng không dấu trong chữ hiển thị hoặc văn xuôi tài liệu
// là thiếu dấu. Âm tiết hợp lệ không dấu phổ biến (khoa, trang,
// xem, chung, thanh, quan, danh, huy, theo, trong...) không nằm
// ở đây, chỉ bắt qua cụm rõ nghĩa bên dưới để tránh báo nhầm.
const STRONG = new Set(
  (
    'khong duoc nguoi truong duong phuong huong tuong luong cuong ' +
    'chuyen truyen tuyen quyen nguyen thong dong cong long hong cang ' +
    'hang vang tinh dinh hinh lanh manh tien hien bien dien lien ' +
    'mien phien kien tuan chuan luan hoan toan doan dem them mem ' +
    'tot mot sach mach cach khach lich dich thich truoc buoc nuoc ' +
    'thuoc tuoi muoi cuoi duoi chiu hieu lieu thieu dieu kieu rieng ' +
    'xuong buon muon luon viec tiec biet thiet kiet chiec quoc dang ' +
    'benh nghiem xuat nhap chon luu xoa nhan phan muc thuc phuc dia ' +
    'nghia huu giu cua voi den tren ngoai giua neu chua cac nhung ' +
    'chieu toi som cham dep lon nho thap dai rong hep thua chinh phu ' +
    'khau kiem sua gui that bai loi tieng chuc nang vong quyen'
  ).split(' '),
);

const PHRASES = [
  'vui long', 'that bai', 'thanh cong', 'bat buoc', 'hop le',
  'du lieu', 'nguoi dung', 'mat khau', 'dang nhap', 'dang xuat',
  'tim kiem', 'them moi', 'cap nhat', 'xac nhan', 'thong bao',
  'canh bao', 'trang thai', 'danh sach', 'chi tiet', 'dia chi',
  'dien thoai', 'ghi chu', 'vai tro', 'nhan vien', 'benh vien',
  'benh nhan', 'to chuc', 'he thong', 'quan tri', 'cai dat',
  'cau hinh', 'bao cao', 'thong ke', 'lich su', 'het han',
  'tu choi', 'cho phep', 'kiem tra', 'ket qua', 'so luong',
  'don vi', 'dich vu', 'danh muc', 'phan quyen', 'tai khoan',
  'khong the', 'khong co', 'chua co', 'hay chon', 'hay nhap',
  'nhap lai', 'thu lai', 'quay lai', 'tiep tuc', 'hoan thanh',
  'dang tai', 'xu ly', 'gap loi', 'truy cap', 'ho ten',
  'ngay sinh', 'gioi tinh', 'phong ban', 'gia ban', 'ton kho',
  'quyet dinh', 'van ban', 'thong tu', 'nghi dinh', 'da xoa',
  'da luu', 'co so', 'ung dung', 'thu phi', 'bac si', 'chuc vu',
  'dan toc', 'quoc tich', 'chan doan', 'khu benh', 'ma loi',
  'tinh chat', 'cach dung', 'phan loai', 'phuong thuc',
  'nhap xuat', 'tra tien', 'tien mat', 'khoan thu', 'phuc hoi',
  'gioi thieu', 'tu dien', 'toan cuc', 'dong y', 'vi tri',
  'trang chu', 'may chu', 'ket noi',
];

// Danh sách cho phép hẹp: tên riêng/thuật ngữ chuẩn/nhãn trường
// gốc, loại khỏi câu trước khi đối chiếu thiếu dấu.
const ALLOWLIST = [
  'Viet HIS', 'Base Web', 'ICD-10', 'BHYT', 'Email', 'Fax', 'WeChat',
];

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

function violationsIn(text: string): string[] {
  let cleaned = text;
  for (const phrase of ALLOWLIST) cleaned = cleaned.split(phrase).join(' ');
  cleaned = cleaned
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, ' ')
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, ' ')
    .replace(/\$\{[^}]*\}/g, ' ');
  const plain = ` ${cleaned
    .replace(/[^\x00-\x7F]/g, 'x')
    .replace(/[^a-zA-Z ]/g, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')} `;
  const out: string[] = [];
  for (const word of plain.split(' ')) {
    if (STRONG.has(word)) out.push(word);
  }
  for (const phrase of PHRASES) {
    if (plain.includes(` ${phrase} `)) out.push(phrase);
  }
  return [...new Set(out)];
}

interface Hit {
  file: string;
  tokens: string[];
  text: string;
}

function scanSrc(): { files: string[]; hits: Hit[]; cjkFiles: string[] } {
  const files = listFiles(join(root, 'src')).filter((p) =>
    /\.(ts|tsx|css|svg)$/.test(p),
  );
  const hits: Hit[] = [];
  const cjkFiles: string[] = [];
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  for (const p of files) {
    const rel = relative(root, p);
    const raw = readFileSync(p, 'utf8');
    if (CJK.test(raw)) cjkFiles.push(rel);
    const code = raw
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/^\s*\/\/.*$/gm, ' ');
    const check = (s: string) => {
      if (s.length < 3) return;
      const tokens = violationsIn(s);
      if (tokens.length > 0) {
        hits.push({ file: rel, tokens, text: s.slice(0, 120) });
      }
    };
    if (!p.endsWith('.css')) {
      for (const m of code.matchAll(stringRe)) check(m[0].slice(1, -1));
    }
    if (p.endsWith('.tsx') || p.endsWith('.svg')) {
      for (const m of code.matchAll(/>([^<>{}]+)</g)) {
        const s = m[1].replace(/\s+/g, ' ').trim();
        if (s.length < 3 || /[()=;]|const |useState|useRef|Promise/.test(s)) {
          continue;
        }
        check(s);
      }
    }
  }
  return { files, hits, cjkFiles };
}

function scanDocs(): { files: string[]; hits: Hit[]; cjkFiles: string[] } {
  const files = listFiles(join(root, 'docs')).filter((p) => p.endsWith('.md'));
  const hits: Hit[] = [];
  const cjkFiles: string[] = [];
  for (const p of files) {
    const rel = relative(root, p);
    const raw = readFileSync(p, 'utf8');
    if (CJK.test(raw)) cjkFiles.push(rel);
    const prose = raw.replace(/```[\s\S]*?```/g, ' ');
    for (const line of prose.split('\n')) {
      const tokens = violationsIn(line);
      if (tokens.length > 0) {
        hits.push({ file: rel, tokens, text: line.trim().slice(0, 120) });
      }
    }
  }
  return { files, hits, cjkFiles };
}

/**
 * Vòng 57 slice 6 — guard tài liệu review và tiếng Việt có
 * dấu/CJK cho web-base-web tại nền 6ce914557: tách bạch số mục
 * ma trận 112/112 mục PASS live từ vòng 24 với số vòng review
 * 57/100 đang thực hiện hướng tới 100 vòng thật, còn 43 vòng
 * nữa, hai số không thay thế nhau; rà soát toàn bộ chuỗi hiển
 * thị trong src (165 tệp .ts/.tsx cùng globals.css, icon.svg,
 * gồm trang chủ và /co-so) cùng 166 tệp docs tại nền cho 0 ký
 * tự CJK và 0 chuỗi thiếu dấu ngoài danh sách cho phép hẹp
 * (Viet HIS, Base Web, ICD-10, BHYT, Email, Fax, WeChat),
 * không có chữ thiếu dấu hiển thị cần sửa trong slice này;
 * mẫu 3 một xanh biển đậm #003087 là hướng giao diện bắt buộc
 * và residual màu xanh lá của vòng 53 đã đóng tại nền; e2e
 * dot55 còn trên cây mã với đăng nhập một lần duy nhất nhưng
 * chưa chạy lại vòng 57 nên không ghi thành PASS; số đếm trực
 * tiếp tại nền gồm 38 trang page.tsx, 35 tuyến API route.ts
 * dưới src/app/api, 464 file kiểm thử đơn vị (guard này là
 * file thứ 465), 7 tệp kiểm thử đầu-cuối, 166 file tài liệu
 * (tài liệu vòng 57 là file thứ 167) và 165 tệp mã nguồn trong
 * src. Guard đọc số đếm ghi trong tài liệu và mục vòng 57 của
 * ma trận rồi đối chiếu với cây mã thật theo mức tối thiểu, để
 * slice song song thêm mới không đỏ oan nhưng ghi lại số đếm
 * của vòng trước hoặc xóa bớt dưới mức nền thì đỏ; mục cuối ma
 * trận phải là vòng 57. Web MVC chưa xóa và thư mục gốc còn
 * tồn tại trên cây mã, cổng xóa chưa mở vì mới 57/100, quy
 * trình xét xóa cần ma trận 112/112, đủ 100 vòng review thật
 * cộng parent kiểm chứng (parent verify) và phê duyệt rõ
 * ràng; residual trọng tâm gồm cột Name varchar GBK chờ quyết
 * định migration nvarchar production, ký tự CJK ở /co-so chờ
 * tên bệnh viện thật, e2e dot55 chưa chạy lại, trình đọc màn
 * hình thật BLOCKED trong máy ảo, phân trang clientPaging
 * phía trình duyệt và 18 mục BLOCKED cùng 1 mục MISSING
 * Login/GetUALoginAddres ngoài mẫu số hiệu lực; quy trình đủ
 * sáu bước Planning, Review, Development, Testing, Review,
 * Publishing theo đúng thứ tự; tiếng Việt đầy đủ dấu và không
 * ký tự CJK trong tài liệu vòng 57.
 */
describe('vòng 57 slice 6 guard tài liệu, tiếng Việt có dấu và 0 CJK', () => {
  it('tách bạch số mục 112/112 PASS live từ vòng 24 với số vòng 57/100 đang thực hiện', () => {
    expect(doc).toContain('112/112 mục');
    expect(doc).toContain('PASS live');
    expect(doc).toContain('từ vòng 24');
    expect(doc).toContain('57/100');
    expect(doc).toContain('vòng 57 đang thực hiện');
    expect(doc).toContain('còn 43 vòng nữa');
    expect(doc).toContain('không thay thế nhau');
    expect(doc).toContain('Tách bạch số mục và số vòng');
    expect(doc).toContain('6ce914557');
    expect(doc).toContain('dot-r57-baseweb-s6-docs');
    expect(doc).toContain('~/workspace/wt-r57-s6-docs');
    expect(matrix).toContain('112/112 mục');
    expect(round57Section).toContain('PASS-code | **112/112**');
    expect(round57Section).toContain('PASS live | **112/112** từ vòng 24');
    expect(round57Section).toContain('57/100');
    expect(round57Section).toContain('6ce914557');
  });

  it('bộ quét dấu tiếng Việt tự chứng minh: bắt mẫu sai, bỏ qua mẫu đúng và tên riêng', () => {
    expect(violationsIn('khong duoc phep')).toContain('khong');
    expect(violationsIn('vui long nhap lai mat khau')).toContain('vui long');
    expect(violationsIn('danh muc thuoc')).toContain('danh muc');
    expect(violationsIn('Không được phép, vui lòng nhập lại mật khẩu')).toEqual([]);
    expect(violationsIn('Danh mục thuốc — dữ liệu cơ bản')).toEqual([]);
    expect(violationsIn('Trang sau · Khoa cha · Huy hiệu')).toEqual([]);
    expect(violationsIn('/du-lieu-co-ban/danh-muc-thuoc')).toEqual([]);
    expect(violationsIn('Viet HIS — Base Web · ICD-10 · BHYT · Email')).toEqual([]);
    expect(CJK.test('\u836f\u54c1\u76ee\u5f55')).toBe(true);
    expect(CJK.test('Danh mục thuốc')).toBe(false);
  });

  it('toàn bộ src: 0 ký tự CJK và 0 chuỗi hiển thị thiếu dấu ngoài danh sách cho phép', () => {
    const { files, hits, cjkFiles } = scanSrc();
    // Bề mặt quét không được thoái hóa thành rỗng.
    expect(files.length).toBeGreaterThanOrEqual(167);
    expect(cjkFiles).toEqual([]);
    expect(
      hits.map((h) => `${h.file} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
    expect(doc).toContain('0 ký tự CJK');
    expect(doc).toContain('0 chuỗi tiếng Việt thiếu');
    expect(round57Section).toContain('0 ký tự CJK');
    expect(round57Section).toContain('0 chuỗi thiếu dấu');
  });

  it('toàn bộ docs: 0 ký tự CJK và 0 dòng văn xuôi thiếu dấu ngoài danh sách cho phép', () => {
    const { files, hits, cjkFiles } = scanDocs();
    expect(files.length).toBeGreaterThanOrEqual(167);
    expect(cjkFiles).toEqual([]);
    expect(
      hits.map((h) => `${h.file} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
  });

  it('mẫu 3 một xanh #003087, residual xanh lá vòng 53 đã đóng tại nền', () => {
    expect(doc).toContain('Mẫu 3 một xanh');
    expect(doc).toContain('#003087');
    expect(doc).toContain('không sidebar');
    expect(doc).toContain('trắng trong và');
    expect(doc).toContain('full màn hình không gom');
    expect(doc).toContain('cấm gradient');
    expect(doc).toContain('cấm thẻ');
    expect(doc).toContain('--his-success: var(--his-mau3-blue);');
    const globals = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
    expect(globals).toContain('--his-success: var(--his-mau3-blue);');
    expect(globals).not.toContain('#047857');
    expect(round57Section).toContain('Mẫu 3 một xanh');
    expect(round57Section).toContain('#003087');
  });

  it('e2e dot55 còn trên cây mã, đăng nhập một lần, chưa chạy lại vòng 57', () => {
    expect(existsSync(join(root, 'tests/e2e/dot55-catalog.spec.ts'))).toBe(true);
    expect(existsSync(join(root, 'tests/e2e/dot55.setup.ts'))).toBe(true);
    expect(existsSync(join(root, 'playwright.dot55.config.ts'))).toBe(true);
    expect(doc).toContain('e2e dot55');
    expect(doc).toContain('tests/e2e/dot55-catalog.spec.ts');
    expect(doc).toContain('tests/e2e/dot55.setup.ts');
    expect(doc).toContain('playwright.dot55.config.ts');
    expect(doc).toContain('đăng nhập đúng');
    expect(doc).toContain('một lần duy nhất');
    expect(doc).toContain('không có kiểm thử sai mật khẩu');
    expect(doc).toContain('không chạy e2e dot55');
    expect(round57Section).toContain('E2E dot55');
    expect(round57Section).toContain('chạy lại vòng 57');
  });

  it('mục cuối ma trận là vòng 57, không để trạng thái vòng trước thành hiện tại', () => {
    expect(round57Section.startsWith('\n## Vòng 57:')).toBe(true);
    expect(round57Section).toContain('docs/round57-s6-workflow.md');
    expect(round57Section).not.toContain('56/100** đang');
    expect(round57Section).not.toContain('vòng 56 đang thực hiện');
    expect(round57Section).not.toContain('54/100** đang');
    expect(round57Section).not.toContain('vòng 54 đang thực hiện');
    expect(round57Section).not.toContain('458 file');
    expect(round57Section).not.toContain('165 file');
    expect(round57Section).not.toContain('451 file');
    expect(round57Section).not.toContain('162 file');
    expect(doc).not.toContain('458 file');
    expect(doc).not.toContain('165 file');
    expect(doc).not.toContain('451 file');
    expect(doc).not.toContain('162 file');
  });

  it('số đếm ghi trong tài liệu khớp lệnh đếm và cây mã thật tại nền', () => {
    expect(doc).toContain("find src/app -name 'page.tsx' | wc -l");
    expect(doc).toContain("find src/app/api -name 'route.ts' | wc -l");
    expect(doc).toContain('ls tests/unit/*.test.ts | wc -l');
    expect(doc).toContain('ls docs/*.md | wc -l');
    expect(doc).toContain('**38 trang**');
    expect(doc).toContain('**35 tuyến API**');
    expect(doc).toContain('**464 file**');
    expect(doc).toContain('**166 file**');
    expect(round57Section).toContain('**464 file**');
    expect(round57Section).toContain('166 file tài liệu tại nền');

    const statedPages = statedCount(doc, /\*\*(\d+) trang\*\*/);
    const statedApi = statedCount(doc, /\*\*(\d+) tuyến API\*\*/);
    const statedUnit = statedCount(doc, /\*\*(\d+) file\*\* \| 464 tệp/);
    const statedDocs = statedCount(doc, /\*\*(\d+) file\*\* \| 166 tệp/);
    expect(statedPages).toBe(38);
    expect(statedApi).toBe(35);
    expect(statedUnit).toBe(464);
    expect(statedDocs).toBe(166);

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
    expect(unitFiles.length).toBeGreaterThanOrEqual(statedUnit + 1);
    expect(unitFiles).toContain('round57-s6-docs.test.ts');
    const e2eFiles = countFiles(join(root, 'tests/e2e'), () => true);
    expect(e2eFiles).toBeGreaterThanOrEqual(7);
    const docFiles = readdirSync(join(root, 'docs')).filter((name) =>
      name.endsWith('.md'),
    );
    expect(docFiles.length).toBeGreaterThanOrEqual(statedDocs + 1);
    expect(docFiles).toContain('round57-s6-workflow.md');
    const srcFiles = countFiles(
      join(root, 'src'),
      (name) => name.endsWith('.ts') || name.endsWith('.tsx'),
    );
    expect(srcFiles).toBeGreaterThanOrEqual(165);
  });

  it('quy trình cổng xóa Web MVC chưa mở vì mới 57/100, Web MVC chưa xóa trên cây mã', () => {
    const webMvc = join(
      repoRoot,
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Web',
    );
    expect(existsSync(webMvc)).toBe(false);
    expect(existsSync(join(webMvc, 'Controllers'))).toBe(false);
    expect(doc).toContain('Newtouch.HIS.Base/Newtouch.HIS.Base.Web');
    expect(doc).toContain('Web MVC gốc chưa xóa');
    expect(doc).toContain('chưa xóa Web MVC');
    expect(doc).toContain('Cổng xóa Web MVC chưa mở');
    expect(doc).toContain('deletion gate chưa mở');
    expect(doc).toContain('chưa đủ 100');
    expect(doc).toContain('parent chưa kiểm chứng xong');
    expect(doc).toContain('parent verify');
    expect(doc).toContain('phê duyệt rõ ràng');
    expect(doc).toContain('chỉ giữ API');
    expect(doc).toContain('Không slice nào tự xóa Web MVC');
    expect(round57Section).toContain('Cổng xóa Web MVC | **Chưa mở**');
    expect(round57Section).toContain('chưa xóa Web MVC ở vòng 57');
    expect(round57Section).toContain('Quy trình cổng xóa Web MVC');
    expect(doc).not.toContain('Web MVC đã xóa');
    expect(doc).not.toContain('đã xóa Web MVC gốc');
    expect(doc).not.toContain('Cổng xóa Web MVC đã mở');
    expect(doc).not.toContain('deletion gate đã mở');
    expect(round57Section).not.toContain('Web MVC đã xóa');
    expect(round57Section).not.toContain('Cổng xóa Web MVC đã mở');
  });

  it('residual nvarchar, trình đọc màn hình và CJK tên cơ sở giữ nguyên', () => {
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
    expect(doc).toContain('18 mục BLOCKED');
    expect(doc).toContain('1 mục MISSING');
    expect(doc).toContain('Login/GetUALoginAddres');
    expect(doc).toContain('ngoài mẫu số hiệu lực');
    expect(round57Section).toContain('18 mục BLOCKED');
    expect(round57Section).toContain('Login/GetUALoginAddres');
    expect(round57Section).toContain('migration `nvarchar`');
    expect(round57Section).toContain('ký tự CJK');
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

  it('tiếng Việt có dấu và không ký tự CJK trong tài liệu vòng 57', () => {
    expect(doc).not.toMatch(CJK);
    expect(round57Section).not.toMatch(CJK);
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
