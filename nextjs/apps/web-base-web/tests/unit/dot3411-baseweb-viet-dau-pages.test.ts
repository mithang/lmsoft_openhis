import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3411 (vòng 11 web-base-web, slice 3/6): tiếng Việt có dấu
 * đầy đủ + 0 CJK ở chuỗi hiển thị của mọi page.tsx (trừ login).
 * Quy trình 6 bước: Planning (phạm vi duy nhất
 * src/app/**\/page.tsx trừ login/page.tsx, chỉ chuỗi hiển thị,
 * không đổi identifier/key/route/logic) -> Review (senior tự
 * approve: scanner âm tiết/cụm tiếng Việt không dấu chắc chắn đã
 * chứng minh ở dot-3392/dot-3398 + CJK, allowlist hẹp tên
 * riêng/kỹ thuật, tự chứng minh scanner bắt mẫu sai) ->
 * Development (audit 36 trang: 0 chuỗi thiếu dấu, 0 CJK; sửa 8
 * chuỗi sai dấu/chính tả hiển thị: "Số cấu hình" thành "Danh mục
 * cấu hình" x2, viết hoa giữa câu "chứng minh Kết nối", từ Anh
 * "bảng map", cụm lặp ở trang giới thiệu + "phát triển lần hai",
 * ngoặc mở đầu 2 ghi chú BHYT ngoài) -> Testing (targeted
 * vitest file này) -> Review (quét lại 0 hit thật, allowlist
 * không stale, diff chỉ chuỗi hiển thị) -> Publishing (commit
 * local cho parent; không merge/push, HO71 không đụng).
 */

// Âm tiết tiếng Việt khi viết đúng gần như luôn mang dấu; xuất
// hiện dạng không dấu trong văn bản hiển thị = thiếu dấu.
const STRONG = new Set(
  (
    'khong duoc nguoi truong duong phuong huong tuong luong cuong ' +
    'chuyen truyen tuyen quyen nguyen thong dong cong long ' +
    'hong cang hang vang tinh dinh hinh lanh manh tien hien bien ' +
    'dien lien mien phien kien tuan chuan luan hoan toan doan dem ' +
    'them mem tot mot sach mach cach khach lich dich thich truoc ' +
    'buoc nuoc thuoc tuoi muoi cuoi duoi chiu hieu lieu thieu dieu ' +
    'kieu rieng xuong buon muon luon viec tiec biet thiet kiet ' +
    'chiec quoc dang viet benh nghiem'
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

interface Hit { file: string; line: number; tokens: string[]; text: string }

function pageFiles(): string[] {
  return walk(scanRoot)
    .filter((p) => relative(scanRoot, p).endsWith('page.tsx'))
    .filter((p) => relative(scanRoot, p) !== join('login', 'page.tsx'))
    .sort();
}

function scanPages(): { hits: Hit[]; corpus: string } {
  const hits: Hit[] = [];
  let corpus = '';
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  for (const p of pageFiles()) {
    const rel = relative(scanRoot, p);
    const raw = readFileSync(p, 'utf8');
    corpus += `\n${raw}`;
    // Bỏ comment (không hiển thị), giữ số dòng.
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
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

describe('dot-3411 tiếng Việt có dấu ở page.tsx (trừ login)', () => {
  it('quét đủ 36 trang, không gồm login', () => {
    const files = pageFiles().map((p) => relative(scanRoot, p));
    expect(files).toHaveLength(36);
    expect(files).not.toContain(join('login', 'page.tsx'));
    expect(files).toContain('page.tsx');
  });

  it('0 chuỗi hiển thị thiếu dấu, 0 CJK', () => {
    const { hits } = scanPages();
    expect(hits).toEqual([]);
  });

  it('allowlist không stale: mọi mục còn xuất hiện trong các trang', () => {
    const { corpus } = scanPages();
    for (const a of ALLOWLIST) {
      expect(corpus, a.phrase).toContain(a.phrase);
      expect(a.reason.length).toBeGreaterThan(10);
    }
  });

  it('scanner tự chứng minh: bắt mẫu thiếu dấu/CJK, bỏ qua mẫu đúng', () => {
    expect(violationsIn(undiacritized('Vui lòng nhập dữ liệu người dùng'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Danh mục thuốc không có bệnh nhân'))).not.toEqual([]);
    expect(violationsIn('\u75c5\u9662')).toContain('CJK');
    expect(violationsIn('Vui lòng nhập dữ liệu người dùng')).toEqual([]);
    expect(violationsIn('Danh mục thuốc — khoa, trang, danh sách')).toEqual([]);
    expect(violationsIn('Viet HIS — Base Web · ICD-10 · BHYT')).toEqual([]);
  });

  it('8 chuỗi sai dấu/chính tả đã sửa, bản cũ không còn', () => {
    const read = (rel: string) => readFileSync(join(scanRoot, rel), 'utf8');
    const cauHinh = read(join('cau-hinh-toan-cuc', 'page.tsx'));
    expect(cauHinh.split('Danh mục cấu hình toàn hệ thống:')).toHaveLength(3);
    expect(cauHinh).not.toContain('Số cấu hình toàn hệ thống');

    const home = read('page.tsx');
    expect(home).toContain('kết nối tới hệ thống gốc còn hoạt động');
    expect(home).not.toContain('Kết nối tới hệ thống gốc còn hoạt động');

    const chanDoan = read(join('du-lieu-co-ban', 'chan-doan', 'page.tsx'));
    expect(chanDoan).toContain('không phải bảng đối chiếu sang ICD-10 quốc tế');
    expect(chanDoan).not.toContain('bảng map sang');

    const gioiThieu = read(join('gioi-thieu', 'page.tsx'));
    expect(gioiThieu).toContain(
      'giúp giảm phần lớn công việc lặp lại trong dự án, giúp lập trình viên',
    );
    expect(gioiThieu).not.toContain('và giải quyết phần lớn công việc lặp lại');
    expect(gioiThieu).toContain('Có thể phát triển tiếp hoàn toàn,');
    expect(gioiThieu).not.toContain('phát triển lần hai');

    const thuPhi = read(join('danh-muc-thu-phi', 'page.tsx'));
    expect(thuPhi).toContain('BHYT ngoài không mở ở cổng mới');
    expect(thuPhi).not.toContain('(BHYT ngoài) không mở');

    const thuoc = read(join('danh-muc-thuoc', 'page.tsx'));
    expect(thuoc).toContain('Tải lên BHYT ngoài không mở ở cổng mới');
    expect(thuoc).not.toContain('(tải lên BHYT ngoài) không mở');
  });
});
