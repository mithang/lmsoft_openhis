import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3268 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 cbbfe90d7, tiếp dot-3261 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3261 quét lớp co/ma;
 * residual ghi rõ comment còn âm tiết thiếu dấu dạng trần
 * hợp lệ một phần — quét lại tại base này: lớp tu/va còn
 * 115 lượt trần trên dòng comment src, chuỗi hiển thị 0,
 * docs 0, CJK src+public 0, docs chỉ từ khóa dữ liệu gốc ở
 * ROUTE-INVENTORY; assets chưa khóa CRC/inflate/unfilter
 * từng PNG, pixel tâm/góc/cạnh, số pixel trắng/nền, alpha
 * góc từng entry ICO, khai báo kích thước layout đối chiếu
 * kích thước thật, tồn kho public và tính thuần nội bộ SVG)
 * -> Review (senior tự approve lớp mới dot-3268: đối chiếu
 * tay từng ngữ cảnh vì đồng âm — tu là từ 45 (từ khóa/từ
 * chối/lấy từ/identity từ session), tự 27 (tự động/tự đặt/
 * tự khai/tự chứa/thu tự/tuần tự/tương tự), tử 2 (phần tử);
 * va là và 40, giữ va chạm 1 đúng chính tả; slug tu-dien
 * trong backtick/gạch nối là route không chạm; không chạm
 * identifier/key/route/logic, diff chỉ comment đã chứng
 * minh bằng cách gỡ comment hai phía khớp HEAD)
 * -> Development (sửa 114 lượt lớp mới trong comment ở 25
 * tệp src; thêm khóa này)
 * -> Testing (targeted dot3268 + dot3261 + dot3254 +
 * dot3247 + dot3240 + dot3233 + dot3220 + dot3212 +
 * dot3205 + dot3199)
 * -> Review (docs/chuỗi/comment 0 hit lớp mới ngoài va
 * chạm; CJK src+public 0, docs chỉ còn từ khóa dữ liệu gốc
 * ở ROUTE-INVENTORY; public đúng 7 tệp, PNG CRC đúng +
 * inflate/unfilter ra pixel tâm trắng/nền theme/góc đúng
 * any trong suốt và maskable/apple đầy nền, ICO pixel tâm
 * trắng + alpha góc khớp, layout/manifest khai kích thước
 * khớp kích thước thật, SVG chỉ phần tử nội bộ + aria
 * trỏ đúng id)
 * -> Publishing (commit cục bộ cho parent; không merge/
 * push/login/POST/build, HO71 không đụng).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu
 * dạng trần hợp lệ một phần (qua/thay/dung/ngay/cung/chu/
 * quan/nam/gom/thang/doc/che/giai...) cần đối chiếu cụm
 * riêng từng lớp; thương hiệu "Viet HIS" và tên tổ chức
 * CJK ở dữ liệu DB chờ bệnh viện thật/parent quyết, không
 * sửa giả.
 */

// Lớp mới dot-3268: dạng trần trong comment corpus luôn
// thiếu dấu ngoài va chạm/va đập đúng chính tả; viết đúng
// là từ/tự/tử, và.
const NEW_3268 = new Set('tu va'.split(' '));

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  return s
    // Cụm đúng chính tả: va chạm/va đập không thiếu dấu, kể
    // cả khi tách dòng/chèn sao comment trong docs/comment.
    .replace(/va([\s*]+)(chạm|đập)/gi, 'xong$1$2')
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    // Chỉ slug gạch nối/gạch dưới là identifier (tu-dien là
    // route từ điển); ghép gạch chéo vẫn bắt cả hai phía.
    .replace(/[A-Za-z0-9_]+(?:-[A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/[A-Za-z]+(?:_[A-Za-z0-9]+)+/g, ' ')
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
    const prose = raw
      .replace(/```[\s\S]*?```/g, (m) =>
        '\n'.repeat(m.split('\n').length - 1),
      )
      // Cụm đúng chính tả tách dòng vẫn hợp lệ.
      .replace(/va(\s*\n\s*)(chạm|đập)/g, 'xong$1$2');
    prose.split('\n').forEach((line, i) => {
      lines += 1;
      if (CJK.test(line)) cjkLines.push(`${rel}:${i + 1} ${line.trim()}`);
      CJK.lastIndex = 0;
      const v = violationsIn(line, NEW_3268);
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
      const v = violationsIn(m[0], NEW_3268);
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
      const v = violationsIn(s, NEW_3268);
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

describe('dot3268 diacritics lớp mới tu/va', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/slug/route/va chạm', () => {
    expect(violationsIn('tu va trang/tu khoa va', NEW_3268)).toEqual([
      ...NEW_3268,
    ]);
    expect(
      violationsIn(
        'từ khóa, tự động, phần tử, thu tự, tuần tự, tương tự, ' +
          'và, va chạm, va đập, tu-dien, chon-co-so',
        NEW_3268,
      ),
    ).toEqual([]);
    // Gạch chéo không phải slug: vẫn bắt cả hai phía.
    expect(violationsIn('trang/tu, tu/va', NEW_3268)).toEqual(['tu', 'va']);
  });

  it('quét đủ docs: trên 130 tệp, trên 24000 dòng, 0 hit lớp mới ngoài va chạm', () => {
    const r = scanDocs();
    expect(r.files).toBeGreaterThan(130);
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
    // Va chạm đúng chính tả vẫn còn nguyên trong comment.
    expect(r.commentCorpus).toContain('gây va chạm');
  }, 60000);

  it('114 lượt sửa comment còn nguyên, ngữ cảnh đồng âm đúng nghĩa', () => {
    const { commentCorpus } = scanSrc();
    // tu là từ: nguồn/từ khóa/từ chối.
    expect(commentCorpus).toContain('identity chi từ');
    expect(commentCorpus).toContain('đổi trang/từ khoa/khoa');
    expect(commentCorpus).toContain('client mới từ chối');
    expect(commentCorpus).toContain('identity từ session');
    expect(commentCorpus).toContain('Bất biến từ normalizeVisitNum');
    // tu là tự: tự động/tự đặt/tự khai/tự chứa/thu tự.
    expect(commentCorpus).toContain('panel chi-doc tự dong');
    expect(commentCorpus).toContain('route tự đặt');
    expect(commentCorpus).toContain('tự khai user/orgid');
    expect(commentCorpus).toContain('notice lib tự');
    expect(commentCorpus).toContain('lấy dung thu tự');
    expect(commentCorpus).toContain('mã tuần tự');
    expect(commentCorpus).toContain('uy quyền tương tự');
    expect(commentCorpus).not.toContain('từ dong');
    expect(commentCorpus).not.toContain('tự chối');
    expect(commentCorpus).not.toContain('tự khoa');
    // tu là tử: phần tử; va là và.
    expect(commentCorpus).toContain('không doan phần tử nào');
    expect(commentCorpus).toContain('phần tử không phải');
    expect(commentCorpus).toContain('người gửi và không rate-limit');
    expect(commentCorpus).toContain('hiện và có');
    expect(commentCorpus).not.toContain('và chạm');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3268), name).toEqual([]);
    }
  });
});

// CRC32 (IEEE) cho chunk PNG, bảng tính một lần.
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

interface PngImage {
  side: number;
  pixel: (x: number, y: number) => number[];
  white: number;
  theme: number;
}

// Giải mã PNG RGBA 8-bit: kiểm CRC từng chunk, inflate
// IDAT, unfilter từng dòng (filter 0-4), đếm pixel trắng
// thập và nền theme #0f766e.
function decodePng(buf: Buffer, label: string): PngImage {
  expect([...buf.subarray(0, 8)], label).toEqual([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  const side = buf.readUInt32BE(16);
  expect(buf.readUInt32BE(20), label).toBe(side);
  const idat: Buffer[] = [];
  let off = 8;
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.subarray(off + 4, off + 8).toString('ascii');
    const stored = buf.readUInt32BE(off + 8 + len);
    expect(crc32(buf.subarray(off + 4, off + 8 + len)), `${label} CRC ${type}`).toBe(stored);
    if (type === 'IDAT') idat.push(buf.subarray(off + 8, off + 8 + len));
    off += 12 + len;
  }
  expect(off, label).toBe(buf.length);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = side * 4;
  expect(raw.length, label).toBe(side * (1 + stride));
  const rows: Buffer[] = [];
  let prev = Buffer.alloc(stride);
  let pos = 0;
  for (let y = 0; y < side; y += 1) {
    const filter = raw[pos];
    pos += 1;
    const line = Buffer.from(raw.subarray(pos, pos + stride));
    pos += stride;
    for (let i = 0; i < stride; i += 1) {
      const a = i >= 4 ? line[i - 4] : 0;
      const b = prev[i];
      const c = i >= 4 ? prev[i - 4] : 0;
      if (filter === 1) line[i] = (line[i] + a) & 0xff;
      else if (filter === 2) line[i] = (line[i] + b) & 0xff;
      else if (filter === 3) line[i] = (line[i] + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        const pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        line[i] = (line[i] + pred) & 0xff;
      } else {
        expect(filter, `${label} filter dòng ${y}`).toBe(0);
      }
    }
    rows.push(line);
    prev = line;
  }
  const pixel = (x: number, y: number) => [...rows[y].subarray(x * 4, x * 4 + 4)];
  let white = 0;
  let theme = 0;
  for (let y = 0; y < side; y += 1) {
    for (let x = 0; x < side; x += 1) {
      const [r, g, b, a] = pixel(x, y);
      if (r === 255 && g === 255 && b === 255 && a === 255) white += 1;
      if (r === 0x0f && g === 0x76 && b === 0x6e && a === 255) theme += 1;
    }
  }
  return { side, pixel, white, theme };
}

const THEME = [0x0f, 0x76, 0x6e, 255];
const WHITE = [255, 255, 255, 255];
const CLEAR = [0, 0, 0, 0];

describe('dot3268 assets pixel/CRC/khai báo kích thước/SVG nội bộ', () => {
  it('public đúng 7 tệp assets, không tệp lạ/thiếu', () => {
    expect(readdirSync(join(appRoot, 'public')).sort()).toEqual([
      'apple-touch-icon.png',
      'favicon.ico',
      'icon-192.png',
      'icon-512.png',
      'icon-maskable-512.png',
      'icon.svg',
      'manifest.webmanifest',
    ]);
  });

  it('PNG: CRC đúng, tâm trắng thập, cạnh giữa nền theme, góc any trong suốt/maskable+apple đầy nền', () => {
    const expected: Record<string, { side: number; white: number; theme: number; corner: number[] }> = {
      'apple-touch-icon.png': { side: 180, white: 3441, theme: 27482, corner: THEME },
      'icon-192.png': { side: 192, white: 3816, theme: 29688, corner: CLEAR },
      'icon-512.png': { side: 512, white: 30116, theme: 218004, corner: CLEAR },
      'icon-maskable-512.png': { side: 512, white: 30116, theme: 227292, corner: THEME },
    };
    for (const [name, want] of Object.entries(expected)) {
      const img = decodePng(readFileSync(join(appRoot, 'public', name)), name);
      expect(img.side, name).toBe(want.side);
      expect(img.white, `${name} pixel trắng`).toBe(want.white);
      expect(img.theme, `${name} pixel nền`).toBe(want.theme);
      const mid = Math.floor(want.side / 2);
      expect(img.pixel(mid, mid), `${name} tâm`).toEqual(WHITE);
      expect(img.pixel(mid, 2), `${name} cạnh trên`).toEqual(THEME);
      expect(img.pixel(2, mid), `${name} cạnh trái`).toEqual(THEME);
      expect(img.pixel(0, 0), `${name} góc trên trái`).toEqual(want.corner);
      expect(img.pixel(want.side - 1, 0), `${name} góc trên phải`).toEqual(want.corner);
      expect(img.pixel(0, want.side - 1), `${name} góc dưới trái`).toEqual(want.corner);
      expect(img.pixel(want.side - 1, want.side - 1), `${name} góc dưới phải`).toEqual(want.corner);
    }
    // Thập trắng 512 any và maskable cùng hình học: số
    // pixel trắng bằng nhau, maskable chỉ thêm nền góc.
    const any512 = decodePng(readFileSync(join(appRoot, 'public/icon-512.png')), 'icon-512');
    const mask512 = decodePng(
      readFileSync(join(appRoot, 'public/icon-maskable-512.png')),
      'icon-maskable-512',
    );
    expect(mask512.white).toBe(any512.white);
    expect(mask512.theme).toBeGreaterThan(any512.theme);
  }, 60000);

  it('favicon.ico: PNG nhúng CRC đúng, tâm trắng, alpha góc khớp bo tròn', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    const entries: [number, number, number, number][] = [
      // [cạnh, byte PNG nhúng, offset, alpha góc]
      [16, 520, 70, 7],
      [32, 933, 590, 2],
      [48, 1190, 1523, 0],
      [64, 1352, 2713, 0],
    ];
    for (const [side, size, offset, cornerAlpha] of entries) {
      const img = decodePng(ico.subarray(offset, offset + size), `ico ${side}`);
      expect(img.side).toBe(side);
      const mid = Math.floor(side / 2);
      expect(img.pixel(mid, mid), `ico ${side} tâm`).toEqual(WHITE);
      expect(img.pixel(0, 0)[3], `ico ${side} alpha góc`).toBe(cornerAlpha);
      expect(img.white, `ico ${side} có thập trắng`).toBeGreaterThan(0);
      expect(img.theme, `ico ${side} có nền theme`).toBeGreaterThan(0);
    }
  }, 60000);

  it('layout/manifest khai kích thước khớp kích thước thật của tệp', () => {
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as { icons: { purpose: string; sizes: string; src: string; type: string }[] };
    const pngSide = (name: string) =>
      readFileSync(join(appRoot, 'public', name)).readUInt32BE(16);
    // Manifest: mỗi icon PNG khai sizes đúng cạnh thật,
    // cặp purpose+sizes không trùng, src tồn tại.
    const combos = new Set<string>();
    for (const icon of manifest.icons) {
      expect(existsSync(join(appRoot, 'public', icon.src.slice(1))), icon.src).toBe(true);
      const combo = `${icon.purpose} ${icon.sizes} ${icon.type}`;
      expect(combos.has(combo), combo).toBe(false);
      combos.add(combo);
      if (icon.type === 'image/png') {
        const side = pngSide(icon.src.slice(1));
        expect(icon.sizes, icon.src).toBe(`${side}x${side}`);
      }
    }
    expect([...combos].sort()).toEqual([
      'any 192x192 image/png',
      'any 512x512 image/png',
      'any any image/svg+xml',
      'maskable 512x512 image/png',
    ]);
    // Layout: favicon sizes đúng dãy entry ICO thật.
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    const icoSides = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico[6 + i * 16]);
    const declared = layout.match(/sizes: '([\d x]+)',\s*\n\s*type: 'image\/x-icon'/)?.[1];
    expect(declared).toBe(icoSides.map((s) => `${s}x${s}`).join(' '));
    // Layout: apple 180 và OG 512 khớp cạnh PNG thật.
    expect(layout).toContain(
      `{ url: '/apple-touch-icon.png', sizes: '${pngSide('apple-touch-icon.png')}x${pngSide('apple-touch-icon.png')}', type: 'image/png' }`,
    );
    expect(layout).toContain(`width: ${pngSide('icon-512.png')},`);
    expect(layout).toContain(`height: ${pngSide('icon-512.png')},`);
    // Mọi đường dẫn icon layout khai đều có tệp public thật.
    for (const m of layout.matchAll(/url: '\/([^']+)'/g)) {
      expect(existsSync(join(appRoot, 'public', m[1])), m[1]).toBe(true);
    }
  });

  it('SVG thuần nội bộ: đúng 5 phần tử, không script/image/href ngoài, aria trỏ đúng id', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    const tags = [...svg.matchAll(/<([a-zA-Z][\w-]*)\b/g)].map((m) => m[1]);
    expect(tags).toEqual(['svg', 'title', 'desc', 'rect', 'path']);
    expect(svg).not.toMatch(/<script|<image|<use|href=|xlink|url\(/);
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-labelledby="title desc"');
    expect(svg).toContain('<title id="title">');
    expect(svg).toContain('<desc id="desc">');
    // Chỉ một namespace SVG chuẩn, không tài nguyên ngoài.
    expect(svg.match(/https?:\/\/[^"\s]+/g)).toEqual(['http://www.w3.org/2000/svg']);
  });
});
