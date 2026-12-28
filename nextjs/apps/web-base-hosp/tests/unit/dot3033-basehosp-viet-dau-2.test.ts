import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3033 slice tiếng Việt có dấu 2 (lệnh user 2026-12-29
 * 01:21 ICT), base V2.2 65cc2fe64, tiếp dot-3027 slice7.
 * Quy trình 6 bước: Planning (quét lại toàn portal bằng AST
 * string literal + JSX text + prose docs, gồm nội dung mới
 * ux/demo sau slice7; không đổi identifier/key/route/API
 * field/testid) -> Review (senior tự approve: mở rộng bộ
 * từ/cụm không dấu, thêm khóa chuỗi câu ASCII thuần + nhãn/
 * lỗi tiếng Anh hiển thị; allowlist rõ identifier/ví dụ dữ
 * liệu/thuật ngữ) -> Development -> Testing (FAIL-on-base ->
 * targeted PASS) -> Review -> Publishing (commit local cho
 * parent; không merge/push, HO71 không đụng).
 */

// Mở rộng từ dot3027: thêm âm tiết/cụm chắc chắn thiếu dấu.
const STRONG = new Set(
  (
    'khong duoc nguoi truong duong phuong huong tuong luong cuong ' +
    'chuyen truyen tuyen quyen nguyen thong dong cong long ' +
    'hong cang hang vang tinh dinh hinh lanh manh tien hien bien ' +
    'dien lien mien phien kien tuan chuan luan hoan toan doan dem ' +
    'them mem tot mot sach mach cach khach lich dich thich truoc ' +
    'buoc nuoc thuoc tuoi muoi cuoi duoi chiu hieu lieu thieu dieu ' +
    'kieu rieng xuong buon muon luon viec tiec biet thiet kiet ' +
    'chiec quoc dang neu hoac nhung cac moi xoa luu sua chon nhap ' +
    'xuat gui tim loc huy ket noi tai len vao rat hon nhat nua roi ' +
    'vua sap bot phai gioi thieu pham kich huong kiem'
  ).split(' '),
);

const PHRASES = [
  'vui long', 'that bai', 'thanh cong', 'bat buoc', 'hop le',
  'du lieu', 'nguoi dung', 'mat khau', 'dang nhap', 'dang xuat',
  'tim kiem', 'them moi', 'cap nhat', 'xac nhan', 'thong bao',
  'canh bao', 'trang thai', 'danh sach', 'chi tiet', 'dia chi',
  'dien thoai', 'ghi chu', 'vai tro', 'nhan vien', 'benh vien',
  'to chuc', 'he thong', 'quan tri', 'cai dat', 'cau hinh',
  'bao cao', 'thong ke', 'lich su', 'het han', 'tu choi',
  'cho phep', 'kiem tra', 'ket qua', 'so luong', 'don vi',
  'dich vu', 'danh muc', 'phan quyen', 'tai khoan', 'khong the',
  'chua duoc', 'hay chon', 'hay nhap', 'nhap lai', 'thu lai',
  'quay lai', 'tiep tuc', 'hoan thanh', 'dang tai', 'xu ly',
  'gap loi', 'truy cap', 'ho ten', 'ngay sinh', 'gioi tinh',
  'phong ban', 'gia ban', 'ton kho', 'han su dung', 'quyet dinh',
  'van ban', 'thong tu', 'nghi dinh', 'da xoa', 'da luu',
  'san pham', 'kich ban', 'huong dan', 'dang ky', 'bat dau',
  'ket thuc', 'su dung', 'noi dung', 'chuc nang', 'ung dung',
  'benh nhan', 'kham benh', 'dieu tri', 'xet nghiem', 'chan doan',
  'phau thuat', 'cap cuu', 'noi tru', 'ngoai tru', 'bao hiem',
  'thanh toan', 'hoa don', 'bien lai', 'chung tu', 'luu tru',
];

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
  {
    file: 'docs/data-counts-matrix.md',
    token: 'len',
    reason: 'tên thuộc tính JS length viết tắt "len dòng", không phải tiếng Việt thiếu dấu',
  },
  {
    file: 'docs/ux-redesign-senior-approve.md',
    token: 'huy',
    reason: '"huy hiệu" là tiếng Việt đúng không dấu',
  },
];

// Chuỗi câu ASCII thuần được phép: tiếng Việt đúng không dấu,
// directive, dữ liệu ZZFAKE. Mọi câu ASCII khác = nghi nhãn/lỗi
// tiếng Anh hoặc tiếng Việt thiếu dấu, phải rà tay.
const ASCII_SENTENCE_ALLOW = new Set([
  'Khoa BHYT',
  'Khoa cha',
  'Khu theo khoa',
  'Menu cha',
  'Menu nhanh',
  'Trang khung',
  'Trang sau',
  'ZZFAKE mg/dL',
  'use client',
]);

// Nhãn/lỗi tiếng Anh đã dịch ở dot-3033, khóa không tái phát.
const ENGLISH_BANNED = [
  'Account:',
  'Session store timeout',
  'Session store write failed',
  'Redis timeout',
  'missing redis config',
  'payload bigint',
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

let cached: { hits: Hit[]; asciiSentences: Hit[]; english: Hit[] } | null = null;
function scan(): { hits: Hit[]; asciiSentences: Hit[]; english: Hit[] } {
  if (cached) return cached;
  const hits: Hit[] = [];
  const asciiSentences: Hit[] = [];
  const english: Hit[] = [];
  const stringRe =
    /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  const sentenceRe = /^[A-Z][a-z]+(?: [a-z]+)+$|^[a-z]+(?: [a-z]+){2,}$/;
  for (const p of walk(join(appRoot, 'src'))) {
    if (!/\.(ts|tsx)$/.test(p)) continue;
    const rel = relative(appRoot, p);
    const raw = readFileSync(p, 'utf8');
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    const check = (s: string, index: number) => {
      const line = code.slice(0, index).split('\n').length;
      const tokens = violationsIn(s);
      if (tokens.length > 0) {
        hits.push({ file: rel, line, tokens, text: s.slice(0, 120) });
      }
      const t = s.trim();
      if (
        /^[ -~]*$/.test(t) &&
        sentenceRe.test(t) &&
        !ASCII_SENTENCE_ALLOW.has(t)
      ) {
        asciiSentences.push({ file: rel, line, tokens: [], text: t });
      }
      for (const banned of ENGLISH_BANNED) {
        if (s.includes(banned)) {
          english.push({ file: rel, line, tokens: [banned], text: s.slice(0, 120) });
        }
      }
    };
    for (const m of code.matchAll(stringRe)) {
      const s = m[0].slice(1, -1);
      if (s.length >= 3) check(s, m.index);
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
  const mdFiles = [
    ...walk(join(appRoot, 'docs')).filter((p) => p.endsWith('.md')),
    join(appRoot, 'README.md'),
    join(appRoot, 'ROUTE-INVENTORY.md'),
  ];
  for (const p of mdFiles) {
    const rel = relative(appRoot, p);
    let inFence = false;
    readFileSync(p, 'utf8')
      .split('\n')
      .forEach((line, i) => {
        if (line.trim().startsWith('```')) {
          inFence = !inFence;
          return;
        }
        if (inFence) return;
        const tokens = violationsIn(line);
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
  cached = { hits, asciiSentences, english };
  return cached;
}

describe('dot3033 tiếng Việt có dấu đầy đủ vòng 2 (src + docs)', () => {
  it('scanner mở rộng bắt được mẫu không dấu, bỏ qua có dấu/đúng không dấu', () => {
    expect(violationsIn('vui long dang nhap lai')).toContain('dang nhap');
    expect(violationsIn('san pham nay chua duoc kiem tra')).toContain('san pham');
    expect(violationsIn('Vui lòng đăng nhập lại, sản phẩm đã được kiểm tra')).toEqual([]);
    expect(violationsIn('Trang sau · Menu nhanh · Khoa cha')).toEqual([]);
  });

  it('0 chuỗi tiếng Việt không dấu ngoài allowlist identifier/dữ liệu', () => {
    const { hits } = scan();
    const bad = hits.filter(
      (h) =>
        !h.tokens.every((t) =>
          ALLOWLIST.some((a) => a.file === h.file && a.token === t),
        ),
    );
    expect(
      bad.map((h) => `${h.file}:${h.line} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
  }, 60000);

  it('allowlist không stale: mọi mục còn tồn tại thật', () => {
    const { hits } = scan();
    for (const a of ALLOWLIST) {
      expect(
        hits.some((h) => h.file === a.file && h.tokens.includes(a.token)),
        `${a.file} ${a.token}: ${a.reason}`,
      ).toBe(true);
    }
  }, 60000);

  it('0 câu ASCII thuần ngoài allowlist và 0 nhãn/lỗi tiếng Anh đã dịch', () => {
    const { asciiSentences, english } = scan();
    expect(
      asciiSentences.map((h) => `${h.file}:${h.line} ${h.text}`),
    ).toEqual([]);
    expect(
      english.map((h) => `${h.file}:${h.line} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
  }, 60000);
});
