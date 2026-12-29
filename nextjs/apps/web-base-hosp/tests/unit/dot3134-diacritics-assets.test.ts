import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3134 slice3c diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 30791e4e1, respawn sau wt-3128/wt-3132 bị
 * chặn (giữ nguyên hai worktree đó), tiếp dot-3121 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3121 quét docs bằng hợp
 * nhất âm tiết cũ và chuỗi hiển thị src bằng lớp tieng/luoi/
 * nguc/ngon/mach, nhưng comment mã chưa có khóa lớp mới; chạy
 * lại dot-3121 tại base này đỏ 2 hit docs mới dot-3123/3125:
 * "ma trận" bị ngắt dòng và cụm đúng chính tả "thói quen";
 * assets khóa dot-3115 mới kiểm tâm/nền/góc PNG rời, dot-3121
 * kiểm pixel PNG trong ICO, chưa khóa hình học thập, bảng màu,
 * đối xứng, trong suốt và nhất quán manifest với pixel thật;
 * không login/POST/build, HO71 không đụng) -> Review (senior
 * tự approve lớp âm tiết mới dot-3134 truoc/tren/tuong/tong/
 * nguyen/moc/tiem: dạng trần không phải âm tiết hợp lệ trong
 * các cụm thực tế trước/trên/tương/tổng/nguyên/mốc/tiêm, riêng
 * "tuong minh" là tường minh; quét lớp mới trên docs, chuỗi
 * hiển thị và toàn bộ comment src; "thói quen" là ngoại lệ cụm
 * đúng chính tả, "quen" đứng riêng vẫn bị bắt; slug trong dấu
 * nháy ngược như `02-tong-quan` không phải văn xuôi) ->
 * Development (sửa 226 lượt thiếu dấu lớp mới trong comment ở
 * 36 tệp src, chỉ comment, không chạm chuỗi/identifier/logic;
 * nối "ma trận" ở docs dot-3123, thêm ngoại lệ "thói quen" vào
 * khóa dot-3121; thêm khóa này) -> Testing (targeted dot3134 +
 * dot3121 + dot3115 + dot3109 + dot3103 + dot3094, eslint tệp
 * mới/sửa) -> Review (docs/chuỗi/comment 0 hit lớp mới, CJK
 * src+public 0, docs chỉ còn từ khóa dữ liệu gốc ở
 * ROUTE-INVENTORY; pixel PNG favicon/manifest đúng hình học,
 * bảng màu, đối xứng và khai báo) -> Publishing (commit cục bộ
 * cho parent; không merge/push/login/POST/build, HO71 không
 * đụng).
 *
 * Residual, không bịa: comment src còn nhiều âm tiết thiếu dấu
 * ngoài lớp dot-3134 (residual dot-3121 khoảng 1.530 dòng);
 * "tuoi" chưa vào lớp này vì mơ hồ tuổi/tươi trong comment
 * ticket tươi (isNoticeHubTicketFresh), cần vòng riêng đối
 * chiếu từng cụm. Thương hiệu "Viet HIS" và tên tổ chức CJK ở
 * dữ liệu DB chờ parent/user quyết, không sửa giả.
 */

// Lớp mới dot-3134: viết đúng mang dấu trước/trên/tương (riêng
// tường minh)/tổng/nguyên/mốc/tiêm; dạng trần không hợp lệ.
const NEW_3134 = new Set('truoc tren tuong tong nguyen moc tiem'.split(' '));

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  return s
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, ' ')
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, ' ')
    .replace(/\$\{[^}]*\}/g, ' ');
}

function stripValid(text: string): string {
  return text
    .replace(/ma\s+trận/gi, 'trận')
    .replace(/thói quen/gi, 'thói');
}

function violationsIn(text: string, bare: Set<string>): string[] {
  const words = clean(stripValid(text)).match(/[\p{L}]+/gu) ?? [];
  const out: string[] = [];
  for (const w of words) {
    const lower = w.toLowerCase();
    if (/^[A-Za-z]+$/.test(w) && bare.has(lower)) out.push(lower);
  }
  return [...new Set(out)];
}

function walk(dir: string, ext: RegExp, out: string[]): void {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== 'node_modules' && name !== '.next') walk(p, ext, out);
    } else if (ext.test(name)) {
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
      const v = violationsIn(line, NEW_3134);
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
  fixed: Record<string, number>;
  cjkHits: string[];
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
  const fixed: Record<string, number> = {
    'trước': 0,
    'trên': 0,
    'tương': 0,
    'tường minh': 0,
    'tổng': 0,
    'nguyên': 0,
    'mốc': 0,
    'tiêm': 0,
  };
  let strings = 0;
  let comments = 0;
  const commentRe = /\/\*[\s\S]*?\*\/|(?<!:)\/\/[^\n]*/g;
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  for (const path of paths) {
    const rel = relative(appRoot, path);
    const raw = readFileSync(path, 'utf8');
    if (raw.match(CJK)) cjkHits.push(rel);
    CJK.lastIndex = 0;
    for (const m of raw.matchAll(commentRe)) {
      comments += 1;
      const v = violationsIn(m[0], NEW_3134);
      if (v.length > 0) {
        const line = raw.slice(0, m.index).split('\n').length;
        commentHits.push(`${rel}:${line} [${v.join(',')}] ${m[0].trim().slice(0, 100)}`);
      }
      for (const key of Object.keys(fixed)) {
        fixed[key] += m[0].toLowerCase().split(key).length - 1;
      }
    }
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    const check = (s: string, index: number) => {
      strings += 1;
      const v = violationsIn(s, NEW_3134);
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
    fixed,
    cjkHits,
  };
  return cachedSrc;
}

/** Giải mã PNG RGBA 8-bit, giữ danh sách chunk để khóa metadata. */
interface Png {
  width: number;
  height: number;
  chunks: string[];
  pixel: (x: number, y: number) => number[];
}

function decodePngBuf(buf: Buffer): Png {
  expect([...buf.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  let width = 0;
  let height = 0;
  const chunks: string[] = [];
  const idat: Buffer[] = [];
  let off = 8;
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    chunks.push(type);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      expect(data[8]).toBe(8); // bit depth
      expect(data[9]).toBe(6); // RGBA
      expect(data[12]).toBe(0); // không interlace
    } else if (type === 'IDAT') {
      idat.push(Buffer.from(data));
    }
    off += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const px = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x += 1) {
      const a = x >= 4 ? px[y * stride + x - 4] : 0;
      const b = y > 0 ? px[(y - 1) * stride + x] : 0;
      const c = x >= 4 && y > 0 ? px[(y - 1) * stride + x - 4] : 0;
      let v = row[x];
      if (filter === 1) v = (v + a) & 0xff;
      else if (filter === 2) v = (v + b) & 0xff;
      else if (filter === 3) v = (v + Math.floor((a + b) / 2)) & 0xff;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 0xff;
      }
      px[y * stride + x] = v;
    }
  }
  return {
    width,
    height,
    chunks,
    pixel: (x, y) => [...px.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)],
  };
}

interface PngStats {
  dominant: number[];
  dominantRatio: number;
  whiteCount: number;
  whiteBbox: [number, number, number, number];
  farthestWhiteRatio: number;
  transparent: number;
  semi: number;
  transparentOutsideCorners: number;
  semiOutsideEdgeBand: number;
  paletteViolations: number;
  hMismatchRatio: number;
  vMismatchRatio: number;
}

function pngStats(png: Png): PngStats {
  const { width: w, height: h } = png;
  const counts = new Map<string, number>();
  let whiteCount = 0;
  let minX = w;
  let maxX = -1;
  let minY = h;
  let maxY = -1;
  let farthest = 0;
  let transparent = 0;
  let semi = 0;
  let transparentOutsideCorners = 0;
  let semiOutsideEdgeBand = 0;
  let paletteViolations = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const [r, g, b, a] = png.pixel(x, y);
      const key = `${r},${g},${b},${a}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
      if (a === 0) {
        transparent += 1;
        const inCorner =
          (x < w * 0.2 || x > w * 0.8) && (y < h * 0.2 || y > h * 0.8);
        if (!inCorner) transparentOutsideCorners += 1;
      } else {
        // Bảng màu chỉ gồm pha xanh ngọc #0f766e với trắng hoặc
        // trong suốt: kênh lục luôn trội, lam không dưới đỏ.
        if (!(g >= r && g >= b - 2 && b >= r - 2)) paletteViolations += 1;
        if (a < 255) {
          semi += 1;
          const inEdgeBand = x < w * 0.2 || x > w * 0.8 || y < h * 0.2 || y > h * 0.8;
          if (!inEdgeBand) semiOutsideEdgeBand += 1;
        }
      }
      if (r === 255 && g === 255 && b === 255 && a === 255) {
        whiteCount += 1;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
        farthest = Math.max(farthest, Math.hypot(x - (w - 1) / 2, y - (h - 1) / 2));
      }
    }
  }
  const [dominantKey, dominantCount] = [...counts.entries()].sort(
    (a, b) => b[1] - a[1],
  )[0];
  let hMismatch = 0;
  let vMismatch = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w / 2; x += 1) {
      if (png.pixel(x, y).join() !== png.pixel(w - 1 - x, y).join()) hMismatch += 1;
    }
  }
  for (let y = 0; y < h / 2; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (png.pixel(x, y).join() !== png.pixel(x, h - 1 - y).join()) vMismatch += 1;
    }
  }
  return {
    dominant: dominantKey.split(',').map(Number),
    dominantRatio: dominantCount / (w * h),
    whiteCount,
    whiteBbox: [minX, maxX, minY, maxY],
    farthestWhiteRatio: farthest / w,
    transparent,
    semi,
    transparentOutsideCorners,
    semiOutsideEdgeBand,
    paletteViolations,
    hMismatchRatio: hMismatch / (w * h),
    vMismatchRatio: vMismatch / (w * h),
  };
}

function expectPngGeometry(png: Png, stats: PngStats, minDominant: number): void {
  expect(png.width).toBe(png.height);
  // Không chunk phụ (tEXt/iTXt/zTXt...) mang chữ lạ vào asset.
  expect(png.chunks[0]).toBe('IHDR');
  expect(png.chunks[png.chunks.length - 1]).toBe('IEND');
  expect(png.chunks.slice(1, -1).every((c) => c === 'IDAT')).toBe(true);
  expect(stats.dominant).toEqual([0x0f, 0x76, 0x6e, 255]);
  expect(stats.dominantRatio).toBeGreaterThan(minDominant);
  expect(stats.paletteViolations).toBe(0);
  expect(stats.transparentOutsideCorners).toBe(0);
  expect(stats.semiOutsideEdgeBand).toBe(0);
  const [minX, maxX, minY, maxY] = stats.whiteBbox;
  expect(maxX - minX).toBe(maxY - minY); // thập vuông
  expect(minX).toBe(minY);
  expect(maxX).toBe(maxY);
  expect(Math.abs((minX + maxX) / 2 - (png.width - 1) / 2)).toBeLessThanOrEqual(1);
  // Thập nằm trong vùng an toàn maskable, chặt hơn bán kính 40%.
  expect(stats.farthestWhiteRatio).toBeLessThan(0.3);
  expect(png.pixel(png.width >> 1, png.height >> 1)).toEqual([255, 255, 255, 255]);
}

describe('dot3134 diacritics lớp mới truoc/tren/tuong/tong/nguyen/moc/tiem', () => {
  it('scanner bắt lớp mới, bỏ qua dạng có dấu/slug/cụm hợp lệ', () => {
    expect(
      violationsIn('truoc tren tuong tong nguyen moc tiem', NEW_3134),
    ).toEqual(['truoc', 'tren', 'tuong', 'tong', 'nguyen', 'moc', 'tiem']);
    expect(
      violationsIn(
        'trước trên tương tường minh tổng nguyên mốc tiêm, ma trận, ' +
          'thói quen, ảnh `02-tong-quan`',
        NEW_3134,
      ),
    ).toEqual([]);
    // Ngoại lệ cụm không che dạng trần đứng riêng.
    expect(violationsIn('quen mat khau', new Set(['quen']))).toEqual(['quen']);
    expect(violationsIn('thói quen viết hoa', new Set(['quen']))).toEqual([]);
  });

  it('quét đủ docs: trên 70 tệp, trên 22000 dòng, 0 hit lớp mới', () => {
    const r = scanDocs();
    expect(r.files).toBeGreaterThan(70);
    expect(r.lines).toBeGreaterThan(22000);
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

  it('sửa docs dot-3123/3125 còn nguyên: ma trận nối dòng, thói quen đúng', () => {
    const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
    const pilot = read('docs/pilot-residual-production-dot3123.md');
    expect(pilot).toContain('ma trận đếm');
    expect(pilot).not.toContain('không sửa ma\n');
    expect(read('docs/zzfake-verify-readonly-dot3125.md')).toContain('thói quen viết hoa');
  });

  it('toàn src: chuỗi hiển thị và comment 0 hit lớp mới, CJK 0', () => {
    const r = scanSrc();
    expect(r.files).toBeGreaterThan(320);
    expect(r.strings).toBeGreaterThan(10000);
    expect(r.comments).toBeGreaterThan(1000);
    expect(r.stringHits).toEqual([]);
    expect(r.commentHits).toEqual([]);
    expect(r.cjkHits).toEqual([]);
  }, 60000);

  it('226 lượt sửa comment lớp mới còn nguyên theo từng âm tiết', () => {
    const { fixed } = scanSrc();
    expect(fixed['trước']).toBeGreaterThanOrEqual(112);
    expect(fixed['trên']).toBeGreaterThanOrEqual(16);
    expect(fixed['tương']).toBeGreaterThanOrEqual(7);
    expect(fixed['tường minh']).toBeGreaterThanOrEqual(7);
    expect(fixed['tổng']).toBeGreaterThanOrEqual(13);
    expect(fixed['nguyên']).toBeGreaterThanOrEqual(69);
    expect(fixed['mốc']).toBeGreaterThanOrEqual(1);
    expect(fixed['tiêm']).toBeGreaterThanOrEqual(1);
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3134), name).toEqual([]);
    }
  });
});

describe('dot3134 pixel PNG favicon/manifest', () => {
  const standalone: Array<[string, number, boolean]> = [
    ['public/icon-192.png', 192, true],
    ['public/icon-512.png', 512, true],
    ['public/icon-maskable-512.png', 512, false],
    ['public/apple-touch-icon.png', 180, false],
  ];

  it.each(standalone)(
    '%s: hình học thập, bảng màu, trong suốt đúng bo góc/nền đầy',
    (rel, size, rounded) => {
      const png = decodePngBuf(readFileSync(join(appRoot, rel)));
      expect(png.width).toBe(size);
      const stats = pngStats(png);
      expectPngGeometry(png, stats, 0.75);
      const [minX, maxX] = stats.whiteBbox;
      expect(minX / size).toBeGreaterThan(0.25);
      expect(minX / size).toBeLessThan(0.29);
      expect(maxX / size).toBeGreaterThan(0.7);
      expect(maxX / size).toBeLessThan(0.75);
      if (rounded) {
        expect(stats.transparent).toBeGreaterThan(0);
        expect(stats.semi).toBeGreaterThan(0);
        expect(png.pixel(0, 0)[3]).toBe(0);
      } else {
        expect(stats.transparent).toBe(0);
        expect(stats.semi).toBe(0);
        expect(png.pixel(0, 0)).toEqual([0x0f, 0x76, 0x6e, 255]);
      }
    },
    60000,
  );

  it('đối xứng pixel: 192/512/maskable tuyệt đối, apple lệch dưới 2%', () => {
    for (const rel of [
      'public/icon-192.png',
      'public/icon-512.png',
      'public/icon-maskable-512.png',
    ]) {
      const stats = pngStats(decodePngBuf(readFileSync(join(appRoot, rel))));
      expect(stats.hMismatchRatio, rel).toBe(0);
      expect(stats.vMismatchRatio, rel).toBe(0);
    }
    const apple = pngStats(
      decodePngBuf(readFileSync(join(appRoot, 'public/apple-touch-icon.png'))),
    );
    expect(apple.hMismatchRatio).toBeLessThan(0.02);
    expect(apple.vMismatchRatio).toBeLessThan(0.02);
  }, 60000);

  it('icon-512 và maskable cùng thập trắng; tỉ lệ trắng nhất quán 192/512', () => {
    const icon512 = pngStats(decodePngBuf(readFileSync(join(appRoot, 'public/icon-512.png'))));
    const maskable = pngStats(
      decodePngBuf(readFileSync(join(appRoot, 'public/icon-maskable-512.png'))),
    );
    const icon192 = pngStats(decodePngBuf(readFileSync(join(appRoot, 'public/icon-192.png'))));
    expect(maskable.whiteCount).toBe(icon512.whiteCount);
    expect(maskable.whiteBbox).toEqual(icon512.whiteBbox);
    // Ngưỡng trắng thuần lệch theo khử răng cưa ở kích thước nhỏ.
    expect(
      Math.abs(icon192.whiteCount / 192 ** 2 - icon512.whiteCount / 512 ** 2),
    ).toBeLessThan(0.015);
    // Hình học SVG thập 136..376 trên 512 khớp bbox PNG 512.
    expect(Math.abs(icon512.whiteBbox[0] - 136)).toBeLessThanOrEqual(3);
    expect(Math.abs(icon512.whiteBbox[1] - 376)).toBeLessThanOrEqual(3);
  }, 60000);

  it('manifest: kích thước khai báo khớp pixel thật, theme khớp màu trội', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as {
      theme_color: string;
      icons: Array<{ src: string; sizes: string; type: string; purpose: string }>;
    };
    expect(readdirSync(join(appRoot, 'public')).sort()).toEqual([
      'apple-touch-icon.png',
      'favicon.ico',
      'icon-192.png',
      'icon-512.png',
      'icon-maskable-512.png',
      'icon.svg',
      'manifest.webmanifest',
    ]);
    for (const icon of manifest.icons) {
      if (icon.type !== 'image/png') continue;
      const png = decodePngBuf(readFileSync(join(appRoot, 'public', icon.src)));
      expect(icon.sizes, icon.src).toBe(`${png.width}x${png.height}`);
      const stats = pngStats(png);
      expectPngGeometry(png, stats, 0.75);
      const dominantHex =
        '#' +
        stats.dominant
          .slice(0, 3)
          .map((v) => v.toString(16).padStart(2, '0'))
          .join('');
      expect(dominantHex, icon.src).toBe(manifest.theme_color);
      if (icon.purpose === 'maskable') {
        expect(stats.transparent, icon.src).toBe(0);
      }
    }
  }, 60000);

  it('favicon.ico: 4 PNG 16/32/48/64 đúng hình học/bảng màu pixel', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    const count = ico.readUInt16LE(4);
    expect(count).toBe(4);
    const sizes: number[] = [];
    for (let i = 0; i < count; i += 1) {
      const entry = 6 + i * 16;
      const size = ico[entry] === 0 ? 256 : ico[entry];
      const bytes = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      const png = decodePngBuf(ico.subarray(offset, offset + bytes));
      expect(png.width).toBe(size);
      const stats = pngStats(png);
      expectPngGeometry(png, stats, 0.4);
      const [minX, maxX] = stats.whiteBbox;
      expect(minX / size).toBeGreaterThan(0.24);
      expect(minX / size).toBeLessThan(0.36);
      expect(maxX / size).toBeGreaterThan(0.6);
      expect(maxX / size).toBeLessThan(0.76);
      sizes.push(size);
    }
    expect(sizes).toEqual([16, 32, 48, 64]);
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(layout).toContain(
      `sizes: '${sizes.map((s) => `${s}x${s}`).join(' ')}'`,
    );
  }, 60000);
});
