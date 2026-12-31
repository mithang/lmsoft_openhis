import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 50 slice S5 (web-base-web): rà soát tiếng Việt có dấu +
 * 0 CJK, ưu tiên chữ hiển thị trong 38 tệp page.tsx trong src/app
 * và thông điệp trong src/lib, nền V2.2 6c9583fc8. Quy
 * trình sáu bước (chi tiết docs/round50-s5-workflow.md):
 * Planning (quét toàn src 167 tệp cho CJK/ký tự ẩn/NFC; trích
 * riêng 38 page.tsx: 416 dạng nhãn qua khóa
 * label/title/placeholder/aria-label/alt/intro/description/
 * note/positiveInteger/keywordPlaceholder/body/heading cộng
 * giá trị valueLabels và 142 dạng chữ JSX phân biệt; trích
 * thông điệp lib qua vị trí Error/message/error/detail/
 * reason/return trong 57 tệp lib, 83 dạng câu từ 3 từ trở
 * lên; đối chiếu âm tiết/cụm thiếu dấu, từ mượn giao diện,
 * đặt dấu thanh kiểu cũ, tồn kho ASCII) ->
 * Review (senior tự approve: audit thật cho 0 chuỗi thiếu
 * dấu, 0 CJK, 0 ký tự ẩn, toàn src NFC; ASCII còn lại ở
 * page chỉ là Chung/Khoa/Khoa cha/Khoa BHYT (âm tiết hợp lệ
 * không dấu), Email/Fax/WeChat (thuật ngữ/tên riêng trường
 * gốc), ICD-10 (mã phân loại), Khu theo khoa/Trang sau/VH/i/
 * Viet HIS/IDENTITY_SIG_INVALID ở chữ JSX; thông điệp lib
 * mọi câu từ 3 từ đều có dấu, phần ASCII trong câu chỉ là
 * tên biến môi trường BFF_SESSION_SECRET/SVC_NEXTJS_*,
 * AUTHCENTER_URL... và thuật ngữ JSON/symbol/BigInt/Date/
 * Map/Set/Redis/API — không sửa chuỗi hiển thị nào, sửa bừa
 * tên riêng/mã kỹ thuật sẽ sai nhận diện và phạm vi; thay
 * vào đó khóa guard đúng hai bề mặt vòng 47-49 chưa khóa
 * riêng: nhãn page qua khóa mở rộng + valueLabels + chữ JSX
 * theo tồn kho ASCII có lý do, và thông điệp lib theo vị
 * trí phát thông điệp kèm luật mọi câu dài phải có dấu) ->
 * Development (chỉ thêm tệp kiểm tra này và tài liệu của
 * mình; không đổi mã định danh, khóa, route, chuỗi hiển thị,
 * Shell.tsx, globals.css hay tệp của S1-S4) ->
 * Testing (targeted vitest tệp này + guard vòng 49, không
 * next build, không đăng nhập thật) ->
 * Review (quét lại 0 vi phạm, tồn kho ASCII không stale,
 * diff chỉ tệp kiểm tra + tài liệu, symlink node_modules
 * không đưa vào commit) ->
 * Publishing (commit local cho parent; không hợp nhất, không
 * đẩy mã, HO71 không đụng).
 */

const srcRoot = join(process.cwd(), 'src');
const appRoot = join(srcRoot, 'app');
const libRoot = join(srcRoot, 'lib');

// Âm tiết tiếng Việt khi viết đúng gần như luôn mang dấu; xuất
// hiện dạng không dấu trong chuỗi hiển thị là thiếu dấu. Âm
// tiết hợp lệ không dấu phổ biến (khoa, trang, chung, xem,
// thanh, quan, danh, theo, trong, khi, hay, chi, cung, bao,
// vui, quay, sau, khu...) không nằm ở đây, chỉ bắt qua cụm rõ
// nghĩa bên dưới để tránh báo nhầm.
const STRONG = new Set(
  (
    'khong duoc nguoi truong duong phuong huong tuong luong cuong ' +
    'chuyen truyen tuyen quyen nguyen thong dong cong hong cang hang ' +
    'vang tinh dinh hinh lanh manh tien hien bien dien lien mien ' +
    'phien kien tuan chuan luan hoan toan doan dem them mem tot mot ' +
    'sach mach cach khach lich dich thich truoc buoc nuoc thuoc tuoi ' +
    'muoi cuoi duoi chiu hieu lieu thieu dieu kieu rieng xuong buon ' +
    'muon luon viec tiec biet thiet kiet chiec quoc dang viet benh ' +
    'nghiem xuat nhap chon luu xoa nhan phan khop luoi rac chuoi ' +
    'thuan muc thuc phuc luc cuc duc vuc buc chuc suc tuc dia nghia ' +
    'huu giu cua voi den tren ngoai giua neu chua cac nhung bon tam ' +
    'chin tram nghin trieu chieu toi som cham xau dep lon nho thap ' +
    'dai rong hep thua chinh phu khau kiem sua huy gui that bai loi'
  ).split(' '),
);

// Cụm rõ nghĩa khi thiếu dấu, bắt cả âm tiết hợp lệ đứng riêng.
const PHRASES = [
  'dang nhap', 'mat khau', 'tim kiem', 'du lieu', 'co so',
  'danh muc', 'quan tri', 'nguoi dung', 'ung dung', 'tu dien',
  'gioi thieu', 'phuc hoi', 'trang chu', 'trang truoc', 'quay lai',
  'vui long', 'khong tim thay', 'bao hiem y te', 'kham benh',
  'chua benh', 'dieu tri', 'benh nhan', 'bac si', 'y ta',
  'thu phi', 'thanh toan', 'hoa don', 'chung tu', 'so sach',
  'bao cao', 'thong ke', 'cau hinh', 'he thong', 'phan quyen',
  'vai tro', 'phien dang nhap', 'dang xuat', 'doi mat khau',
  'quen mat khau', 'luu thay doi', 'xoa du lieu', 'them moi',
  'chinh sua', 'cap nhat', 'tai lai', 'dang tai', 'thanh cong',
  'that bai', 'ma loi', 'khu benh', 'don vi', 'gia tri',
  'thoi gian', 'trang thai', 'hieu luc', 'bat buoc', 'hop le',
];

// Từ mượn tiếng Anh trong giao diện; tên riêng/thuật ngữ chuẩn
// (Viet HIS, Base Web, Email, Fax, WeChat, BHYT) ở allowlist
// hoặc bị loại khỏi câu trước khi đối chiếu.
const ENGLISH = new Set(
  (
    'login logout search save delete edit create update cancel submit ' +
    'loading error success warning please select required invalid ' +
    'password username home back next previous users roles session ' +
    'sessions settings profile account dashboard welcome hello'
  ).split(' '),
);

// Tên riêng/thuật ngữ/mã kỹ thuật được phép đứng trong câu
// hiển thị; loại khỏi câu trước khi bắt thiếu dấu/từ mượn.
// Tên biến môi trường dạng CHU_HOA_GACH_DUOI loại theo mẫu.
const TECH_TOKENS = [
  'Viet HIS', 'Base Web', 'Newtouch', 'Apache License', 'SQL Server',
  'MySQL', 'Oracle', 'SQLite', 'Access', 'Aspirin', 'WeChat', 'BHYT',
  'ICD-10', 'IDENTITY_SIG_INVALID', 'API', 'JSON', 'symbol', 'BigInt',
  'bigint', 'Date', 'Map', 'Set', 'Redis', 'Sett', 'ItemsData',
  'SubmitForm', 'DeleteForm', 'ISysItemsRepository',
  'ISysItemsDetailRepository', 'email', 'fax',
];

// Nhãn ASCII trong page.tsx đúng hiện trạng, kèm lý do; mục
// nào không còn xuất hiện là stale và phải xóa, mục mới xuất
// hiện ngoài danh sách là vi phạm cần rà soát.
const PAGE_LABEL_ASCII: Record<string, string> = {
  Chung: 'âm tiết hợp lệ không dấu',
  Email: 'thuật ngữ chuẩn',
  Fax: 'thuật ngữ chuẩn',
  'ICD-10': 'mã phân loại bệnh quốc tế',
  Khoa: 'âm tiết hợp lệ không dấu',
  'Khoa BHYT': 'khoa + viết tắt bảo hiểm y tế',
  'Khoa cha': 'âm tiết hợp lệ không dấu',
  WeChat: 'tên riêng trường gốc của cơ sở',
};

// Chữ JSX ASCII trong page.tsx đúng hiện trạng, kèm lý do.
const PAGE_JSX_ASCII: Record<string, string> = {
  IDENTITY_SIG_INVALID: 'mã kỹ thuật hiện trong thẻ code',
  'Khu theo khoa': 'âm tiết hợp lệ không dấu',
  'Trang sau': 'âm tiết hợp lệ không dấu',
  VH: 'chữ tắt trang trí, aria-hidden',
  'Viet HIS': 'tên riêng hệ thống',
  i: 'ký tự trang trí, aria-hidden',
};

const CJK =
  /[\u1100-\u11FF\u2E80-\u31EF\u31F0-\u31FF\u3200-\u32FF\u3300-\u33FF\u3400-\u4DBF\u4E00-\u9FFF\uA960-\uA97F\uAC00-\uD7AF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]|\u{20000}-\u{2FA1F}/u;
const HIDDEN = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF\uFFFD]/;

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out.sort();
}

function stripComments(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/^\s*\/\/.*$/gm, ' ');
}

function stripTech(s: string): string {
  let out = s.replace(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g, ' ');
  for (const token of TECH_TOKENS) out = out.replaceAll(token, ' ');
  return out;
}

function violationsIn(raw: string): string[] {
  const lower = ` ${stripTech(raw).toLowerCase()} `;
  const words = lower.match(/[a-z]+/g) ?? [];
  const bad = words.filter((w) => STRONG.has(w) || ENGLISH.has(w));
  for (const phrase of PHRASES) {
    if (lower.includes(` ${phrase} `) || lower.includes(` ${phrase},`) ||
        lower.includes(` ${phrase}.`) || lower.includes(` ${phrase}:`)) {
      bad.push(phrase);
    }
  }
  return [...new Set(bad)];
}

function hasDiacritic(s: string): boolean {
  return /[^\x00-\x7F]/.test(s) && /[À-ỹĐđ]/.test(s);
}

interface Found {
  file: string;
  text: string;
  kind: 'label' | 'jsx' | 'message';
}

const LABEL_KEYS =
  'label|title|placeholder|aria-label|alt|eyebrow|caption|' +
  'keywordPlaceholder|selectLabel|intro|description|note|' +
  'positiveInteger|body|heading|subtitle|emptyText|confirmText|' +
  'message|error|detail|reason|hint|helperText|submitLabel|' +
  'cancelLabel|searchLabel';

function collectPages(): { pages: string[]; found: Found[] } {
  const pages = walk(appRoot).filter((f) => f.endsWith('page.tsx'));
  const found: Found[] = [];
  for (const p of pages) {
    const code = stripComments(readFileSync(p, 'utf8'));
    const rel = relative(srcRoot, p);
    const labelRe = new RegExp(
      `\\b(?:${LABEL_KEYS})\\s*[:=]\\s*['"]([^'"]*)['"]`, 'g',
    );
    for (const m of code.matchAll(labelRe)) {
      if (m[1].trim()) found.push({ file: rel, text: m[1].trim(), kind: 'label' });
    }
    // Giá trị hiển thị trong valueLabels (ánh xạ mã -> nhãn).
    for (const m of code.matchAll(/valueLabels\s*:\s*\{([^}]*)\}/g)) {
      for (const v of m[1].matchAll(/:\s*'([^']*)'/g)) {
        if (v[1].trim()) found.push({ file: rel, text: v[1].trim(), kind: 'label' });
      }
    }
    for (const m of code.matchAll(/>([^<>{}]+)</g)) {
      const s = m[1].replace(/\s+/g, ' ').trim();
      if (s && /[A-Za-zÀ-ỹ]/.test(s) && !/[;()=?:]/.test(s)) {
        found.push({ file: rel, text: s, kind: 'jsx' });
      }
    }
  }
  return { pages, found };
}

function collectLibMessages(): { files: string[]; found: Found[] } {
  const files = walk(libRoot).filter((f) => extname(f) === '.ts');
  const found: Found[] = [];
  for (const p of files) {
    const code = stripComments(readFileSync(p, 'utf8'));
    const rel = relative(srcRoot, p);
    const patterns = [
      /(?:new Error|throw new Error|Error)\s*\(\s*['"`]([^'"`]+)['"`]/g,
      /\b(?:message|error|detail|reason|notice|title|label|description)\s*:\s*['"`]([^'"`]+)['"`]/g,
      /return\s+['"`]([^'"`]{3,})['"`]/g,
    ];
    for (const re of patterns) {
      for (const m of code.matchAll(re)) {
        found.push({ file: rel, text: m[1].trim(), kind: 'message' });
      }
    }
  }
  return { files, found };
}

// Câu thông điệp thật: từ 3 từ trở lên sau khi bỏ nội suy,
// không phải chuỗi cookie/đường dẫn/mã dựng ngày tháng.
function libSentences(): Found[] {
  const { found } = collectLibMessages();
  return found.filter((f) => {
    if (/HttpOnly|padStart/.test(f.text) || f.text.startsWith('/')) return false;
    const plain = f.text.replace(/\$\{[^}]*\}/g, ' ');
    return (plain.match(/[A-Za-zÀ-ỹ]+/g) ?? []).length >= 3;
  });
}

describe('vòng 50 S5 tiếng Việt có dấu + 0 CJK: page.tsx và thông điệp lib', () => {
  it('quét đủ 38 page.tsx và 58 tệp lib, trích đủ nhãn/chữ JSX/thông điệp', () => {
    const { pages, found } = collectPages();
    expect(pages.length).toBe(38);
    const labels = found.filter((f) => f.kind === 'label');
    const jsx = found.filter((f) => f.kind === 'jsx');
    expect(new Set(labels.map((f) => f.text)).size).toBeGreaterThanOrEqual(420);
    expect(labels.length).toBeGreaterThanOrEqual(950);
    expect(new Set(jsx.map((f) => f.text)).size).toBeGreaterThanOrEqual(130);
    const { files } = collectLibMessages();
    // Vòng 52 S1: 57 -> 58 vì src/lib/tree-node-schema.ts thêm ở
    // vòng 50 S4 sau khi số đếm này chốt; vẫn khóa đúng số tệp.
    expect(files.length).toBe(58);
    expect(files.some((f) => f.endsWith('src/lib/tree-node-schema.ts'))).toBe(true);
    const sentences = libSentences();
    expect(new Set(sentences.map((f) => f.text)).size).toBeGreaterThanOrEqual(70);
    expect(new Set(sentences.map((f) => f.file)).size).toBeGreaterThanOrEqual(20);
  });

  it('page.tsx: 0 nhãn/chữ JSX thiếu dấu hoặc từ mượn ngoài allowlist', () => {
    const { found } = collectPages();
    const bad = found
      .filter((f) => !(f.text in PAGE_LABEL_ASCII) && !(f.text in PAGE_JSX_ASCII))
      .map((f) => ({ ...f, v: violationsIn(f.text) }))
      .filter((f) => f.v.length > 0);
    expect(bad).toEqual([]);
  });

  it('page.tsx: tồn kho ASCII của nhãn và chữ JSX đúng allowlist, không stale', () => {
    const { found } = collectPages();
    const asciiOf = (kind: Found['kind']) => [...new Set(
      found.filter((f) => f.kind === kind).map((f) => f.text)
        .filter((t) => /^[ -~]+$/.test(t) && /[A-Za-z]/.test(t)),
    )].sort();
    expect(asciiOf('label')).toEqual(Object.keys(PAGE_LABEL_ASCII).sort());
    expect(asciiOf('jsx')).toEqual(Object.keys(PAGE_JSX_ASCII).sort());
    for (const allow of [PAGE_LABEL_ASCII, PAGE_JSX_ASCII]) {
      for (const reason of Object.values(allow)) {
        expect(reason.length).toBeGreaterThan(3);
      }
    }
  });

  it('lib: mọi câu thông điệp từ 3 từ đều có dấu, 0 thiếu dấu/từ mượn', () => {
    const sentences = libSentences();
    expect(sentences.filter((f) => !hasDiacritic(f.text))).toEqual([]);
    const bad = sentences
      .map((f) => ({ ...f, v: violationsIn(f.text) }))
      .filter((f) => f.v.length > 0);
    expect(bad).toEqual([]);
  });

  it('toàn src: 0 CJK rộng, 0 ký tự ẩn/U+FFFD, tệp chữ chuẩn NFC', () => {
    const files = walk(srcRoot);
    expect(files.length).toBeGreaterThanOrEqual(167);
    for (const p of files) {
      if (!['.ts', '.tsx', '.css', '.svg'].includes(extname(p))) continue;
      const raw = readFileSync(p, 'utf8');
      const rel = relative(srcRoot, p);
      expect(CJK.test(raw), `CJK: ${rel}`).toBe(false);
      expect(HIDDEN.test(raw), `ký tự ẩn: ${rel}`).toBe(false);
      expect(raw.normalize('NFC'), `không NFC: ${rel}`).toBe(raw);
    }
  });

  it('không đặt dấu thanh kiểu cũ trong nhãn page và thông điệp lib', () => {
    const oldTone = /(?:^|\s)\S*(?:oà|oá|oả|oã|oạ|oè|oé|oẻ|oẽ|oẹ)(?:\s|$|[.,:;!?])/i;
    const { found } = collectPages();
    expect(found.filter((f) => oldTone.test(f.text))).toEqual([]);
    expect(libSentences().filter((f) => oldTone.test(f.text))).toEqual([]);
  });

  it('bộ quét tự chứng minh: bắt mẫu sai, bỏ qua mẫu đúng và kỹ thuật', () => {
    expect(violationsIn('Dang nhap khong thanh cong, vui long thu lai'))
      .toEqual(expect.arrayContaining(['dang', 'khong', 'vui long']));
    expect(violationsIn('Please login to search users'))
      .toEqual(expect.arrayContaining(['please', 'login', 'search', 'users']));
    expect(violationsIn('Tham so phan trang nguoi dung khong hop le'))
      .toEqual(expect.arrayContaining(['phan', 'nguoi', 'khong', 'hop le']));
    expect(violationsIn('Đăng nhập không thành công, vui lòng thử lại')).toEqual([]);
    expect(violationsIn('Thiếu cấu hình BFF_SESSION_SECRET riêng cho môi trường vận hành thật'))
      .toEqual([]);
    expect(violationsIn('Thiếu cấu hình SVC_NEXTJS_PASSWORD (mật khẩu tài khoản dịch vụ)'))
      .toEqual([]);
    expect(violationsIn('Dữ liệu gửi đi chứa đối tượng không phải đối tượng thuần (Date/Map/Set/lớp)'))
      .toEqual([]);
    expect(violationsIn('Khoa BHYT')).toEqual([]);
    expect(hasDiacritic('Phiên đăng nhập không hợp lệ')).toBe(true);
    expect(hasDiacritic('Phien dang nhap khong hop le')).toBe(false);
    expect(CJK.test('管理')).toBe(true);
    expect(CJK.test('Quản trị')).toBe(false);
  });
});
