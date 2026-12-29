import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3103 slice audit tiếng Việt có dấu + assets web-base-hosp,
 * base V2.2 599ccbdcf, tiếp dot-3094 (lệnh user 2026-12-29: mọi
 * nội dung tiếng Việt hiển thị phải có dấu).
 * Quy trình 6 bước: Planning (quét tĩnh src/app + src/components
 * đệ quy — chuỗi literal gồm placeholder/title/aria-label/
 * metadata/thông báo, chữ JSX — cộng 9 docs demo/kịch bản,
 * public/manifest.webmanifest, public/icon.svg; kiểm favicon/
 * manifest/metadata; không đổi identifier/key/route, không
 * build/login/staging, không chạm Shell.tsx) -> Review (senior
 * tự approve: mở rộng 63 âm tiết trần lớp mới mà dot-3059/3073/
 * 3078/3094 chưa bắt — dạng trần của chúng không phải âm tiết
 * tiếng Việt hợp lệ đứng riêng; loại "giai" vì "giai đoạn" đúng
 * không dấu, cụm "diễn chay" là từ đúng; âm tiết hợp lệ không
 * dấu khoa/trang/danh/chung/quan/ban/bao/dung/thanh/gia/hoa/
 * thu/tin/truy/soi/khai/nghe/sang không nằm trong bộ cấm;
 * thêm khóa chuỗi hiển thị ASCII thuần đa từ và khóa assets)
 * -> Development (0 chuỗi hiển thị phải sửa: audit sạch ngoài
 * allowlist đã biết của dot-3094, 0 CJK trên bề mặt quét kể cả
 * comment, assets đủ và nhất quán; chỉ thêm khóa này) ->
 * Testing (targeted dot3103 + dot3094 + dot3039 + dot3050,
 * scanner tự chứng minh bắt mẫu sai lớp mới) -> Review
 * (0 hit lớp mới, 0 chuỗi ASCII đa từ, asset tham chiếu đều
 * tồn tại) -> Publishing (commit cục bộ cho parent; không
 * merge/push/login/build, HO71 không đụng).
 *
 * Residual, không bịa: tên tổ chức mẫu CJK nằm ở dữ liệu DB
 * demo (không có trong mã/docs bề mặt quét), chờ tên bệnh
 * viện thật do user cấp — không sửa giả; thương hiệu
 * "Viet HIS" chờ parent quyết đổi đồng bộ (allowlist dot-3094).
 */

// Lớp mới dot-3103: 63 âm tiết trần chưa có trong dot-3094.
const NEW_3103 =
  'uong trua ghe bep quat lop vo chong chau tuan mau nau xam dai ' +
  'rong hep nhe om lanh ngua chay choi doc khoc buon nha com chao ' +
  'bun thit tom muoi ot ruou ke chinh von tam chuyen giai hang hen ' +
  'dan vet luoi luyen luat hoach sam hop khach nen roi nua bot ben ' +
  'nhuc chet chien luoc hap nuong xao van';
// "giai" bị loại khỏi bộ cấm ở trên dù có trong danh sách thô:
// "giai đoạn" là chính tả đúng không dấu.
const BARE = new Set(NEW_3103.split(' ').filter((w) => w !== 'giai'));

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
  // "diễn chay" (dry-run) và "giai đoạn" là cụm đúng không dấu.
  const t = text.replace(/diễn chay/gi, 'diễn').replace(/giai đoạn/gi, 'giai');
  const words = clean(t).match(/[\p{L}]+/gu) ?? [];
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

let cached: {
  hits: Hit[];
  cjk: Hit[];
  ascii: Hit[];
  srcFiles: number;
  strings: number;
  docFiles: number;
  docLines: number;
  assetRefs: string[];
} | null = null;

function walk(dir: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== 'node_modules') walk(p, out);
    } else if (/\.(ts|tsx)$/.test(name)) {
      out.push(p);
    }
  }
}

function scan() {
  if (cached) return cached;
  const hits: Hit[] = [];
  const cjk: Hit[] = [];
  const ascii: Hit[] = [];
  const assetRefs = new Set<string>();
  let strings = 0;

  const srcPaths: string[] = [];
  walk(join(appRoot, 'src/app'), srcPaths);
  walk(join(appRoot, 'src/components'), srcPaths);
  srcPaths.sort();

  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  const cjkRe = /[㐀-䶿一-鿿豈-﫿]/;
  const assetRe = /\/[A-Za-z0-9_./-]+\.(?:svg|png|ico|jpg|jpeg|webp|webmanifest)/g;

  for (const path of srcPaths) {
    const rel = relative(appRoot, path);
    const raw = readFileSync(path, 'utf8');
    raw.split('\n').forEach((line, i) => {
      if (cjkRe.test(line)) {
        cjk.push({ file: rel, line: i + 1, tokens: ['cjk'], text: line.trim().slice(0, 120) });
      }
    });
    for (const m of raw.matchAll(assetRe)) assetRefs.add(m[0]);
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    const check = (s: string, index: number, isJsx: boolean) => {
      strings += 1;
      const line = code.slice(0, index).split('\n').length;
      const tokens = violationsIn(s);
      if (tokens.length > 0) {
        hits.push({ file: rel, line, tokens, text: s.trim().slice(0, 120) });
      }
      // Chuỗi hiển thị ASCII thuần đa từ: nghi tiếng Việt thiếu
      // dấu toàn câu hoặc tiếng Anh lọt UI. JSX chỉ xét chữ bắt
      // đầu bằng chữ cái và không chứa ký tự mã.
      const t = s.trim();
      const jsxOk = !isJsx || (/^[A-Za-zÀ-ỹ]/.test(t) && !/[=;(){}]/.test(t));
      // Chuỗi class Tailwind: đa số token chứa -/:/số/ngoặc vuông.
      const toks = t.split(/\s+/);
      const cssLike =
        toks.filter((w) => /[-:0-9[\]]/.test(w)).length >=
        Math.ceil(toks.length / 2);
      if (
        jsxOk &&
        !cssLike &&
        /^[\x00-\x7F]+$/.test(t) &&
        t.split(/\s+/).length >= 4 &&
        /[A-Za-z]{3,} [A-Za-z]{2,} [A-Za-z]{2,}/.test(t) &&
        !/className|\/api\/|SELECT|FROM|WHERE|https?:|Content-|application\/|flex|grid|text-|bg-|border|rounded|shadow|hover:|focus:/.test(t)
      ) {
        ascii.push({ file: rel, line, tokens: ['ascii'], text: t.slice(0, 120) });
      }
    };
    for (const m of code.matchAll(stringRe)) {
      const s = m[0].slice(1, -1);
      if (s.length >= 2) check(s, m.index, false);
    }
    if (rel.endsWith('.tsx')) {
      for (const m of code.matchAll(jsxRe)) {
        const s = m[1].replace(/\s+/g, ' ').trim();
        if (s.length < 2 || /[=;]|const |useState|useRef|Promise/.test(s)) {
          continue;
        }
        check(s, m.index, true);
      }
    }
  }

  const docNames = readdirSync(join(appRoot, 'docs'))
    .filter((n) => /^(demo|kich-ban)/.test(n) && n.endsWith('.md'))
    .sort();
  const proseFiles = [
    ...docNames.map((n) => `docs/${n}`),
    'public/manifest.webmanifest',
    'public/icon.svg',
  ];
  let docLines = 0;
  for (const rel of proseFiles) {
    const raw = readFileSync(join(appRoot, rel), 'utf8');
    raw.split('\n').forEach((line, i) => {
      docLines += 1;
      if (cjkRe.test(line)) {
        cjk.push({ file: rel, line: i + 1, tokens: ['cjk'], text: line.trim().slice(0, 120) });
      }
      const tokens = violationsIn(line);
      if (tokens.length > 0) {
        hits.push({ file: rel, line: i + 1, tokens, text: line.trim().slice(0, 120) });
      }
    });
  }

  cached = {
    hits,
    cjk,
    ascii,
    srcFiles: srcPaths.length,
    strings,
    docFiles: docNames.length,
    docLines,
    assetRefs: [...assetRefs].sort(),
  };
  return cached;
}

describe('dot3103 audit dấu/CJK lớp mới + assets web-base-hosp', () => {
  it('scanner bắt lớp âm tiết mới dot-3103, bỏ qua từ hợp lệ không dấu', () => {
    expect(
      violationsIn('Benh nhan uong thuoc, an com trua, ngu tren giuong hep'),
    ).toEqual(expect.arrayContaining(['uong', 'com', 'trua', 'hep']));
    expect(
      violationsIn('Khach hang hen tai kham, chuyen vien, ke hoach dieu tri'),
    ).toEqual(expect.arrayContaining(['khach', 'hang', 'hen', 'chuyen', 'ke', 'hoach']));
    expect(
      violationsIn(
        'Bệnh nhân uống thuốc, ăn cơm trưa, khách hàng hẹn tái khám, ' +
          'chuyển viện, kế hoạch điều trị trong giai đoạn trình diễn chay',
      ),
    ).toEqual([]);
    expect(
      violationsIn(
        'Khoa cha · Trang sau · danh sách · dùng chung · quan hệ · ' +
          'thanh toán · giá trị · hóa đơn · thu phí · thông tin · ' +
          'truy cập · nội soi · triển khai · nghề nghiệp · buổi sáng',
      ),
    ).toEqual([]);
  });

  it('quét đủ phạm vi: trên 180 tệp src, 14000 chuỗi, 9 docs demo/kịch bản', () => {
    const { srcFiles, strings, docFiles, docLines } = scan();
    expect(srcFiles).toBeGreaterThan(180);
    expect(strings).toBeGreaterThan(14000);
    expect(docFiles).toBeGreaterThanOrEqual(9);
    expect(docLines).toBeGreaterThan(2000);
  }, 60000);

  it('0 chuỗi thiếu dấu lớp mới, 0 CJK, 0 chuỗi ASCII đa từ trên bề mặt quét', () => {
    const { hits, cjk, ascii } = scan();
    expect(
      hits.map((h) => `${h.file}:${h.line} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
    expect(cjk.map((h) => `${h.file}:${h.line} ${h.text}`)).toEqual([]);
    expect(ascii.map((h) => `${h.file}:${h.line} ${h.text}`)).toEqual([]);
  }, 60000);

  it('assets: manifest/icon/favicon/metadata đủ, có dấu, nhất quán', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as Record<string, unknown>;
    expect(manifest.lang).toBe('vi-VN');
    expect(String(manifest.name)).toContain('Quản trị bệnh viện');
    expect(String(manifest.description)).toContain('quản trị bệnh viện');
    expect(manifest.theme_color).toBe('#0f766e');
    const icons = manifest.icons as Array<{ src: string; type: string }>;
    expect(icons.length).toBeGreaterThan(0);
    for (const icon of icons) {
      expect(existsSync(join(appRoot, 'public', icon.src)), icon.src).toBe(true);
    }

    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    expect(svg).toContain('Biểu tượng Viet HIS');
    expect(svg).toContain('quản trị bệnh viện');
    expect(svg).not.toMatch(/[㐀-䶿一-鿿豈-﫿]/);

    // favicon.ico: header ICO hợp lệ, đủ cỡ 16/32/48/64.
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    const count = ico.readUInt16LE(4);
    expect(count).toBeGreaterThanOrEqual(3);
    const sizes: number[] = [];
    for (let i = 0; i < count; i += 1) {
      sizes.push(ico[6 + i * 16] || 256);
    }
    expect(sizes).toEqual(expect.arrayContaining([16, 32, 48]));

    // Metadata layout: title/description có dấu, manifest + icon
    // trỏ file thật, themeColor trùng manifest, lang vi.
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(layout).toContain("title: 'Base HOSP — Quản trị bệnh viện | Viet HIS'");
    expect(layout).toContain('quản trị bệnh viện');
    expect(layout).toContain("manifest: '/manifest.webmanifest'");
    expect(layout).toContain("themeColor: '#0f766e'");
    expect(layout).toContain('<html lang="vi">');

    // Mọi asset tĩnh src tham chiếu đều tồn tại trong public/.
    const { assetRefs } = scan();
    expect(assetRefs).toEqual(
      expect.arrayContaining(['/icon.svg', '/manifest.webmanifest']),
    );
    for (const ref of assetRefs) {
      expect(existsSync(join(appRoot, 'public', ref)), ref).toBe(true);
    }
  }, 60000);
});
