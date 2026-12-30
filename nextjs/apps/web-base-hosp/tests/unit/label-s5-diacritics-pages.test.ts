import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Slice S5 rà tiếng Việt có dấu (trang) web-base-hosp, base
 * V2.2 4405e8d26 (mẫu 3 full màn hình giữ nguyên).
 * Quy trình: Planning (quét string literal + JSX text toàn
 * src/app, trừ path S1 thanh-toan/danh-muc-phan-loai-phi,
 * S2 to-chuc/to-hop/combination-config.ts, S3
 * thanh-toan/phan-loai-phi/page.tsx; không đổi identifier/
 * route/key/API/enum, không sửa chuỗi kỹ thuật tiếng Anh
 * hợp lệ) -> Review (senior tự approve: bộ từ/cụm không dấu
 * chắc chắn kế thừa dot3027/dot3033 + cấm nhãn hiển thị
 * "Pinyin" theo bổ sung controller từ S2, allowlist rõ
 * identifier) -> Development (nhãn pym ở
 * du-lieu-co-ban/chan-doan: "Mã Pinyin" -> "Mã đầu chữ",
 * field pym giữ nguyên; cập nhật assertion nhãn tương ứng
 * ở dot1697/dot2509/dot2612 theo ngoại lệ controller cho
 * phép) -> Testing (guard này + targeted vitest các test
 * liên quan) -> Review (0 chuỗi thiếu dấu ngoài allowlist)
 * -> Publishing (commit local, không merge/push).
 *
 * Kết quả quét S5: 160 file src/app trong scope, 14.883
 * chuỗi/JSX text; tiếng Việt hiển thị đã có dấu đầy đủ,
 * chỉ còn 1 nhãn "Mã Pinyin" (đã sửa). Âm tiết hợp lệ
 * không dấu (Trang sau, Menu nhanh, Khoa cha, chung,
 * thanh toán, quan hệ...) không bị flag.
 */

// Âm tiết tiếng Việt khi viết đúng gần như luôn mang dấu
// (kế thừa dot3027/dot3033, loại trừ âm tiết hợp lệ không
// dấu: trang, danh, thanh, xem, khoa, menu, chung...).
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

// Nhãn hiển thị phiên âm Hán ngữ: đổi sang tiếng Việt
// ("Mã đầu chữ" cho field py/pym), field giữ nguyên.
const BANNED_LABELS = ['Pinyin'];

// Allowlist rõ ràng: chuỗi identifier nguyên văn, không phải
// văn bản hiển thị ('thuoc' là DuLieuIconName dùng ở các trang
// dữ liệu cơ bản, đổi sẽ vỡ icon key).
const IDENTIFIER_STRINGS = new Set(['thuoc']);

// Chuỗi câu ASCII thuần hợp lệ: tiếng Việt đúng không dấu,
// directive, dữ liệu ZZFAKE (kế thừa dot3033).
const ASCII_SENTENCE_ALLOW = new Set([
  'Khoa BHYT',
  'Khoa cha',
  'Khu theo khoa',
  'Menu cha',
  'Menu nhanh',
  'Theo khoa',
  'Trang khung',
  'Trang sau',
  'ZZFAKE mg/dL',
  'use client',
]);

// Path thuộc slice khác, ngoài scope S5.
const EXCLUDED = [
  'src/app/thanh-toan/danh-muc-phan-loai-phi',
  'src/app/to-chuc/to-hop/combination-config.ts',
  'src/app/thanh-toan/phan-loai-phi/page.tsx',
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
  for (const b of BANNED_LABELS) {
    if (text.includes(b)) out.push(b);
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

let cached: { hits: Hit[]; asciiSentences: Hit[] } | null = null;
function scan(): { hits: Hit[]; asciiSentences: Hit[] } {
  if (cached) return cached;
  const hits: Hit[] = [];
  const asciiSentences: Hit[] = [];
  const stringRe =
    /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  const sentenceRe = /^[A-Z][a-z]+(?: [a-z]+)+$|^[a-z]+(?: [a-z]+){2,}$/;
  for (const p of walk(join(appRoot, 'src', 'app'))) {
    if (!/\.(ts|tsx)$/.test(p)) continue;
    const rel = relative(appRoot, p);
    if (EXCLUDED.some((e) => rel === e || rel.startsWith(`${e}/`))) continue;
    const raw = readFileSync(p, 'utf8');
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    const check = (s: string, index: number) => {
      const line = code.slice(0, index).split('\n').length;
      const tokens = IDENTIFIER_STRINGS.has(s.trim())
        ? []
        : violationsIn(s);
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
  cached = { hits, asciiSentences };
  return cached;
}

describe('label-s5 tiếng Việt có dấu đầy đủ (src/app, trừ S1/S2/S3)', () => {
  it('scanner bắt được mẫu không dấu/Pinyin, bỏ qua có dấu/đúng không dấu', () => {
    expect(violationsIn('vui long dang nhap lai')).toContain('dang nhap');
    expect(violationsIn('Mã Pinyin')).toContain('Pinyin');
    expect(violationsIn('Vui lòng đăng nhập lại, mã đầu chữ')).toEqual([]);
    expect(violationsIn('Trang sau · Menu nhanh · Khoa cha')).toEqual([]);
  });

  it('nhãn pym chẩn đoán/phẫu thuật là "Mã đầu chữ", field pym giữ nguyên', () => {
    const page = readFileSync(
      join(appRoot, 'src/app/du-lieu-co-ban/chan-doan/page.tsx'),
      'utf8',
    );
    expect(page).toContain("{ name: 'pym', label: 'Mã đầu chữ'");
    expect(page).not.toContain('Pinyin');
  });

  it('0 chuỗi tiếng Việt thiếu dấu ngoài allowlist identifier', () => {
    const { hits } = scan();
    expect(
      hits.map((h) => `${h.file}:${h.line} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
  }, 60000);

  it('0 câu ASCII thuần ngoài allowlist trong src/app', () => {
    const { asciiSentences } = scan();
    expect(
      asciiSentences.map((h) => `${h.file}:${h.line} ${h.text}`),
    ).toEqual([]);
  }, 60000);
});
