import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3073 slice audit tiếng Việt có dấu web-base-hosp, base
 * V2.2 c9fbb3b0c, tiếp dot-3027/dot-3033/dot-3040/dot-3043/
 * dot-3059. Quy trình 6 bước: Planning (quét lại toàn bộ
 * string literal + JSX text trong src bằng lexer riêng, gồm
 * template literal nhiều dòng, placeholder/title/aria-label,
 * thông báo lỗi lib, metadata/manifest, trang error/loading/
 * not-found/forbidden; không đổi identifier/key/route/API
 * field/testid) -> Review (senior tự approve: bổ sung lớp
 * khóa âm tiết mơ hồ mà scanner cũ chưa bắt — ma/so/co/don/
 * cap/tru/the/ho/ky/han/cong/dong/tu/den/va/la/cac/mot/
 * nhung/neu/de/ve/len/xuong/vao/kham/hong đứng trần trong
 * chuỗi đã có dấu một phần kiểu "Mã so co so"; âm tiết hợp
 * lệ không dấu khoa/cha/theo/khu/trang/chung/xem/nhanh/
 * khung/sau/trong/danh/vai/vui/ngay/thang/gia/vi/chu/di
 * không nằm trong bộ cấm; allowlist rõ tên dữ liệu thật
 * "So kham"/"Hong hoa" ở placeholder ví dụ từ khóa) ->
 * Development (0 chuỗi phải sửa: audit sạch, chỉ thêm khóa
 * này) -> Testing (targeted vitest + eslint, scanner tự
 * chứng minh bắt mẫu sai) -> Review (0 hit ngoài allowlist,
 * 0 CJK trong chuỗi hiển thị) -> Publishing (commit local
 * cho parent; không merge/push/login/build nặng, HO71
 * không đụng).
 *
 * Residual đã biết, không bịa nghĩa: nhãn Mcsx/Srm1/Srm2
 * trong medicine-supplier-submit không có nhãn gốc (ghi rõ
 * trong file), BIEmail/Email/Fax/Url/Menu/WeChat/ICD10 là
 * tên trường/thương hiệu; slug route, mã ZZFAKE, thẻ XML
 * BHYT (MA_THE_BHYT...) là identifier, giữ nguyên.
 */

// Âm tiết khi viết đúng gần như luôn mang dấu; dạng trần
// trong văn bản hiển thị = thiếu dấu.
const BARE = new Set(
  (
    'khong duoc thong benh thuoc vien phong tien luong muc loai nhom ' +
    'phi ten ma so co don cap tru the ho ky han cong dong tu den va la ' +
    'cac mot nhung neu de ve len xuong vao kham hong nhan nguoi thai ' +
    'hoat tiet dia loi canh ket hien buoc xac bai khoan khau xuat tro ' +
    'quyen hinh lieu tat gioi tich vuc lich phien truong thieu hoan ' +
    'doi quen khoi phieu tuyen cuu huyet nhip trieu luan huong thiet ' +
    'phai chac tiep tuc chep xep loc cuoi nhieu sach kiem nhat xoa ' +
    'luu huy chon nhap long'
  ).split(' '),
);

const ALLOWLIST: Array<{ file: string; token: string; reason: string }> = [
  {
    file: 'src/components/ChargeItemSearch.tsx',
    token: 'so',
    reason: 'ví dụ từ khóa "So kham" là tên hạng mục thật (sfxmmc), không sửa dữ liệu',
  },
  {
    file: 'src/components/ChargeItemSearch.tsx',
    token: 'kham',
    reason: 'ví dụ từ khóa "So kham" là tên hạng mục thật (sfxmmc), không sửa dữ liệu',
  },
  {
    file: 'src/components/MedicineSearch.tsx',
    token: 'hong',
    reason: 'ví dụ từ khóa "Hong hoa" là tên thuốc thật (ypmc), không sửa dữ liệu',
  },
  {
    file: 'src/app/to-chuc/to-hop/combination-config.ts',
    token: 'thuoc',
    reason: "id tab CombinationTabId 'thuoc' là identifier, nhãn hiện là 'Đối mã thuốc'",
  },
  // Mẫu 3 S5 (nền ddef155e1): 'thuoc' là giá trị icon identifier
  // DuLieuIconName (prop icon="thuoc"), không phải chữ hiển thị;
  // nhãn hiện cạnh đó đều có dấu ("Cách dùng thuốc" ...).
  ...[
    'src/app/du-lieu-co-ban/DuLieuPremium.tsx',
    'src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx',
    'src/app/du-lieu-co-ban/dang-bao-che/page.tsx',
    'src/app/du-lieu-co-ban/danh-muc-thuoc/[ypCode]/page.tsx',
    'src/app/du-lieu-co-ban/danh-muc-thuoc/page.tsx',
    'src/app/du-lieu-co-ban/thuoc/page.tsx',
  ].map((file) => ({
    file,
    token: 'thuoc',
    reason: "icon identifier DuLieuIconName 'thuoc', không phải chữ hiển thị",
  })),
  // Mẫu 3 S5: khóa tra cứu MENU_GROUP_LABEL_OVERRIDES đã bỏ dấu/
  // thường hóa để khớp nhãn gốc Sys_Module; giá trị hiển thị có
  // dấu ('Cơ sở dữ liệu', 'Công cụ bảo hiểm y tế').
  ...['co', 'so', 'lieu', 'cong'].map((token) => ({
    file: 'src/components/DynamicMenuNav.tsx',
    token,
    reason: 'khóa tra cứu bỏ dấu của MENU_GROUP_LABEL_OVERRIDES, giá trị hiện có dấu',
  })),
];

// Placeholder ví dụ đã audit: khóa danh sách để ví dụ không
// dấu mới không lọt vào mà không qua review.
const EXAMPLE_PLACEHOLDERS = [
  'Ví dụ 10.000',
  'Ví dụ: A00, hoặc tên chẩn đoán',
  'Ví dụ: Hong hoa, 00001904-1, asplcrp',
  'Ví dụ: Newtouch',
  'Ví dụ: So kham, 20240613',
  'Ví dụ: XT_YP_TSSX hoặc tên mục…',
  'Ví dụ: bông, gạc',
  'Ví dụ: cổng mới',
  'Ví dụ: skyy, 00000032, hoặc tên nhà cung cấp',
];

const appRoot = join(__dirname, '..', '..');

function clean(s: string): string {
  return s
    // Mã màu hex (#9CC6DE, #F4F9FC...) không phải chữ: bỏ trước
    // khi tách âm tiết, tránh đọc đuôi hex "DE" thành từ "de".
    .replace(/#[0-9A-Fa-f]{3,8}\b/g, ' ')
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
  const words = clean(text).match(/[\p{L}]+/gu) ?? [];
  const out: string[] = [];
  for (const w of words) {
    if (/^[A-Za-z]+$/.test(w) && BARE.has(w.toLowerCase())) {
      out.push(w.toLowerCase());
    }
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

let cached: {
  hits: Hit[];
  cjk: Hit[];
  placeholders: string[];
  files: number;
  strings: number;
} | null = null;

function scan() {
  if (cached) return cached;
  const hits: Hit[] = [];
  const cjk: Hit[] = [];
  const placeholders: string[] = [];
  let strings = 0;
  const srcFiles = walk(join(appRoot, 'src')).filter((p) =>
    /\.(ts|tsx)$/.test(p),
  );
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  const placeholderRe = /placeholder="(Ví dụ[^"]*)"/g;
  for (const p of srcFiles) {
    const rel = relative(appRoot, p);
    const raw = readFileSync(p, 'utf8');
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    const check = (s: string, index: number) => {
      strings += 1;
      const line = code.slice(0, index).split('\n').length;
      const tokens = violationsIn(s);
      if (tokens.length > 0) {
        hits.push({ file: rel, line, tokens, text: s.trim().slice(0, 120) });
      }
      if (/[\u4e00-\u9fff]/.test(s)) {
        cjk.push({ file: rel, line, tokens: ['cjk'], text: s.trim().slice(0, 120) });
      }
    };
    for (const m of code.matchAll(stringRe)) {
      const s = m[0].slice(1, -1);
      if (s.length >= 2) check(s, m.index);
    }
    if (p.endsWith('.tsx')) {
      for (const m of code.matchAll(jsxRe)) {
        const s = m[1].replace(/\s+/g, ' ').trim();
        if (s.length < 2 || /[()=;]|const |useState|useRef|Promise/.test(s)) {
          continue;
        }
        check(s, m.index);
      }
      for (const m of code.matchAll(placeholderRe)) {
        placeholders.push(m[1]);
      }
    }
  }
  cached = { hits, cjk, placeholders, files: srcFiles.length, strings };
  return cached;
}

describe('dot3073 audit tiếng Việt có dấu (src UI/thông báo)', () => {
  it('scanner bắt âm tiết trần mơ hồ, bỏ qua âm tiết hợp lệ không dấu', () => {
    expect(violationsIn('Thong bao khong duoc de trong')).toContain('khong');
    expect(violationsIn('Mã so co so chua co')).toContain('so');
    expect(violationsIn('Vui lòng nhập ma nhan vien')).toContain('ma');
    expect(violationsIn('So kham')).toContain('kham');
    expect(
      violationsIn(
        'Khoa cha · Trang sau · Menu nhanh · Chung · Xem · Nam · ' +
          'Thuốc thang Đông y · quốc gia · phạm vi · chu kỳ · di chuyển · ' +
          'danh sách vai trò, vui lòng chờ, hết hiệu lực ngay',
      ),
    ).toEqual([]);
    expect(violationsIn('Thông báo mới, bệnh nhân đã được khám')).toEqual([]);
    // Mã màu hex không bị đọc thành âm tiết, từ "de" thật vẫn bị bắt.
    expect(violationsIn('bg-[#9CC6DE] text-[#003087] ring-[#F4F9FC]')).toEqual([]);
    expect(violationsIn('de xuat khong dau')).toContain('de');
  });

  it('quét đủ phạm vi: trên 300 file src và trên 10000 chuỗi', () => {
    const { files, strings } = scan();
    expect(files).toBeGreaterThan(300);
    expect(strings).toBeGreaterThan(10000);
  }, 60000);

  it('0 chuỗi thiếu dấu ngoài allowlist tên dữ liệu thật, 0 CJK hiển thị', () => {
    const { hits, cjk } = scan();
    const bad = hits.filter(
      (h) =>
        !h.tokens.every((t) =>
          ALLOWLIST.some((a) => a.file === h.file && a.token === t),
        ),
    );
    expect(
      bad.map((h) => `${h.file}:${h.line} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
    expect(cjk.map((h) => `${h.file}:${h.line} ${h.text}`)).toEqual([]);
  }, 60000);

  it('allowlist không stale và placeholder ví dụ đúng danh sách đã audit', () => {
    const { hits, placeholders } = scan();
    for (const a of ALLOWLIST) {
      expect(
        hits.some((h) => h.file === a.file && h.tokens.includes(a.token)),
        `${a.file} ${a.token}: ${a.reason}`,
      ).toBe(true);
    }
    expect([...placeholders].sort()).toEqual(
      [...EXAMPLE_PLACEHOLDERS].sort(),
    );
  }, 60000);

  it('metadata/manifest/trang lỗi tải có dấu, residual nhãn gốc ghi rõ', () => {
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(layout).toContain('Quản trị bệnh viện');
    const manifest = readFileSync(
      join(appRoot, 'public/manifest.webmanifest'),
      'utf8',
    );
    expect(manifest).toContain('quản trị bệnh viện');
    const headings: Array<[string, string]> = [
      ['src/app/error.tsx', 'Đã xảy ra lỗi'],
      ['src/app/global-error.tsx', 'Đã xảy ra lỗi'],
      ['src/app/loading.tsx', 'Đang tải trang…'],
      ['src/app/not-found.tsx', 'Không tìm thấy trang'],
      ['src/app/forbidden.tsx', 'Không có quyền truy cập'],
    ];
    for (const [file, heading] of headings) {
      expect(readFileSync(join(appRoot, file), 'utf8'), file).toContain(
        heading,
      );
    }
    const supplier = readFileSync(
      join(appRoot, 'src/lib/medicine-supplier-submit.ts'),
      'utf8',
    );
    expect(supplier).toContain('không bịa nghĩa');
    expect(supplier).toContain("label: 'Mcsx'");
  });
});
