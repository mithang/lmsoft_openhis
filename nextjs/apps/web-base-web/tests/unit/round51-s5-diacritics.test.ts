import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 51 slice S5 (web-base-web): rà soát tiếng Việt có dấu +
 * 0 CJK, ưu tiên src/app ngoài page.tsx và thông điệp lỗi,
 * nền V2.2 1bef334f2. Quy trình sáu bước (chi tiết
 * docs/round51-s5-workflow.md):
 * Planning (quét 51 tệp: 35 route.ts trong src/app/api, 14 tệp
 * .tsx ngoài page.tsx gồm client component/error/not-found/
 * layout, manifest.ts, layout.tsx và src/middleware.ts; trích
 * thông điệp lỗi route/middleware qua trường error/message/
 * detail/reason và câu dự phòng friendlyErrorMessage, chữ hiển
 * thị .tsx qua khóa nhãn/thuộc tính/chữ JSX/setError/throw/
 * return/errorText, siêu dữ liệu layout/manifest; đối chiếu âm
 * tiết/cụm thiếu dấu, từ mượn giao diện, dấu thanh kiểu cũ,
 * tồn kho ASCII, CJK/ký tự ẩn/NFC) ->
 * Review (senior tự approve: audit thật cho 0 chuỗi thiếu dấu,
 * 0 CJK, 0 ký tự ẩn, toàn bề mặt NFC; ASCII còn lại chỉ là tên
 * riêng Base Web/Viet HIS, huy hiệu VH và âm tiết hợp lệ không
 * dấu Khoa/Trang/Trang sau/Xem — không sửa chuỗi hiển thị nào,
 * sửa bừa tên riêng sẽ sai nhận diện; thay vào đó khóa guard
 * đúng bề mặt vòng 47-50 chưa khóa riêng: route/middleware
 * ngoài page.tsx, client component trong src/app, trang lỗi/
 * không tìm thấy, layout/manifest) ->
 * Development (chỉ thêm tệp kiểm tra này và tài liệu của mình;
 * không đổi mã định danh, khóa, route, chuỗi hiển thị,
 * Shell.tsx, globals.css, src/lib hay components của S1-S4) ->
 * Testing (targeted vitest tệp này + guard vòng 50, không
 * next build, không đăng nhập thật) ->
 * Review (quét lại 0 vi phạm, tồn kho ASCII không stale, diff
 * chỉ tệp kiểm tra + tài liệu, symlink node_modules không đưa
 * vào commit) ->
 * Publishing (commit local cho parent; không hợp nhất, không
 * đẩy mã, HO71 không đụng).
 */

const srcRoot = join(process.cwd(), 'src');
const appRoot = join(srcRoot, 'app');

// Âm tiết tiếng Việt khi viết đúng gần như luôn mang dấu; xuất
// hiện dạng không dấu trong chuỗi hiển thị là thiếu dấu. Âm
// tiết hợp lệ không dấu phổ biến (khoa, trang, xem, chung,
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
  'may chu', 'ket noi', 'tong quan', 'chi tiet', 'danh sach',
];

// Từ mượn tiếng Anh trong giao diện; tên riêng/thuật ngữ chuẩn
// (Viet HIS, Base Web, BHYT, API, HTTP) ở allowlist hoặc bị
// loại khỏi câu trước khi đối chiếu.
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
  'Viet HIS', 'Base Web', 'BHYT', 'ICD-10', 'API', 'HTTP', 'JSON',
  'BaseAPI', 'username',
];

// Chữ hiển thị ASCII trong .tsx ngoài page.tsx đúng hiện
// trạng, kèm lý do; mục nào không còn xuất hiện là stale và
// phải xóa, mục mới xuất hiện ngoài danh sách là vi phạm.
const TSX_ASCII: Record<string, string> = {
  'Base Web': 'tên riêng cổng trong siêu dữ liệu layout',
  Khoa: 'âm tiết hợp lệ không dấu',
  Trang: 'âm tiết hợp lệ không dấu',
  'Trang sau': 'âm tiết hợp lệ không dấu',
  VH: 'huy hiệu thương hiệu, aria-hidden',
  Xem: 'âm tiết hợp lệ không dấu',
};

// Siêu dữ liệu ASCII (layout/manifest) đúng hiện trạng.
const META_ASCII: Record<string, string> = {
  'Base Web': 'tên riêng cổng (short_name/title)',
};

// Câu dài không dấu duy nhất được phép: dòng thương hiệu gồm
// hai tên riêng, không phải câu tiếng Việt.
const NO_DIACRITIC_SENTENCES: Record<string, string> = {
  'Viet HIS — Base Web': 'dòng thương hiệu, hai tên riêng',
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
  const plain = raw.replace(/\$\{[^}]*\}/g, ' ');
  const lower = ` ${stripTech(plain).toLowerCase()} `;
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

function wordCount(s: string): number {
  const plain = s.replace(/\$\{[^}]*\}/g, ' ');
  return (plain.match(/[A-Za-zÀ-ỹ]+/g) ?? []).length;
}

interface Found {
  file: string;
  text: string;
  kind: 'message' | 'display' | 'meta';
}

// Bề mặt vòng 51: mọi tệp .ts/.tsx trong src/app ngoài
// page.tsx, cộng src/middleware.ts. Không gồm src/lib (S1/S4)
// và src/components (S3).
function surfaceFiles(): string[] {
  const app = walk(appRoot).filter(
    (f) => ['.ts', '.tsx'].includes(extname(f)) && !f.endsWith('page.tsx'),
  );
  return [...app, join(srcRoot, 'middleware.ts')].sort();
}

const LABEL_KEYS =
  'label|title|placeholder|aria-label|alt|eyebrow|caption|header|' +
  'keywordPlaceholder|selectLabel|intro|description|note|body|' +
  'heading|subtitle|emptyText|emptyTitle|emptyDescription|' +
  'confirmText|hint|helperText|submitLabel|cancelLabel|searchLabel';

function collect(): { files: string[]; found: Found[] } {
  const files = surfaceFiles();
  const found: Found[] = [];
  const push = (file: string, text: string, kind: Found['kind']) => {
    const t = text.replace(/\s+/g, ' ').trim();
    if (t && /[A-Za-zÀ-ỹ]/.test(t)) found.push({ file, text: t, kind });
  };
  for (const p of files) {
    const code = stripComments(readFileSync(p, 'utf8'));
    const rel = relative(srcRoot, p);
    const isRoute = rel.includes(`${join('app', 'api')}`) || rel === 'middleware.ts';
    const isTsx = extname(p) === '.tsx';
    const isMeta = rel === join('app', 'layout.tsx') || rel === join('app', 'manifest.ts');

    if (isRoute) {
      // Thông điệp lỗi trả cho người dùng qua trường JSON.
      for (const m of code.matchAll(
        /\b(?:error|message|detail|reason)\s*:\s*['"`]([^'"`]+)['"`]/g,
      )) push(rel, m[1], 'message');
    }
    // Câu dự phòng khi lỗi gốc không đọc được, ở cả route và
    // client component: luôn là chữ người dùng thấy.
    for (const m of code.matchAll(
      /friendlyErrorMessage\([^,]+,\s*'([^']+)'\)/g,
    )) push(rel, m[1], 'message');

    if (isTsx) {
      const labelRe = new RegExp(
        `\\b(?:${LABEL_KEYS})\\s*[:=]\\s*['"]([^'"]*)['"]`, 'g',
      );
      for (const m of code.matchAll(labelRe)) push(rel, m[1], 'display');
      for (const m of code.matchAll(/>([^<>{}]+)</g)) {
        if (!/[;()=?:]/.test(m[1])) push(rel, m[1], 'display');
      }
      for (const m of code.matchAll(
        /(?:setError|setMessage|setNotice|throw new Error|new Error)\s*\(\s*['"`]([^'"`]+)['"`]/g,
      )) push(rel, m[1], 'message');
      // Hàm hiển thị trạng thái trả nhãn trực tiếp.
      for (const m of code.matchAll(/return\s+'([^']+)'/g)) {
        push(rel, m[1], 'display');
      }
      // Câu dự phòng trong errorText(...) (kể cả nhánh điều kiện).
      for (const m of code.matchAll(/errorText\(([\s\S]*?)\)\s*[,)]/g)) {
        for (const lit of m[1].matchAll(/'([^']+)'/g)) {
          if (wordCount(lit[1]) >= 3) push(rel, lit[1], 'message');
        }
      }
      // Mẫu câu hiển thị có nội suy (aria-label, thông báo lỗi).
      for (const m of code.matchAll(/`([^`\n]{4,})`/g)) {
        if (m[1].includes(' ') && /[À-ỹ]/.test(m[1])) {
          push(rel, m[1], 'display');
        }
      }
    }

    if (isMeta) {
      for (const m of code.matchAll(
        /\b(?:title|description|short_name)\s*:\s*'([^']+)'/g,
      )) push(rel, m[1], 'meta');
      if (rel.endsWith('manifest.ts')) {
        for (const m of code.matchAll(/\bname\s*:\s*'([^']+)'/g)) {
          push(rel, m[1], 'meta');
        }
      }
    }
  }
  return { files, found };
}

describe('vòng 51 S5 tiếng Việt có dấu + 0 CJK: src/app ngoài page.tsx và thông điệp lỗi', () => {
  it('quét đủ bề mặt 51 tệp và trích đủ thông điệp/chữ hiển thị/siêu dữ liệu', () => {
    const { files, found } = collect();
    expect(files.length).toBe(51);
    const routes = files.filter((f) => f.endsWith('route.ts'));
    expect(routes.length).toBe(35);
    const tsx = files.filter((f) => f.endsWith('.tsx'));
    expect(tsx.length).toBe(14);
    const distinct = (kind: Found['kind']) =>
      new Set(found.filter((f) => f.kind === kind).map((f) => f.text)).size;
    expect(distinct('message')).toBeGreaterThanOrEqual(30);
    expect(distinct('display')).toBeGreaterThanOrEqual(100);
    expect(distinct('meta')).toBeGreaterThanOrEqual(4);
    // Thông điệp lỗi phải đến từ nhiều route khác nhau, không
    // chỉ một tệp (chống bộ quét thoái hóa thành rỗng).
    const msgFiles = new Set(
      found.filter((f) => f.kind === 'message').map((f) => f.file),
    );
    expect(msgFiles.size).toBeGreaterThanOrEqual(15);
  });

  it('0 chuỗi thiếu dấu hoặc từ mượn ngoài allowlist trên toàn bề mặt', () => {
    const { found } = collect();
    const bad = found
      .filter((f) => !(f.text in TSX_ASCII) && !(f.text in META_ASCII) &&
        !(f.text in NO_DIACRITIC_SENTENCES))
      .map((f) => ({ ...f, v: violationsIn(f.text) }))
      .filter((f) => f.v.length > 0);
    expect(bad).toEqual([]);
  });

  it('mọi thông điệp lỗi từ 2 từ và câu hiển thị từ 3 từ đều có dấu', () => {
    const { found } = collect();
    const bad = found.filter((f) => {
      if (f.text in NO_DIACRITIC_SENTENCES) return false;
      const min = f.kind === 'message' ? 2 : 3;
      return wordCount(f.text) >= min && !hasDiacritic(f.text);
    });
    expect(bad).toEqual([]);
  });

  it('tồn kho ASCII của chữ hiển thị và siêu dữ liệu đúng allowlist, không stale', () => {
    const { found } = collect();
    const asciiOf = (kind: Found['kind']) => [...new Set(
      found.filter((f) => f.kind === kind).map((f) => f.text)
        .filter((t) => /^[ -~]+$/.test(t) && /[A-Za-z]/.test(t)),
    )].sort();
    // Thông điệp lỗi không được có câu ASCII nào.
    expect(asciiOf('message')).toEqual([]);
    expect(asciiOf('display')).toEqual(Object.keys(TSX_ASCII).sort());
    expect(asciiOf('meta')).toEqual(Object.keys(META_ASCII).sort());
    for (const allow of [TSX_ASCII, META_ASCII, NO_DIACRITIC_SENTENCES]) {
      for (const reason of Object.values(allow)) {
        expect(reason.length).toBeGreaterThan(3);
      }
    }
    // Mục allowlist câu thương hiệu phải còn xuất hiện thật.
    const texts = new Set(found.map((f) => f.text));
    for (const t of Object.keys(NO_DIACRITIC_SENTENCES)) {
      expect(texts.has(t), `stale: ${t}`).toBe(true);
    }
  });

  it('bề mặt vòng 51: 0 CJK rộng, 0 ký tự ẩn/U+FFFD, chuẩn NFC', () => {
    for (const p of surfaceFiles()) {
      const raw = readFileSync(p, 'utf8');
      const rel = relative(srcRoot, p);
      expect(CJK.test(raw), `CJK: ${rel}`).toBe(false);
      expect(HIDDEN.test(raw), `ký tự ẩn: ${rel}`).toBe(false);
      expect(raw.normalize('NFC'), `không NFC: ${rel}`).toBe(raw);
    }
  });

  it('không đặt dấu thanh kiểu cũ trên bề mặt vòng 51', () => {
    const oldTone = /(?:^|\s)\S*(?:oà|oá|oả|oã|oạ|oè|oé|oẻ|oẽ|oẹ)(?:\s|$|[.,:;!?])/i;
    const { found } = collect();
    expect(found.filter((f) => oldTone.test(f.text))).toEqual([]);
  });

  it('bộ quét tự chứng minh: bắt mẫu sai, bỏ qua mẫu đúng và kỹ thuật', () => {
    expect(violationsIn('Phien dang nhap khong hop le'))
      .toEqual(expect.arrayContaining(['phien', 'dang', 'khong', 'hop le']));
    expect(violationsIn('Khong tai duoc du lieu, vui long thu lai'))
      .toEqual(expect.arrayContaining(['khong', 'duoc', 'du lieu', 'vui long']));
    expect(violationsIn('Please login to search users'))
      .toEqual(expect.arrayContaining(['please', 'login', 'search', 'users']));
    expect(violationsIn('Phiên đăng nhập không hợp lệ')).toEqual([]);
    expect(violationsIn('Không tải được dữ liệu (HTTP 502)')).toEqual([]);
    expect(violationsIn('Không gọi được API gốc')).toEqual([]);
    expect(violationsIn('Base Web — Quản trị dữ liệu cơ sở | Viet HIS')).toEqual([]);
    expect(hasDiacritic('Yêu cầu bị chặn vì nguồn gửi không cùng cổng')).toBe(true);
    expect(hasDiacritic('Yeu cau bi chan vi nguon gui khong cung cong')).toBe(false);
    expect(CJK.test('管理')).toBe(true);
    expect(CJK.test('Quản trị')).toBe(false);
  });
});
