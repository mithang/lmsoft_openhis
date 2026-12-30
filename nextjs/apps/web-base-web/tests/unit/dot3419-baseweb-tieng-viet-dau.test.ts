import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3419 (vòng 12 web-base-web, slice 3): tiếng Việt có dấu
 * đầy đủ + 0 CJK ở toàn bộ chuỗi hiển thị trong src/app, trừ
 * globals.css và layout.tsx theo phân slice. Quy trình sáu
 * bước ghi ở docs/round12-s3-workflow.md: Planning (phạm vi
 * 85 tệp .ts/.tsx/.svg gồm page, thành phần khách, login,
 * manifest, error, not-found, icon.svg và thông báo API; chỉ
 * chuỗi hiển thị, không đổi identifier/khóa/route/trường API)
 * -> Review (senior tự approve: bộ quét âm tiết/cụm tiếng Việt
 * không dấu chắc chắn + CJK, làm sạch URL/route/lớp CSS/
 * identifier/viết tắt trước khi đối chiếu để tránh báo nhầm,
 * allowlist hẹp tên riêng/kỹ thuật, tự chứng minh bộ quét)
 * -> Development (quét trước: 85 tệp, 0 thiếu dấu, 0 CJK; sửa
 * 2 ghi chú API khó hiểu) -> Testing (targeted vitest tệp này)
 * -> Review (quét lại 0 vi phạm, allowlist không cũ, diff chỉ
 * chuỗi hiển thị) -> Publishing (commit local cho parent;
 * không hợp nhất/đẩy mã, HO71 không đụng).
 */

// Âm tiết tiếng Việt khi viết đúng gần như luôn mang dấu; xuất
// hiện dạng không dấu trong văn bản hiển thị = thiếu dấu.
// (Loại trừ âm tiết hợp lệ không dấu: trang, khoa, chung, xem,
// menu, thanh, quan, danh, song, lang...)
const STRONG = new Set(
  (
    'khong duoc nguoi truong duong phuong huong tuong luong cuong ' +
    'chuyen truyen tuyen quyen nguyen thong dong cong long ' +
    'hong cang hang vang tinh dinh hinh lanh manh tien hien bien ' +
    'dien lien mien phien kien tuan chuan luan hoan toan doan dem ' +
    'them mem tot mot sach mach cach khach lich dich thich truoc ' +
    'buoc nuoc thuoc tuoi muoi cuoi duoi chiu hieu lieu thieu dieu ' +
    'kieu rieng xuong buon muon luon viec tiec biet thiet kiet ' +
    'chiec quoc dang viet benh nghiem xuat nhap chon luu xoa'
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
  'khong the', 'khong co', 'chua co', 'chua duoc', 'hay chon',
  'hay nhap', 'nhap lai', 'thu lai', 'quay lai', 'tiep tuc',
  'hoan thanh', 'dang tai', 'xu ly', 'gap loi', 'truy cap',
  'bi tu choi', 'du quyen', 'ho ten', 'ngay sinh', 'gioi tinh',
  'phong ban', 'gia ban', 'ton kho', 'han su dung', 'quyet dinh',
  'van ban', 'thong tu', 'nghi dinh', 'phai co', 'da xoa',
  'da luu', 'co so', 'ung dung', 'thu phi', 'bac si', 'chuc vu',
  'dan toc', 'quoc tich', 'chan doan', 'khu benh', 'ma loi',
  'tinh chat', 'cach dung', 'dang bao che', 'phan loai',
  'phuong thuc', 'nhap xuat', 'tra tien', 'tien mat', 'khoan thu',
  'phuc hoi', 'gioi thieu', 'tu dien', 'toan cuc',
  'du lieu co ban', 'chung hau', 'dong y', 'vi tri',
  'xet nghiem', 'phi xet', 'kham ngoai', 'ngoai tru', 'so kham',
  'tong quan', 'khong tim thay', 'da xay ra', 'bieu tuong',
  'bieu mau', 'co so du lieu', 'du lieu co so', 'trang dang nhap',
  'cap quyen', 'thu quyen', 'hieu luc', 'vo hieu', 'dong bo',
  'tu tra', 'gia ban le', 'nha san xuat', 'dang ky', 'thuong mai',
  'noi tru', 'can lam sang',
];

// Allowlist hẹp, chỉ tên riêng/kỹ thuật — không phải câu tiếng
// Việt hiển thị; đổi sẽ vỡ nhận diện thương hiệu/tên chuẩn.
const ALLOWLIST: Array<{ phrase: string; reason: string }> = [
  { phrase: 'Viet HIS', reason: 'tên riêng thương hiệu hệ thống' },
  { phrase: 'Base Web', reason: 'tên riêng cổng quản trị dữ liệu cơ sở' },
  { phrase: 'ICD-10', reason: 'tên chuẩn kỹ thuật phân loại bệnh quốc tế' },
  { phrase: 'BHYT', reason: 'viết tắt bảo hiểm y tế, thuật ngữ chuẩn' },
];

const appRoot = join(__dirname, '..', '..');
const scanRoot = join(appRoot, 'src', 'app');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

function clean(s: string): string {
  let out = s;
  for (const a of ALLOWLIST) out = out.split(a.phrase).join(' ');
  return out
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, ' ')
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, ' ')
    .replace(/\$\{[^}]*\}/g, ' ');
}

function violationsIn(text: string): string[] {
  const c = ` ${clean(text)
    .replace(/[^\p{ASCII}]/gu, 'x')
    .replace(/[^a-zA-Z ]/g, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')} `;
  const out: string[] = [];
  for (const w of c.split(' ')) if (STRONG.has(w)) out.push(w);
  for (const p of PHRASES) if (c.includes(` ${p} `)) out.push(p);
  if (CJK.test(text)) out.push('CJK');
  return out;
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

function scanFiles(): string[] {
  return walk(scanRoot)
    .filter((p) => ['.ts', '.tsx', '.svg'].includes(extname(p)))
    .filter((p) => relative(scanRoot, p) !== 'layout.tsx')
    .sort();
}

interface Hit { file: string; line: number; tokens: string[]; text: string }

function scanApp(): { hits: Hit[]; corpus: string } {
  const hits: Hit[] = [];
  let corpus = '';
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  for (const p of scanFiles()) {
    const rel = relative(scanRoot, p);
    const raw = readFileSync(p, 'utf8');
    corpus += `\n${raw}`;
    // Bỏ comment (không hiển thị), giữ số dòng.
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1')
      .replace(/<!--[\s\S]*?-->/g, (m) => '\n'.repeat(m.split('\n').length - 1));
    const lineAt = (idx: number) => code.slice(0, idx).split('\n').length;
    const push = (s: string, idx: number) => {
      if (s.length < 3) return;
      const tokens = violationsIn(s);
      if (tokens.length > 0) {
        hits.push({ file: `src/app/${rel}`, line: lineAt(idx), tokens, text: s.slice(0, 120) });
      }
    };
    for (const m of code.matchAll(stringRe)) push(m[0].slice(1, -1), m.index);
    for (const m of code.matchAll(jsxRe)) {
      const s = m[1].replace(/\s+/g, ' ').trim();
      if (s.length < 3 || /[()=;]|const |useState|useRef|Promise/.test(s)) continue;
      push(s, m.index);
    }
  }
  return { hits, corpus };
}

// Chuỗi không dấu dựng bằng mã ký tự để mẫu sai không nằm nguyên
// văn trong file test.
const undiacritized = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[Đđ]/g, 'D');

describe('dot-3419 tiếng Việt có dấu toàn bộ src/app (trừ globals.css, layout.tsx)', () => {
  it('quét đủ 88 tệp, gồm login/manifest/error/not-found/icon/API, loại layout.tsx', () => {
    const files = scanFiles().map((p) => relative(scanRoot, p));
    expect(files).toHaveLength(88);
    expect(files).not.toContain('layout.tsx');
    expect(files).not.toContain('globals.css');
    expect(existsSync(join(scanRoot, 'layout.tsx'))).toBe(true);
    expect(existsSync(join(scanRoot, 'globals.css'))).toBe(true);
    for (const rel of [
      'page.tsx',
      join('login', 'page.tsx'),
      'manifest.ts',
      'error.tsx',
      'not-found.tsx',
      'icon.svg',
      join('api', 'danh-muc', 'bac-si-theo-chuc-vu', 'route.ts'),
      join('api', 'danh-muc', 'khu-theo-khoa', 'route.ts'),
    ]) {
      expect(files, rel).toContain(rel);
    }
  });

  it('0 chuỗi hiển thị thiếu dấu, 0 CJK', () => {
    const { hits } = scanApp();
    expect(hits).toEqual([]);
  });

  it('allowlist không stale: mọi mục còn xuất hiện trong src/app', () => {
    const { corpus } = scanApp();
    for (const a of ALLOWLIST) {
      expect(corpus, a.phrase).toContain(a.phrase);
      expect(a.reason.length).toBeGreaterThan(10);
    }
  });

  it('bộ quét tự chứng minh: bắt mẫu thiếu dấu/CJK, bỏ qua mẫu đúng và kỹ thuật', () => {
    expect(violationsIn(undiacritized('Vui lòng nhập dữ liệu người dùng'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Hệ thống gốc bỏ qua mã chức vụ'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Không tìm thấy trang tổng quan'))).not.toEqual([]);
    expect(violationsIn('\u75c5\u9662')).toContain('CJK');
    expect(violationsIn('Vui lòng nhập dữ liệu người dùng')).toEqual([]);
    expect(violationsIn('Khoa, Chung, Trang sau, Email, Fax, WeChat')).toEqual([]);
    expect(violationsIn('Viet HIS — Base Web · ICD-10 · BHYT')).toEqual([]);
    expect(violationsIn('/quan-tri/nguoi-dung his-coso-page SysMedicine_GetGridJson')).toEqual([]);
  });

  it('2 ghi chú API đã viết rõ tiếng Việt, bản cũ không còn', () => {
    const read = (rel: string) => readFileSync(join(scanRoot, rel), 'utf8');
    const duty = read(join('api', 'danh-muc', 'bac-si-theo-chuc-vu', 'route.ts'));
    expect(duty).toContain(
      'Hệ thống gốc bỏ qua mã chức vụ nên danh sách luôn trống (đã kiểm chứng: gửi mã chức vụ thật vẫn trả 0 dòng).',
    );
    expect(duty).not.toContain('bỏ qua bản gốc');

    const ward = read(join('api', 'danh-muc', 'khu-theo-khoa', 'route.ts'));
    expect(ward).toContain('Hệ thống gốc chỉ nhận mã tổ chức, không hỗ trợ lọc theo khoa.');
    expect(ward).not.toContain('Nhà cung cấp chỉ nhận tổ chức');
  });
});
