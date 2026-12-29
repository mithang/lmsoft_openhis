import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3392 (vòng 8 web-base-web, slice 5/6): tiếng Việt có dấu.
 * Quy trình 6 bước: Planning (audit toàn bộ chuỗi hiển thị trong
 * src/app, trừ page.tsx gốc + co-so/** + globals.css thuộc slice
 * khác; không đổi identifier/key/route) -> Review (senior tự
 * approve: scanner âm tiết/cụm tiếng Việt không dấu chắc chắn +
 * CJK hiển thị, allowlist hẹp chỉ tên riêng/kỹ thuật) ->
 * Development (audit 0 chuỗi không dấu, 0 CJK; sửa viết hoa đầu
 * câu 3 thông báo lỗi "Máy chủ trả dữ liệu..." + khóa guard này)
 * -> Testing (targeted vitest) -> Review (0 vi phạm ngoài
 * allowlist, allowlist không stale) -> Publishing (commit local
 * cho parent; không merge/push, HO71 không đụng).
 *
 * Phạm vi quét: string literal + JSX text trong src/app/**.ts(x)
 * và text trong icon.svg, bỏ comment (không hiển thị), bỏ
 * page.tsx gốc, co-so/**, globals.css theo phân slice.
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
    'chiec quoc dang viet benh'
  ).split(' '),
);

const PHRASES = [
  'vui long',
  'that bai',
  'thanh cong',
  'bat buoc',
  'hop le',
  'du lieu',
  'nguoi dung',
  'mat khau',
  'dang nhap',
  'dang xuat',
  'tim kiem',
  'them moi',
  'cap nhat',
  'xac nhan',
  'thong bao',
  'canh bao',
  'trang thai',
  'danh sach',
  'chi tiet',
  'dia chi',
  'dien thoai',
  'ghi chu',
  'vai tro',
  'nhan vien',
  'benh vien',
  'benh nhan',
  'to chuc',
  'he thong',
  'quan tri',
  'cai dat',
  'cau hinh',
  'bao cao',
  'thong ke',
  'lich su',
  'het han',
  'tu choi',
  'cho phep',
  'kiem tra',
  'ket qua',
  'so luong',
  'don vi',
  'dich vu',
  'danh muc',
  'phan quyen',
  'tai khoan',
  'khong the',
  'khong co',
  'chua co',
  'chua duoc',
  'hay chon',
  'hay nhap',
  'nhap lai',
  'thu lai',
  'quay lai',
  'tiep tuc',
  'hoan thanh',
  'dang tai',
  'xu ly',
  'gap loi',
  'truy cap',
  'bi tu choi',
  'du quyen',
  'ho ten',
  'ngay sinh',
  'gioi tinh',
  'phong ban',
  'gia ban',
  'ton kho',
  'han su dung',
  'quyet dinh',
  'van ban',
  'thong tu',
  'nghi dinh',
  'phai co',
  'da xoa',
  'da luu',
  'co so',
  'ung dung',
  'thu phi',
  'bac si',
  'chuc vu',
  'dan toc',
  'quoc tich',
  'chan doan',
  'khu benh',
  'ma loi',
  'tinh chat',
  'cach dung',
  'dang bao che',
  'phan loai',
  'phuong thuc',
  'nhap xuat',
  'tra tien',
  'tien mat',
  'khoan thu',
  'phuc hoi',
  'gioi thieu',
  'tu dien',
  'toan cuc',
  'du lieu co ban',
  'chung hau',
  'dong y',
  'vi tri',
];

// Allowlist hẹp, chỉ tên riêng/kỹ thuật — không phải câu tiếng
// Việt hiển thị; đổi sẽ vỡ nhận diện thương hiệu/tên chuẩn.
const ALLOWLIST: Array<{ phrase: string; reason: string }> = [
  {
    phrase: 'Viet HIS',
    reason: 'tên riêng thương hiệu hệ thống, dùng thống nhất mọi portal',
  },
  {
    phrase: 'Base Web',
    reason: 'tên riêng cổng quản trị dữ liệu cơ sở',
  },
  {
    phrase: 'ICD-10',
    reason: 'tên chuẩn kỹ thuật phân loại bệnh quốc tế',
  },
  {
    phrase: 'BHYT',
    reason: 'viết tắt bảo hiểm y tế, thuật ngữ chuẩn hiển thị nguyên dạng',
  },
];

const appRoot = join(__dirname, '..', '..');
const scanRoot = join(appRoot, 'src', 'app');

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
  for (const w of c.split(' ')) {
    if (STRONG.has(w)) out.push(w);
  }
  for (const p of PHRASES) {
    if (c.includes(` ${p} `)) out.push(p);
  }
  return out;
}

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

interface Hit {
  file: string;
  line: number;
  tokens: string[];
  text: string;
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

function inScope(rel: string): boolean {
  // rel tính từ src/app; loại trừ theo phân slice vòng 8.
  if (rel === 'page.tsx' || rel === 'globals.css') return false;
  if (rel === 'co-so' || rel.startsWith(`co-so/`)) return false;
  return /\.(ts|tsx|svg)$/.test(rel);
}

function scan(): { hits: Hit[]; corpus: string } {
  const hits: Hit[] = [];
  let corpus = '';
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  for (const p of walk(scanRoot)) {
    const rel = relative(scanRoot, p);
    if (!inScope(rel)) continue;
    const raw = readFileSync(p, 'utf8');
    corpus += `\n${raw}`;
    const code = raw
      .replace(/<!--[\s\S]*?-->/g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    const check = (s: string, index: number) => {
      if (s.length < 3) return;
      const tokens = violationsIn(s);
      if (CJK.test(s)) tokens.push('CJK');
      if (tokens.length > 0) {
        hits.push({
          file: `src/app/${rel}`,
          line: code.slice(0, index).split('\n').length,
          tokens,
          text: s.slice(0, 120),
        });
      }
    };
    if (p.endsWith('.svg')) {
      for (const m of code.matchAll(jsxRe)) {
        check(m[1].replace(/\s+/g, ' ').trim(), m.index);
      }
      continue;
    }
    for (const m of code.matchAll(stringRe)) {
      check(m[0].slice(1, -1), m.index);
    }
    if (p.endsWith('.tsx')) {
      for (const m of code.matchAll(jsxRe)) {
        const s = m[1].replace(/\s+/g, ' ').trim();
        if (s.length < 3 || /[()=;]|const |useState|useRef|Promise/.test(s)) {
          continue;
        }
        check(s, m.index);
      }
    }
  }
  return { hits, corpus };
}

describe('dot3392 tiếng Việt có dấu đầy đủ (src/app, trừ page.tsx gốc/co-so/globals.css)', () => {
  it('scanner bắt được chuỗi không dấu + CJK mẫu, bỏ qua chuỗi có dấu/route/tên riêng', () => {
    expect(violationsIn('khong duoc phep')).toContain('khong');
    expect(violationsIn('vui long nhap lai mat khau')).toContain('vui long');
    expect(violationsIn('danh muc thuoc')).toContain('danh muc');
    expect(CJK.test('药品目录')).toBe(true);
    expect(violationsIn('Không được phép, vui lòng nhập lại mật khẩu')).toEqual([]);
    expect(violationsIn('Danh mục thuốc — dữ liệu cơ bản')).toEqual([]);
    expect(violationsIn('Trang sau · Khoa cha · Chung')).toEqual([]);
    expect(violationsIn('/du-lieu-co-ban/danh-muc-thuoc')).toEqual([]);
    expect(violationsIn('Viet HIS — Base Web · ICD-10 · BHYT')).toEqual([]);
  });

  it('0 chuỗi tiếng Việt không dấu / CJK hiển thị ngoài allowlist', () => {
    const { hits } = scan();
    expect(
      hits.map((h) => `${h.file}:${h.line} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
  });

  it('allowlist không stale: mọi tên riêng/kỹ thuật còn tồn tại thật', () => {
    const { corpus } = scan();
    for (const a of ALLOWLIST) {
      expect(corpus.includes(a.phrase), `${a.phrase}: ${a.reason}`).toBe(true);
    }
  });

  it('thông báo lỗi máy chủ viết hoa đầu câu, có dấu đầy đủ', () => {
    for (const f of [
      'src/app/du-lieu-co-ban/CatalogClient.tsx',
      'src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx',
      'src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx',
    ]) {
      const src = readFileSync(join(appRoot, f), 'utf8');
      expect(src, f).toContain("'Máy chủ trả dữ liệu không phải danh sách.'");
      expect(src, f).not.toContain("'máy chủ trả dữ liệu");
    }
  });
});
