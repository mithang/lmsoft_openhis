import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3199 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 bebe193d9, tiếp dot-3192 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3192 quét lớp
 * sua/phan/han/bang/mot/cau/tim/nap/khoi/gop/kem/vang/dai/
 * nhat/ve/ngoai; residual ghi rõ comment còn âm tiết thiếu
 * dấu dạng trần hợp lệ một phần — quét lại tại base này: lớp
 * dau/le/nhap/cong/hoac/vuot/xac/mau/lap/gio/phay/dat/neu/he/
 * tien/lo/chot còn 216 lượt trong comment src ở 31 tệp, chuỗi
 * hiển thị 0, docs 0; CJK src+public 0, docs chỉ còn từ khóa
 * dữ liệu gốc ở ROUTE-INVENTORY; assets chưa khóa metadata
 * layout đầy đủ và kích thước khai báo đối chiếu tệp thật
 * favicon/apple/OG/manifest, identity manifest
 * scope/start/id/lang/display/categories)
 * -> Review (senior tự approve lớp mới dot-3199: đối chiếu tay
 * từng ngữ cảnh vì dau/le/nhap/cong/mau/lap/tien đồng âm —
 * dau là đầu riêng dấu tách/dấu phẩy/dấu tích/danh dấu, le là
 * lệ riêng lẻ (âm/lẻ, dòng lẻ ra, tiền lệ), nhap là nhập
 * riêng bản nháp, cong là công riêng cộng cả/cổng Base, mau
 * là mẫu riêng màu nền, lap là lặp riêng độc lập/lắp where,
 * tien là tiên riêng tiền lệ/số tiền; ba trích nguyên văn giữ
 * qua ngoại lệ cụm hẹp, không sửa giả làm mất bằng chứng:
 * 'le' + dấu sắc (ví dụ âm tiết trần audit-display),
 * "thuoc mau" (ví dụ tìm không dấu khớp Thuốc mẫu),
 * "Menu he thong" (tên Sys_Module gốc trong DB, dot-3040);
 * không chạm identifier/key/route/logic, không chạm
 * Shell.tsx)
 * -> Development (sửa 217 lượt trong comment ở 31 tệp src —
 * 216 lượt lớp mới: dau 41, le 40, nhap 13, cong 13, hoac 10,
 * vuot 9, xac 9, mau 9, lap 9, gio 9, phay 9, dat 8, neu 8,
 * he 8, tien 7, lo 7, chot 7; cộng ngay-gio gạch nối thành
 * ngay-giờ; diff chỉ comment; cập nhật 3 mẫu cũ
 * dot3171/dot3185/dot3192 chứa xac/dau/he trần nay đã có dấu;
 * thêm khóa này)
 * -> Testing (targeted dot3199 + dot3192 + dot3185 + dot3179
 * + dot3171)
 * -> Review (docs/chuỗi/comment 0 hit lớp mới ngoài ba trích
 * nguyên văn; CJK src+public 0, docs chỉ còn từ khóa dữ liệu
 * gốc ở ROUTE-INVENTORY; metadata layout khóa cứng
 * title/description/applicationName/icons/shortcut/apple/
 * openGraph/appleWebApp/twitter/robots/viewport/lang;
 * kích thước khai favicon 16/32/48/64, apple 180, OG 512,
 * manifest icons khớp IHDR/entry tệp thật; manifest identity
 * name/short_name/lang/dir/display/scope/start_url/id/
 * categories/màu khóa cứng, short_name trùng appleWebApp)
 * -> Publishing (commit cục bộ cho parent; không merge/push/
 * login/POST/build, HO71 không đụng).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu dạng
 * trần hợp lệ một phần (qua/thay/dung/ngay/cung/moi/chua/
 * dang/cua/noi/doi/tai/thi...) cần đối chiếu cụm riêng từng
 * lớp; thương hiệu "Viet HIS" và tên tổ chức CJK ở dữ liệu DB
 * chờ bệnh viện thật/parent quyết, không sửa giả.
 */

// Lớp mới dot-3199: dạng trần trong corpus luôn thiếu dấu;
// viết đúng là đầu/dấu, lệ/lẻ, nhập/nháp, công/cộng/cổng,
// hoặc, vượt, xác, mẫu/màu, lặp/lập/lắp, giờ, phẩy, đặt, nếu,
// hệ, tiên/tiền, lộ, chốt. Ba trích nguyên văn là ngoại lệ hẹp.
const NEW_3199 = new Set(
  'dau le nhap cong hoac vuot xac mau lap gio phay dat neu he tien lo chot'.split(' '),
);

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  return s
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    // Trích nguyên văn ví dụ/dữ liệu gốc, giữ không sửa giả.
    .replace(/'le' \+ dấu sắc/g, ' ')
    .replace(/"thuoc mau"/g, ' ')
    .replace(/"Menu he thong"/g, ' ')
    // Chỉ slug gạch nối là identifier; ghép gạch chéo bắt.
    .replace(/[A-Za-z0-9_]+(?:-[A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, ' ')
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, ' ')
    .replace(/\$\{[^}]*\}/g, ' ');
}

function violationsIn(text: string, bare: Set<string>): string[] {
  const words = clean(text).match(/[\p{L}]+/gu) ?? [];
  const out: string[] = [];
  for (const w of words) {
    const lower = w.toLowerCase();
    if (/^[A-Za-z]+$/.test(w) && bare.has(lower)) out.push(lower);
  }
  return [...new Set(out)];
}

function walk(dir: string, ext: RegExp, out: string[]): void {
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, name.name);
    if (name.isDirectory()) {
      if (name.name !== 'node_modules' && name.name !== '.next') walk(p, ext, out);
    } else if (ext.test(name.name)) {
      out.push(p);
    }
  }
}

interface DocsScan {
  hits: string[];
  files: number;
  lines: number;
  cjkLines: string[];
  corpus: string;
}

let cachedDocs: DocsScan | null = null;

function scanDocs(): DocsScan {
  if (cachedDocs) return cachedDocs;
  const paths = readdirSync(appRoot)
    .filter((n) => n.endsWith('.md'))
    .map((n) => join(appRoot, n));
  walk(join(appRoot, 'docs'), /\.md$/, paths);
  paths.sort();
  const hits: string[] = [];
  const cjkLines: string[] = [];
  let lines = 0;
  let corpus = '';
  for (const path of paths) {
    const rel = relative(appRoot, path);
    const raw = readFileSync(path, 'utf8');
    corpus += raw;
    const prose = raw.replace(/```[\s\S]*?```/g, (m) =>
      '\n'.repeat(m.split('\n').length - 1),
    );
    prose.split('\n').forEach((line, i) => {
      lines += 1;
      if (CJK.test(line)) cjkLines.push(`${rel}:${i + 1} ${line.trim()}`);
      CJK.lastIndex = 0;
      const v = violationsIn(line, NEW_3199);
      if (v.length > 0) {
        hits.push(`${rel}:${i + 1} [${v.join(',')}] ${line.trim().slice(0, 120)}`);
      }
    });
  }
  cachedDocs = { hits, files: paths.length, lines, cjkLines, corpus };
  return cachedDocs;
}

interface SrcScan {
  stringHits: string[];
  commentHits: string[];
  files: number;
  strings: number;
  comments: number;
  cjkHits: string[];
  corpus: string;
  commentCorpus: string;
}

let cachedSrc: SrcScan | null = null;

function scanSrc(): SrcScan {
  if (cachedSrc) return cachedSrc;
  const paths: string[] = [];
  walk(join(appRoot, 'src'), /\.(ts|tsx|css)$/, paths);
  paths.sort();
  const stringHits: string[] = [];
  const commentHits: string[] = [];
  const cjkHits: string[] = [];
  let strings = 0;
  let comments = 0;
  let corpus = '';
  let commentCorpus = '';
  const commentRe = /\/\*[\s\S]*?\*\/|(?<!:)\/\/[^\n]*/g;
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  for (const path of paths) {
    const rel = relative(appRoot, path);
    const raw = readFileSync(path, 'utf8');
    corpus += raw;
    if (raw.match(CJK)) cjkHits.push(rel);
    CJK.lastIndex = 0;
    for (const m of raw.matchAll(commentRe)) {
      comments += 1;
      commentCorpus += `${m[0]}\n`;
      const v = violationsIn(m[0], NEW_3199);
      if (v.length > 0) {
        const line = raw.slice(0, m.index).split('\n').length;
        commentHits.push(`${rel}:${line} [${v.join(',')}] ${m[0].trim().slice(0, 100)}`);
      }
    }
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    const check = (s: string, index: number) => {
      strings += 1;
      const v = violationsIn(s, NEW_3199);
      if (v.length > 0) {
        const line = code.slice(0, index).split('\n').length;
        stringHits.push(`${rel}:${line} [${v.join(',')}] ${s.trim().slice(0, 100)}`);
      }
    };
    for (const m of code.matchAll(stringRe)) {
      const s = m[0].slice(1, -1);
      if (s.length >= 2) check(s, m.index);
    }
    if (rel.endsWith('.tsx')) {
      for (const m of code.matchAll(jsxRe)) {
        const s = m[1].replace(/\s+/g, ' ').trim();
        if (s.length < 2 || /[=;]|const |useState|useRef|Promise/.test(s)) continue;
        check(s, m.index);
      }
    }
  }
  cachedSrc = {
    stringHits,
    commentHits,
    files: paths.length,
    strings,
    comments,
    cjkHits,
    corpus,
    commentCorpus,
  };
  return cachedSrc;
}

describe('dot3199 diacritics lớp mới dau/le/nhap/cong/hoac/vuot/xac/mau/lap/gio/phay/dat/neu/he/tien/lo/chot', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/trích nguyên văn/route slug', () => {
    expect(
      violationsIn(
        'dau le nhap cong hoac vuot xac mau lap gio phay dat neu he tien lo chot dau/tach',
        NEW_3199,
      ),
    ).toEqual([...NEW_3199]);
    expect(
      violationsIn(
        'đầu, dấu, lệ, lẻ, nhập, nháp, công, cộng, cổng, hoặc, vượt, xác, ' +
          'mẫu, màu, lặp, lập, lắp, giờ, phẩy, đặt, nếu, hệ, tiên, tiền, ' +
          'lộ, chốt, \'le\' + dấu sắc, "thuoc mau", "Menu he thong", ' +
          '/thong-bao, /du-lieu-co-ban',
        NEW_3199,
      ),
    ).toEqual([]);
    // Ngoại lệ hẹp: bỏ dấu ngoặc trích thì vẫn bắt le/mau/he.
    expect(violationsIn('le mau he thong', NEW_3199)).toEqual(['le', 'mau', 'he']);
  });

  it('quét đủ docs: trên 80 tệp, trên 24000 dòng, 0 hit lớp mới', () => {
    const r = scanDocs();
    expect(r.files).toBeGreaterThan(80);
    expect(r.lines).toBeGreaterThan(24000);
    expect(r.hits).toEqual([]);
  }, 60000);

  it('CJK docs chỉ còn từ khóa dữ liệu gốc ở ROUTE-INVENTORY', () => {
    const { cjkLines, corpus } = scanDocs();
    expect(cjkLines).toHaveLength(2);
    for (const line of cjkLines) {
      expect(line.startsWith('ROUTE-INVENTORY.md:')).toBe(true);
    }
    expect(corpus.match(CJK)).toHaveLength(4);
  }, 60000);

  it('toàn src: chuỗi hiển thị và comment 0 hit lớp mới, CJK 0', () => {
    const r = scanSrc();
    expect(r.files).toBeGreaterThan(320);
    expect(r.strings).toBeGreaterThan(10000);
    expect(r.comments).toBeGreaterThan(1000);
    expect(r.stringHits).toEqual([]);
    expect(r.commentHits).toEqual([]);
    expect(r.cjkHits).toEqual([]);
  }, 60000);

  it('217 lượt sửa comment còn nguyên, ngữ cảnh đồng âm đúng nghĩa, trích nguyên văn giữ nguyên', () => {
    const { commentCorpus } = scanSrc();
    // Ngữ cảnh đồng âm đối chiếu tay từng cụm.
    expect(commentCorpus).toContain('đầu tiên');
    expect(commentCorpus).toContain('dong đầu');
    expect(commentCorpus).toContain('Ma đầu chu');
    expect(commentCorpus).toContain('dấu tách');
    expect(commentCorpus).toContain('dấu phẩy');
    expect(commentCorpus).toContain('dấu tich');
    expect(commentCorpus).toContain('danh dấu ZZFAKE');
    expect(commentCorpus).not.toContain('dấu tiên');
    expect(commentCorpus).not.toContain('đầu tách');
    expect(commentCorpus).toContain('hop lệ');
    expect(commentCorpus).toContain('tiền lệ');
    expect(commentCorpus).toContain('am/lẻ');
    expect(commentCorpus).toContain('dong lẻ ra');
    expect(commentCorpus).not.toContain('hop lẻ');
    expect(commentCorpus).toContain('o nhập');
    expect(commentCorpus).toContain('ban nháp');
    expect(commentCorpus).not.toContain('ban nhập');
    expect(commentCorpus).toContain('thanh công');
    expect(commentCorpus).toContain('thu công');
    expect(commentCorpus).toContain('cộng ca list');
    expect(commentCorpus).toContain('cổng Base');
    expect(commentCorpus).not.toContain('thanh cổng');
    expect(commentCorpus).toContain('mẫu seqRef');
    expect(commentCorpus).toContain('màu nền');
    expect(commentCorpus).not.toContain('mẫu nền');
    expect(commentCorpus).toContain('vong lặp');
    expect(commentCorpus).toContain('doc lập');
    expect(commentCorpus).toContain('lắp where');
    expect(commentCorpus).not.toContain('doc lặp');
    expect(commentCorpus).toContain('uu tiên');
    expect(commentCorpus).toContain('So tiền');
    // Mẫu từng dạng có dấu từ lượt sửa dot-3199.
    expect(commentCorpus).toContain('hoặc nhan trang');
    expect(commentCorpus).toContain('vượt trần');
    expect(commentCorpus).toContain('xác thực');
    expect(commentCorpus).toContain('mui giờ');
    expect(commentCorpus).toContain('ngay-giờ');
    expect(commentCorpus).toContain('phẩy fullwidth');
    expect(commentCorpus).toContain('chưa đặt');
    expect(commentCorpus).toContain('nếu lệch');
    expect(commentCorpus).toContain('quan hệ');
    expect(commentCorpus).toContain('hệ thống da xác thực');
    expect(commentCorpus).toContain('không lộ GUID');
    expect(commentCorpus).toContain('Chốt response');
    expect(commentCorpus).toContain('chốt endpoint');
    // Ba trích nguyên văn còn nguyên, không sửa giả.
    expect(commentCorpus).toContain("'le' + dấu sắc");
    expect(commentCorpus).toContain('"thuoc mau"');
    expect(commentCorpus).toContain('"Menu he thong"');
    expect(commentCorpus).not.toContain('"Menu hệ thong"');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3199), name).toEqual([]);
    }
  });
});

function pngSize(name: string): [number, number] {
  const buf = readFileSync(join(appRoot, 'public', name));
  expect([...buf.subarray(0, 8)], name).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  expect(buf.toString('ascii', 12, 16), name).toBe('IHDR');
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

interface ManifestIcon {
  purpose: string;
  sizes: string;
  src: string;
  type: string;
}

interface Manifest {
  background_color: string;
  categories: string[];
  description: string;
  dir: string;
  display: string;
  icons: ManifestIcon[];
  id: string;
  lang: string;
  name: string;
  scope: string;
  short_name: string;
  start_url: string;
  theme_color: string;
}

function readManifest(): Manifest {
  return JSON.parse(
    readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
  ) as Manifest;
}

describe('dot3199 assets metadata layout, kích thước khai báo đối chiếu tệp thật, manifest identity', () => {
  it('layout metadata khóa cứng title/description/icons/OG/apple/twitter/robots/viewport/lang', () => {
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(layout).toContain("title: 'Base HOSP — Quản trị bệnh viện | Viet HIS'");
    expect(layout).toContain(
      "'Cổng Base HOSP: quản trị bệnh viện — tổ chức, khoa/phòng, nhân viên, " +
        "vai trò/quyền, danh mục dùng chung. Dữ liệu thật qua máy chủ — hệ thống gốc.'",
    );
    expect(layout).toContain("applicationName: 'Viet HIS — Base HOSP'");
    expect(layout).toContain("manifest: '/manifest.webmanifest'");
    expect(layout).toContain("{ url: '/icon.svg', type: 'image/svg+xml' }");
    expect(layout).toContain("url: '/favicon.ico'");
    expect(layout).toContain("sizes: '16x16 32x32 48x48 64x64'");
    expect(layout).toContain("type: 'image/x-icon'");
    expect(layout).toContain("shortcut: [{ url: '/icon.svg', type: 'image/svg+xml' }]");
    expect(layout).toContain(
      "{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }",
    );
    expect(layout).toContain("siteName: 'Viet HIS — Base HOSP'");
    expect(layout).toContain("locale: 'vi_VN'");
    expect(layout).toContain("type: 'website'");
    expect(layout).toContain("alt: 'Biểu tượng Viet HIS — Base HOSP'");
    expect(layout).toContain('capable: true');
    expect(layout).toContain("title: 'Base HOSP'");
    expect(layout).toContain("statusBarStyle: 'default'");
    expect(layout).toContain("card: 'summary'");
    expect(layout).toContain('robots: { index: false, follow: false }');
    expect(layout).toContain("width: 'device-width'");
    expect(layout).toContain('initialScale: 1');
    expect(layout).toContain("themeColor: '#0f766e'");
    expect(layout).toContain("colorScheme: 'light'");
    expect(layout).toContain('<html lang="vi">');
    // Không khóa zoom, không khai tên miền production chưa duyệt.
    expect(layout).not.toContain('maximumScale:');
    expect(layout).not.toContain('userScalable:');
    expect(layout).not.toContain('metadataBase:');
  });

  it('kích thước khai favicon/apple/OG khớp entry ICO và IHDR PNG thật', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.readUInt16LE(4)).toBe(4);
    const icoSizes = [0, 1, 2, 3].map((i) => ico[6 + i * 16]);
    expect(icoSizes).toEqual([16, 32, 48, 64]);
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    const declared = layout.match(/sizes: '([^']+)'/)?.[1];
    expect(declared).toBe(icoSizes.map((s) => `${s}x${s}`).join(' '));
    expect(pngSize('apple-touch-icon.png')).toEqual([180, 180]);
    expect(layout).toContain("sizes: '180x180'");
    expect(pngSize('icon-512.png')).toEqual([512, 512]);
    expect(layout).toContain("url: '/icon-512.png'");
    expect(layout).toContain('width: 512');
    expect(layout).toContain('height: 512');
  });

  it('manifest identity khóa cứng, icons khai khớp tệp thật, short_name trùng appleWebApp', () => {
    const manifest = readManifest();
    expect(Object.keys(manifest).sort()).toEqual([
      'background_color',
      'categories',
      'description',
      'dir',
      'display',
      'icons',
      'id',
      'lang',
      'name',
      'scope',
      'short_name',
      'start_url',
      'theme_color',
    ]);
    expect(manifest.name).toBe('Base HOSP — Quản trị bệnh viện | Viet HIS');
    expect(manifest.short_name).toBe('Base HOSP');
    expect(manifest.description).toBe(
      'Cổng Base HOSP: quản trị bệnh viện — tổ chức, khoa/phòng, nhân viên, vai trò/quyền, danh mục dùng chung.',
    );
    expect(manifest.lang).toBe('vi-VN');
    expect(manifest.dir).toBe('ltr');
    expect(manifest.display).toBe('standalone');
    expect(manifest.scope).toBe('/');
    expect(manifest.start_url).toBe('/');
    expect(manifest.id).toBe('/');
    expect(manifest.categories).toEqual(['medical', 'productivity']);
    expect(manifest.background_color).toBe('#f8fafc');
    expect(manifest.theme_color).toBe('#0f766e');
    expect(manifest.icons).toEqual([
      { purpose: 'any', sizes: 'any', src: '/icon.svg', type: 'image/svg+xml' },
      { purpose: 'any', sizes: '192x192', src: '/icon-192.png', type: 'image/png' },
      { purpose: 'any', sizes: '512x512', src: '/icon-512.png', type: 'image/png' },
      {
        purpose: 'maskable',
        sizes: '512x512',
        src: '/icon-maskable-512.png',
        type: 'image/png',
      },
    ]);
    for (const icon of manifest.icons) {
      const name = icon.src.slice(1);
      expect(existsSync(join(appRoot, 'public', name)), name).toBe(true);
      if (icon.type === 'image/png') {
        const [w, h] = pngSize(name);
        expect(icon.sizes, name).toBe(`${w}x${h}`);
      }
    }
    // Nhất quán chéo: tên ngắn, màu theme, mô tả layout = manifest.
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(layout).toContain(`title: '${manifest.short_name}'`);
    expect(layout).toContain(`themeColor: '${manifest.theme_color}'`);
    expect(layout).toContain(manifest.description);
    expect(layout).toContain(`title: '${manifest.name}'`);
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    expect(svg).toContain(`fill="${manifest.theme_color}"`);
  });
});
