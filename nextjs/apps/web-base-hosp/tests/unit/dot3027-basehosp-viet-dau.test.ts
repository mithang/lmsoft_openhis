import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3027 slice7 audit tiếng Việt có dấu (lệnh user 2026-12-29
 * 01:21 ICT: mọi nội dung tiếng Việt phải có dấu đầy đủ), base
 * V2.2 3345d69db. Quy trình 6 bước: Planning (quét chuỗi hiển thị
 * UI/thông báo lỗi/toast/label/aria trong src + docs người dùng
 * đọc, không đổi identifier/key/route/API field/testid/snapshot
 * parity gốc) -> Review (senior tự approve: scanner từ/cụm tiếng
 * Việt không dấu chắc chắn, allowlist rõ identifier/route/ví dụ
 * dữ liệu tìm kiếm) -> Development (sửa chuỗi không dấu thành có
 * dấu + khóa test này) -> Testing (FAIL-on-base, targeted vitest
 * + eslint) -> Review (0 chuỗi không dấu ngoài allowlist) ->
 * Publishing (commit local cho parent; không merge/push, HO71
 * không đụng).
 *
 * Phạm vi quét: string literal + JSX text trong src (bỏ comment
 * code — không hiển thị cho người dùng), prose markdown trong
 * docs + README.md + ROUTE-INVENTORY.md (bỏ fenced code, code
 * span, slug/route/path, camelCase, CONSTANT).
 */

// Âm tiết tiếng Việt khi viết đúng gần như luôn mang dấu; xuất
// hiện dạng không dấu trong văn bản hiển thị = thiếu dấu.
// (Loại trừ âm tiết hợp lệ không dấu: song, vong, lang, trang,
// danh, quan, thanh, xem, khoa, menu...)
const STRONG = new Set(
  (
    'khong duoc nguoi truong duong phuong huong tuong luong cuong ' +
    'chuyen truyen tuyen quyen nguyen thong dong cong long ' +
    'hong cang hang vang tinh dinh hinh lanh manh tien hien bien ' +
    'dien lien mien phien kien tuan chuan luan hoan toan doan dem ' +
    'them mem tot mot sach mach cach khach lich dich thich truoc ' +
    'buoc nuoc thuoc tuoi muoi cuoi duoi chiu hieu lieu thieu dieu ' +
    'kieu rieng xuong buon muon luon viec tiec biet thiet kiet ' +
    'chiec quoc dang'
  )
    .split(' ')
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
  'dung mot',
  'da xoa',
  'da luu',
];

// Cập nhật mẫu 3 (S3, nền ddef155e1): các hit đỏ mới đều là
// dương tính giả đã kiểm chứng từng ngữ cảnh, không phải defect
// hiển thị trong src — (1) cụm tiếng Việt đúng mà một âm tiết
// vốn không dấu (dở dang/dinh dưỡng/vệ tinh trong docs mới);
// (2) icon id 'thuoc' (DuLieuIconName) ở các trang dữ liệu cơ
// bản; (3) khóa tra cứu đã bỏ dấu của MENU_GROUP_LABEL_OVERRIDES
// trong DynamicMenuNav, giá trị hiển thị có dấu đầy đủ. Scanner
// vẫn bắt dạng thiếu dấu trần (khóa ở test tự kiểm bên dưới).

// Cụm đúng chính tả: âm tiết bị STRONG bắt (dang/dinh/tinh) vốn
// không mang dấu trong các cụm này, âm tiết còn lại có dấu.
// Chỉ gỡ đúng cụm, không gỡ âm tiết trần.
const CORRECT_COMPOUNDS = ['dở dang', 'dinh dưỡng', 'vệ tinh'];

// Chuỗi identifier khớp nguyên văn: khóa tra cứu đã bỏ dấu/thường
// hóa trong DynamicMenuNav.tsx (MENU_GROUP_LABEL_OVERRIDES), không
// hiển thị; nhãn hiển thị tương ứng có dấu đầy đủ. Chỉ bỏ qua khi
// toàn bộ chuỗi khớp đúng, chuỗi chứa các từ này vẫn bị bắt.
const EXACT_IDENTIFIER_STRINGS = new Set([
  'co so du lieu',
  'cong cu bao hiem y te',
  'bao cao quan ly',
]);

// Allowlist rõ ràng: identifier/route/ví dụ dữ liệu — KHÔNG phải
// văn bản tiếng Việt hiển thị, đổi sẽ vỡ key/route/parity.
const ALLOWLIST: Array<{ file: string; token: string; reason: string }> = [
  {
    file: 'src/app/to-chuc/to-hop/combination-config.ts',
    token: 'thuoc',
    reason: "tab id 'thuoc' (CombinationTabId), identifier không đổi",
  },
  {
    file: 'src/components/MedicineSearch.tsx',
    token: 'hong',
    reason: 'ví dụ từ khóa tìm không dấu "Hong hoa" cho người dùng gõ',
  },
  {
    file: 'ROUTE-INVENTORY.md',
    token: 'hong',
    reason: 'trích ví dụ tìm kiếm "Hong hoa" như dữ liệu thật',
  },
  {
    file: 'docs/x21-live-coverage.md',
    token: 'thuoc',
    reason: 'slug route trần trong danh sách route chờ web-checker',
  },
  // Mẫu 3: icon id 'thuoc' (DuLieuIconName trong DuLieuPremium),
  // identifier chọn biểu tượng, không phải nhãn hiển thị.
  {
    file: 'src/app/du-lieu-co-ban/DuLieuPremium.tsx',
    token: 'thuoc',
    reason: "khai báo DuLieuIconName 'thuoc', identifier không đổi",
  },
  {
    file: 'src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx',
    token: 'thuoc',
    reason: 'icon="thuoc" identifier, nhãn hiển thị có dấu',
  },
  {
    file: 'src/app/du-lieu-co-ban/dang-bao-che/page.tsx',
    token: 'thuoc',
    reason: 'icon="thuoc" identifier, nhãn hiển thị có dấu',
  },
  {
    file: 'src/app/du-lieu-co-ban/danh-muc-thuoc/page.tsx',
    token: 'thuoc',
    reason: 'icon="thuoc" identifier, nhãn hiển thị có dấu',
  },
  {
    file: 'src/app/du-lieu-co-ban/danh-muc-thuoc/[ypCode]/page.tsx',
    token: 'thuoc',
    reason: 'icon="thuoc" identifier, nhãn hiển thị có dấu',
  },
  {
    file: 'src/app/du-lieu-co-ban/thuoc/page.tsx',
    token: 'thuoc',
    reason: 'icon="thuoc" identifier, nhãn hiển thị có dấu',
  },
];

const appRoot = join(__dirname, '..', '..');

function clean(s: string): string {
  return s
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\blang="[^"]*"/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, ' ')
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, ' ')
    .replace(/\$\{[^}]*\}/g, ' ');
}

function stripCorrectCompounds(text: string): string {
  let out = text;
  for (const compound of CORRECT_COMPOUNDS) {
    const re = new RegExp(
      `(?<![\\p{L}])${compound.split(' ').join('\\s+')}(?![\\p{L}])`,
      'giu',
    );
    out = out.replace(re, ' ');
  }
  return out;
}

// Docs markdown ngắt dòng giữa cụm đúng (vd dòng kết thúc "bộ dở",
// dòng sau bắt đầu "dang 19/32"; hoặc kết thúc "dinh", dòng sau
// "dưỡng..."): gỡ nửa cụm ở biên dòng khi dòng kề khớp nửa còn
// lại, để quét theo dòng không báo dương tính giả.
function stripWrappedCompound(
  line: string,
  prevLine: string,
  nextLine: string,
): string {
  let out = line;
  for (const compound of CORRECT_COMPOUNDS) {
    const [first, second] = compound.split(' ');
    const startsWithSecond = new RegExp(`^\\s*${second}(?![\\p{L}])`, 'iu');
    const endsWithFirst = new RegExp(`(?<![\\p{L}])${first}\\s*$`, 'iu');
    const prevEndsWithFirst = new RegExp(`(?<![\\p{L}])${first}\\s*$`, 'iu');
    const nextStartsWithSecond = new RegExp(
      `^\\s*${second}(?![\\p{L}])`,
      'iu',
    );
    if (startsWithSecond.test(out) && prevEndsWithFirst.test(prevLine)) {
      out = out.replace(startsWithSecond, ' ');
    }
    if (endsWithFirst.test(out) && nextStartsWithSecond.test(nextLine)) {
      out = out.replace(endsWithFirst, ' ');
    }
  }
  return out;
}

function violationsIn(text: string): string[] {
  const c = ` ${clean(stripCorrectCompounds(text))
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

function scan(): Hit[] {
  const hits: Hit[] = [];
  const stringRe =
    /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  for (const p of walk(join(appRoot, 'src'))) {
    if (!/\.(ts|tsx)$/.test(p)) continue;
    const rel = relative(appRoot, p);
    const code = readFileSync(p, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    for (const m of code.matchAll(stringRe)) {
      const s = m[0].slice(1, -1);
      if (s.length < 3 || EXACT_IDENTIFIER_STRINGS.has(s)) continue;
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
  const mdFiles = [
    ...walk(join(appRoot, 'docs')).filter((p) => p.endsWith('.md')),
    join(appRoot, 'README.md'),
    join(appRoot, 'ROUTE-INVENTORY.md'),
  ];
  for (const p of mdFiles) {
    const rel = relative(appRoot, p);
    let inFence = false;
    const lines = readFileSync(p, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (line.trim().startsWith('```')) {
        inFence = !inFence;
        return;
      }
      if (inFence) return;
      const tokens = violationsIn(
        stripWrappedCompound(line, lines[i - 1] ?? '', lines[i + 1] ?? ''),
      );
      if (tokens.length > 0) {
        hits.push({
          file: rel,
          line: i + 1,
          tokens,
          text: line.trim().slice(0, 120),
        });
      }
    });
  }
  return hits;
}

describe('dot3027 tiếng Việt có dấu đầy đủ (src + docs)', () => {
  it('scanner bắt được chuỗi không dấu mẫu, bỏ qua chuỗi có dấu', () => {
    expect(violationsIn('khong duoc phep')).toContain('khong');
    expect(violationsIn('vui long nhap lai')).toContain('vui long');
    expect(violationsIn('Không được phép, vui lòng nhập lại')).toEqual([]);
    expect(violationsIn('Trang sau · Menu nhanh · Khoa cha')).toEqual([]);
    expect(violationsIn('/du-lieu-co-ban/danh-muc-thuoc')).toEqual([]);
    // Mẫu 3: cụm đúng chính tả qua được, dạng thiếu dấu trần vẫn bị
    // bắt (miễn trừ chỉ đúng cụm, không nới âm tiết).
    expect(violationsIn('Bộ dở dang, dinh dưỡng, vệ tinh')).toEqual([]);
    expect(violationsIn('dang nhap, quy dinh, tinh trang')).toEqual(
      expect.arrayContaining(['dang', 'dinh', 'tinh']),
    );
    // Khóa tra cứu bỏ dấu chỉ được bỏ qua khi khớp nguyên văn ở
    // scan(); bản thân scanner vẫn bắt các từ đó.
    expect(violationsIn('co so du lieu')).toContain('du lieu');
    expect(EXACT_IDENTIFIER_STRINGS.has('co so du lieu')).toBe(true);
    expect(EXACT_IDENTIFIER_STRINGS.has('Cơ sở dữ liệu')).toBe(false);
  });

  it('0 chuỗi tiếng Việt không dấu ngoài allowlist identifier', () => {
    const hits = scan();
    const bad = hits.filter(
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
});
