import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Slice S6 rà tiếng Việt có dấu web-base-hosp (components/lib),
 * base V2.2 4405e8d26, mẫu 3 full màn hình giữ nguyên.
 * Quy trình: Planning (quét chuỗi hiển thị/thông báo lỗi trong
 * src/components + src/lib, trừ Shell/CommonLibraryTabs của slice
 * khác và các lib submit/menu đã giao slice khác; không đổi
 * identifier/key/API/route) -> Review (senior tự approve:
 * allowlist rõ thuật ngữ kỹ thuật/thương hiệu/nhãn gốc không dấu
 * hợp lệ, ví dụ từ khóa tìm kiếm là dữ liệu thật) -> Development
 * (Việt hóa thuật ngữ Anh trong thông báo hiển thị: upstream ->
 * hệ thống gốc, allowlist/action -> danh sách cho phép/thao tác,
 * rows.length/total/offset/limit -> số dòng/tổng số/vị trí bắt
 * đầu/giới hạn, field -> trường, wildcard/subpage -> ký tự đại
 * diện/trang con, object/null/payload -> đối tượng/rỗng/dữ liệu
 * gửi; thêm guard này) -> Testing (targeted vitest + eslint) ->
 * Review (0 hit ngoài allowlist) -> Publishing (commit local cho
 * parent; không merge/push, không HO71/globals/Shell).
 *
 * Residual trung thực: nhãn gốc Email/Fax/Url/Menu/WeChat/ICD10/
 * BIEmail/Host/Web/WebApi và Mcsx/Srm1/Srm2 (không rõ nghĩa gốc,
 * không bịa) giữ nguyên trong allowlist; comment code không hiển
 * thị cho người dùng nên ngoài phạm vi guard này.
 */

const appRoot = join(__dirname, '..', '..');

const EXCLUDED_FILES = new Set([
  'Shell.tsx',
  'CommonLibraryTabs.tsx',
  'sys-diagnosis-submit.ts',
  'catalog-submit-strict.ts',
  'common-library-submit.ts',
  'core-submit-strict.ts',
  'dynamic-menu.ts',
]);

function inScope(rel: string): boolean {
  const base = rel.split('/').pop() ?? '';
  if (EXCLUDED_FILES.has(base)) return false;
  if (base.startsWith('sys-charge-classification-')) return false;
  return rel.startsWith('src/components/') || rel.startsWith('src/lib/');
}

// Âm tiết/cụm tiếng Việt viết đúng gần như luôn mang dấu; dạng
// trần trong chuỗi hiển thị = thiếu dấu. Âm tiết hợp lệ không dấu
// (trang, khoa, cha, chung, xem, nhanh, sau, trong, danh, vai,
// vui, ngay, thang, gia, vi, chu, di, theo, khu, menu...) không
// nằm trong bộ cấm.
const BARE = new Set(
  (
    'khong duoc thong benh thuoc vien phong tien luong muc loai nhom ' +
    'phi ma so co don cap tru the ho ky han cong dong tu den va la ' +
    'cac mot nhung neu de ve len xuong vao kham hong nhan nguoi thai ' +
    'hoat tiet dia loi canh ket hien buoc xac bai khoan khau xuat tro ' +
    'quyen hinh lieu tat gioi tich vuc lich phien truong thieu hoan ' +
    'doi quen khoi phieu tuyen cuu huyet nhip trieu luan huong thiet ' +
    'phai chac tiep tuc chep xep loc cuoi nhieu sach kiem nhat xoa ' +
    'luu huy chon nhap dang chua gi nao nen thi se voi boi rat vua ' +
    'nua roi hom chieu'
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
  'tat ca',
  'trang truoc',
];

// Thuật ngữ Anh kỹ thuật không được đứng trong chuỗi hiển thị/
// thông báo lỗi tiếng Việt (đã Việt hóa ở slice này); identifier
// trong ngoặc/nguyên văn dữ liệu gốc đi qua allowlist riêng.
const ENGLISH_IN_DISPLAY = new Set([
  'upstream',
  'allowlist',
  'wildcard',
  'subpage',
  'payload',
  'object',
]);

// Allowlist rõ ràng: thuật ngữ kỹ thuật/thương hiệu/nhãn gốc,
// âm tiết hợp lệ không dấu, ví dụ từ khóa là dữ liệu thật.
// Đổi các mục này sẽ vỡ key/route/parity gốc hoặc bịa nghĩa.
const TECHNICAL_LABELS = new Set([
  'Email',
  'Fax',
  'WeChat',
  'ICD10',
  'Url',
  'Menu',
  'Menu cha',
  'Khoa',
  'Khoa cha',
  'Chung',
  'Trang sau',
  'Khu theo khoa',
  'Xem',
  'Nam',
  'Host',
  'Web',
  'WebApi',
  'BIEmail',
  'Mcsx',
  'Srm1',
  'Srm2',
  'Viet HIS',
  'Base HOSP',
  'Viet HIS — Quản trị bệnh viện (Base HOSP)',
  'Cổng quản trị · Base HOSP',
]);

const ALLOWLIST: Array<{ file: string; token: string; reason: string }> = [
  {
    file: 'src/components/ChargeItemSearch.tsx',
    token: 'so',
    reason: 'ví dụ từ khóa "So kham" là tên hạng mục thật, không sửa dữ liệu',
  },
  {
    file: 'src/components/ChargeItemSearch.tsx',
    token: 'kham',
    reason: 'ví dụ từ khóa "So kham" là tên hạng mục thật, không sửa dữ liệu',
  },
  {
    file: 'src/components/MedicineSearch.tsx',
    token: 'hong',
    reason: 'ví dụ từ khóa "Hong hoa" là tên thuốc thật, không sửa dữ liệu',
  },
  {
    file: 'src/components/DynamicMenuNav.tsx',
    token: 'co',
    reason: 'khóa tra cứu bỏ dấu "co so du lieu" của MENU_GROUP_LABEL_OVERRIDES',
  },
  {
    file: 'src/components/DynamicMenuNav.tsx',
    token: 'so',
    reason: 'khóa tra cứu bỏ dấu "co so du lieu" của MENU_GROUP_LABEL_OVERRIDES',
  },
  {
    file: 'src/components/DynamicMenuNav.tsx',
    token: 'du lieu',
    reason: 'khóa tra cứu bỏ dấu "co so du lieu" của MENU_GROUP_LABEL_OVERRIDES',
  },
  {
    file: 'src/components/DynamicMenuNav.tsx',
    token: 'lieu',
    reason: 'khóa tra cứu bỏ dấu "co so du lieu" của MENU_GROUP_LABEL_OVERRIDES',
  },
  {
    file: 'src/components/DynamicMenuNav.tsx',
    token: 'cong',
    reason: 'khóa tra cứu bỏ dấu "cong cu bao hiem y te" của MENU_GROUP_LABEL_OVERRIDES',
  },
  {
    file: 'src/components/DynamicMenuNav.tsx',
    token: 'bao cao',
    reason: 'khóa tra cứu bỏ dấu "bao cao quan ly" của MENU_GROUP_LABEL_OVERRIDES',
  },
];

function clean(s: string): string {
  return s
    .replace(/\[object Object\]/g, ' ')
    .replace(/#[0-9A-Fa-f]{3,8}\b/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, ' ')
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, ' ')
    .replace(/\$\{[^}]*\}/g, ' ');
}

function violationsIn(text: string): string[] {
  const words = clean(text).match(/[\p{L}]+/gu) ?? [];
  const out: string[] = [];
  for (const w of words) {
    if (/^[A-Za-z]+$/.test(w) && BARE.has(w.toLowerCase())) {
      out.push(w.toLowerCase());
    }
    if (/^[A-Za-z]+$/.test(w) && ENGLISH_IN_DISPLAY.has(w.toLowerCase())) {
      out.push(w.toLowerCase());
    }
  }
  const flat = ` ${clean(text)
    .replace(/[^\p{ASCII}]/gu, 'x')
    .replace(/[^a-zA-Z ]/g, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')} `;
  for (const p of PHRASES) {
    if (flat.includes(` ${p} `)) out.push(p);
  }
  return [...new Set(out)];
}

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

function scopedFiles(): string[] {
  return [
    ...walk(join(appRoot, 'src', 'components')),
    ...walk(join(appRoot, 'src', 'lib')),
  ].filter((p) => {
    if (!/\.(ts|tsx)$/.test(p)) return false;
    return inScope(relative(appRoot, p));
  });
}

function scan(): Hit[] {
  const hits: Hit[] = [];
  const stringRe =
    /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  for (const p of scopedFiles()) {
    const rel = relative(appRoot, p);
    const code = readFileSync(p, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    for (const m of code.matchAll(stringRe)) {
      const s = m[0].slice(1, -1);
      if (s.length < 3) continue;
      // Chuỗi CSS/class/selector không phải nhãn hiển thị.
      if (s.includes('{') && s.includes(':') && s.includes(';')) continue;
      if (/^[a-z0-9_.\-/]+$/.test(s)) continue;
      const tokens = violationsIn(s);
      if (tokens.length > 0) {
        hits.push({
          file: rel,
          line: code.slice(0, m.index).split('\n').length,
          tokens,
          text: s.slice(0, 120),
        });
      }
    }
    if (p.endsWith('.tsx')) {
      for (const m of code.matchAll(jsxRe)) {
        const s = m[1].replace(/\s+/g, ' ').trim();
        if (s.length < 3 || /[()=;]|const |useState|useRef|Promise/.test(s)) {
          continue;
        }
        const tokens = violationsIn(s);
        if (tokens.length > 0) {
          hits.push({
            file: rel,
            line: code.slice(0, m.index).split('\n').length,
            tokens,
            text: s.slice(0, 120),
          });
        }
      }
    }
  }
  return hits;
}

// Nhãn hiển thị thuần ASCII: label/title/placeholder/aria-label/
// alt/header/caption/... phải có dấu hoặc nằm trong allowlist
// thuật ngữ kỹ thuật; nhãn tiếng Anh mới sẽ bị bắt ở đây.
function asciiLabelHits(): Hit[] {
  const hits: Hit[] = [];
  const labelRe =
    /\b(?:label|title|placeholder|aria-label|alt|header|caption|emptyTitle|emptyDescription|selectLabel|keywordPlaceholder|description|note|message|error)\s*[:=]\s*(?:\{)?\s*(['"`])((?:\\.|(?!\1)[^\\])*?)\1/g;
  for (const p of scopedFiles()) {
    const rel = relative(appRoot, p);
    const code = readFileSync(p, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    for (const m of code.matchAll(labelRe)) {
      const s = m[2].replace(/\$\{[^}]*\}/g, '').trim();
      if (s.length < 2) continue;
      if (/[^\p{ASCII}]/u.test(s)) continue;
      if (TECHNICAL_LABELS.has(s)) continue;
      if (/^[A-Z0-9_.\-/]+$/.test(s)) continue;
      if (!/[A-Za-z]{2}/.test(s)) continue;
      // Ví dụ từ khóa/dữ liệu thật trong placeholder.
      if (s.startsWith('Ví dụ') || s.includes('Hong hoa') || s.includes('So kham')) {
        continue;
      }
      hits.push({
        file: rel,
        line: code.slice(0, m.index).split('\n').length,
        tokens: ['ascii-label'],
        text: s.slice(0, 120),
      });
    }
  }
  return hits;
}

describe('S6 tiếng Việt có dấu components/lib (guard nhãn hiển thị)', () => {
  it('scanner bắt chuỗi không dấu/thuật ngữ Anh mẫu, bỏ qua chuỗi có dấu + allowlist', () => {
    expect(violationsIn('khong duoc phep')).toContain('khong');
    expect(violationsIn('Trang thai hien tai')).toContain('trang thai');
    expect(violationsIn('upstream không trả mã')).toContain('upstream');
    expect(violationsIn('Thao tác không nằm trong allowlist')).toContain(
      'allowlist',
    );
    expect(violationsIn('Không được phép, vui lòng nhập lại')).toEqual([]);
    expect(violationsIn('Trạng thái hiện tại')).toEqual([]);
    expect(violationsIn('Trang sau · Menu nhanh · Khoa cha')).toEqual([]);
    expect(violationsIn('hệ thống gốc không trả mã')).toEqual([]);
    expect(TECHNICAL_LABELS.has('Email')).toBe(true);
    expect(TECHNICAL_LABELS.has('Save changes')).toBe(false);
  });

  it('0 chuỗi hiển thị/thông báo lỗi không dấu ngoài allowlist rõ ràng', () => {
    const bad = scan().filter(
      (h) =>
        !h.tokens.every((t) =>
          ALLOWLIST.some((a) => a.file === h.file && a.token === t),
        ),
    );
    expect(
      bad.map((h) => `${h.file}:${h.line} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
  });

  it('allowlist không stale: mọi mục còn tồn tại thật', () => {
    const hits = scan();
    for (const a of ALLOWLIST) {
      expect(
        hits.some((h) => h.file === a.file && h.tokens.includes(a.token)),
        `${a.file} ${a.token}: ${a.reason}`,
      ).toBe(true);
    }
  });

  it('nhãn hiển thị thuần ASCII chỉ gồm thuật ngữ kỹ thuật trong allowlist', () => {
    const hits = asciiLabelHits();
    expect(
      hits.map((h) => `${h.file}:${h.line} ${h.text}`),
    ).toEqual([]);
  });

  it('thông báo đã Việt hóa ở slice này không quay lại thuật ngữ Anh', () => {
    const orgs = readFileSync(
      join(appRoot, 'src', 'components', 'OrgsClient.tsx'),
      'utf8',
    );
    expect(orgs).toContain('hệ thống gốc không trả mã');
    expect(orgs).not.toContain('upstream không trả mã');
    const bff = readFileSync(join(appRoot, 'src', 'lib', 'base-bff.ts'), 'utf8');
    expect(bff).toContain('Thao tác không nằm trong danh sách cho phép');
    expect(bff).not.toContain('không nằm trong allowlist');
    const users = readFileSync(join(appRoot, 'src', 'lib', 'users.ts'), 'utf8');
    expect(users).toContain('Số dòng ${data.rows.length} lệch tổng số');
    expect(users).not.toContain('rows.length ${data.rows.length} lệch total');
  });
});
