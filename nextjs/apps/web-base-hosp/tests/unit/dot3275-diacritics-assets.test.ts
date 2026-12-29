import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3275 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 cedfe23c8, tiếp dot-3268 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3268 quét lớp tu/va;
 * residual ghi rõ comment còn âm tiết thiếu dấu dạng trần
 * hợp lệ một phần — quét lại tại base này: lớp de/ben/canh/
 * den còn 73 lượt trần trên dòng comment src, chuỗi hiển
 * thị 0, docs 0, CJK src+public 0, docs chỉ từ khóa dữ
 * liệu gốc ở ROUTE-INVENTORY; assets đã khóa sha/CRC/pixel/
 * manifest/layout ở các lớp trước, còn khe palette màu,
 * hộp bao thập trắng, đối xứng, pixel trong suốt một phần,
 * tính liên tục offset ICO, vùng an toàn maskable của SVG
 * và tương phản theme/nền)
 * -> Review (senior tự approve lớp mới dot-3275: đối chiếu
 * tay từng ngữ cảnh vì đồng âm — de là để 53, đè 7 (ghi
 * đè), đề 2 (tieu đề, tieu thuộc lớp sau); ben là bên 4,
 * canh là cạnh 2, den là đến 3; 2 trích nguyên văn legacy
 * chứa de giữ nguyên không sửa giả; không chạm identifier/
 * key/route/logic/display đã đúng, diff chỉ comment đã
 * chứng minh bằng cách gỡ comment hai phía khớp HEAD và
 * gỡ dấu từng dòng sửa khớp dòng gốc)
 * -> Development (sửa 71 lượt lớp mới trong comment ở 22
 * tệp src, cập nhật 3 assert cũ dot3157/dot3254 trỏ cụm
 * vừa có dấu; thêm khóa này)
 * -> Testing (targeted dot3275 + dot3268 + dot3261 +
 * dot3254 + dot3247 + dot3240 + dot3233 + dot3220 +
 * dot3212 + dot3205 + dot3199 + dot3192 + dot3157)
 * -> Review (docs/chuỗi/comment 0 hit lớp mới ngoài 2
 * trích nguyên văn; CJK src+public 0, docs chỉ còn từ
 * khóa dữ liệu gốc ở ROUTE-INVENTORY; public đúng 7 tệp,
 * PNG palette/hộp bao/đối xứng/trong suốt khóa cứng, ICO
 * offset liên tục không khe/chồng và hết đúng cuối tệp,
 * SVG thập nằm trong vùng an toàn maskable, tương phản
 * trắng/theme và theme/nền trên 4,5:1)
 * -> Publishing (commit cục bộ cho parent; không merge/
 * push/login/POST/build, HO71 không đụng, Shell.tsx không
 * đụng).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu
 * dạng trần hợp lệ một phần (qua/thay/dung/ngay/cung/chu/
 * quan/nam/gom/thang/doc/che/giai/tieu/chi/da/gia/lang/
 * hong...) cần đối chiếu cụm riêng từng lớp; thương hiệu
 * "Viet HIS" và tên tổ chức CJK ở dữ liệu DB chờ bệnh viện
 * thật/parent quyết, không sửa giả.
 */

// Lớp mới dot-3275: dạng trần trong comment corpus luôn
// thiếu dấu ngoài 2 trích nguyên văn; viết đúng là để/đè/
// đề, bên, cạnh, đến.
const NEW_3275 = new Set('de ben canh den'.split(' '));

// Trích nguyên văn giữ đúng gốc: chữ trạng thái rỗng gốc
// trong visit-num và câu entity gốc trong notice, không
// phải nội dung hiển thị của portal (hiển thị thật đã có
// dấu, khóa ở dưới).
const QUOTED_3275 = [
  'luot kham de ve bieu do',
  'duy nhat trong lan nay, de gui',
];

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  for (const q of QUOTED_3275) s = s.split(q).join(' ');
  return s
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    // Chỉ slug gạch nối/gạch dưới là identifier; ghép gạch
    // chéo vẫn bắt cả hai phía.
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
    const prose = raw.replace(/```[\s\S]*?```/g, (m) =>
      '\n'.repeat(m.split('\n').length - 1),
    );
    prose.split('\n').forEach((line, i) => {
      lines += 1;
      if (CJK.test(line)) cjkLines.push(`${rel}:${i + 1} ${line.trim()}`);
      CJK.lastIndex = 0;
      const v = violationsIn(line, NEW_3275);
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
      const v = violationsIn(m[0], NEW_3275);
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
      const v = violationsIn(s, NEW_3275);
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

describe('dot3275 diacritics lớp mới de/ben/canh/den', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/slug/trích nguyên văn', () => {
    expect(violationsIn('de ben canh den trang/de', NEW_3275)).toEqual([
      ...NEW_3275,
    ]);
    expect(
      violationsIn(
        'để, ghi đè, tieu đề, bên dưới, cạnh ô, cho đến, ' +
          'du-lieu-co-ban, de-gui, luot kham de ve bieu do, ' +
          'duy nhat trong lan nay, de gui',
        NEW_3275,
      ),
    ).toEqual([]);
    // Gạch chéo không phải slug: vẫn bắt cả hai phía.
    expect(violationsIn('trang/de, ben/canh', NEW_3275)).toEqual([
      'de',
      'ben',
      'canh',
    ]);
  });

  it('quét đủ docs: trên 130 tệp, trên 24000 dòng, 0 hit lớp mới', () => {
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
    // Hiển thị thật của trích nguyên văn đã có dấu đầy đủ.
    expect(r.corpus).toContain('Chưa có số liệu lượt khám để vẽ biểu đồ.');
  }, 60000);

  it('71 lượt sửa comment còn nguyên, ngữ cảnh đồng âm đúng nghĩa', () => {
    const { commentCorpus } = scanSrc();
    // de là để.
    expect(commentCorpus).toContain('canonical để client đối chiếu');
    expect(commentCorpus).toContain('expectedUserCode để 3 component');
    expect(commentCorpus).toContain('chi để suy payload');
    expect(commentCorpus).toContain('field so để trong');
    expect(commentCorpus).toContain('tra null để caller');
    expect(commentCorpus).toContain("'' để UI hiện");
    expect(commentCorpus).toContain('reload để server render');
    expect(commentCorpus).toContain('không import để giữ');
    // de là đè/đề.
    expect(commentCorpus).toContain('ghi đè kết qua mới');
    expect(commentCorpus).toContain('lưu ghi đè B');
    expect(commentCorpus).toContain('không ghi đè du liệu cu');
    expect(commentCorpus).toContain('ghi đè authGroups');
    expect(commentCorpus).toContain('tên/tiêu đề 2000'); // dot-3284: tieu -> tiêu
    // 'ghi để' hợp lệ ở ngữ cảnh khác (payload ghi để khóa).
    expect(commentCorpus).toContain('payload ghi để khóa');
    expect(commentCorpus).not.toContain('tieu để');
    // ben/canh/den là bên/cạnh/đến.
    expect(commentCorpus).toContain('guard bên dưới');
    expect(commentCorpus).toContain('một bên che bên kia');
    expect(commentCorpus).toContain('trang bên trong');
    expect(commentCorpus).toContain('banner lẫn cạnh o');
    expect(commentCorpus).toContain('lỗi inline cạnh o');
    expect(commentCorpus).toContain('cho đến nút Tìm/Enter');
    expect(commentCorpus).toContain('đích đến đã trim');
    expect(commentCorpus).toContain('có the đến trước');
    expect(commentCorpus).not.toContain('banner lẫn cảnh');
    expect(commentCorpus).not.toContain('đèn nút');
    // Hai trích nguyên văn legacy còn nguyên, không sửa giả.
    expect(commentCorpus).toContain('luot kham de ve bieu do."');
    expect(commentCorpus).toContain('"duy nhat trong lan nay, de gui');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3275), name).toEqual([]);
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
  colors: number;
  whiteBox: [number, number, number, number];
  symmetric: boolean;
  transparent: number;
  partialAlpha: number;
}

// Giải mã PNG RGBA 8-bit: kiểm CRC từng chunk, inflate
// IDAT, unfilter từng dòng (filter 0-4), rồi đo palette,
// hộp bao pixel trắng thập, đối xứng hai trục và alpha.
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
  const palette = new Set<string>();
  let minX = side;
  let maxX = -1;
  let minY = side;
  let maxY = -1;
  let transparent = 0;
  let partialAlpha = 0;
  let symmetric = true;
  for (let y = 0; y < side; y += 1) {
    for (let x = 0; x < side; x += 1) {
      const px = pixel(x, y);
      palette.add(px.join(','));
      if (px[0] === 255 && px[1] === 255 && px[2] === 255 && px[3] === 255) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
      if (px[3] === 0) transparent += 1;
      else if (px[3] < 255) partialAlpha += 1;
      const mirrorX = pixel(side - 1 - x, y);
      const mirrorY = pixel(x, side - 1 - y);
      if (px.join(',') !== mirrorX.join(',') || px.join(',') !== mirrorY.join(',')) {
        symmetric = false;
      }
    }
  }
  return {
    side,
    pixel,
    colors: palette.size,
    whiteBox: [minX, maxX, minY, maxY],
    symmetric,
    transparent,
    partialAlpha,
  };
}

describe('dot3275 assets palette/hộp bao/ICO liên tục/SVG vùng an toàn/tương phản', () => {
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

  it('PNG: palette, hộp bao thập trắng, đối xứng và alpha khóa cứng từng tệp', () => {
    const expected: Record<
      string,
      {
        side: number;
        colors: number;
        whiteBox: [number, number, number, number];
        symmetric: boolean;
        transparent: number;
        partialAlpha: number;
      }
    > = {
      // Apple 180 không đối xứng tuyệt đối do co lẻ: hộp
      // bao trắng 48..130 (rộng 83) lệch tâm nửa pixel.
      'apple-touch-icon.png': {
        side: 180,
        colors: 71,
        whiteBox: [48, 130, 48, 130],
        symmetric: false,
        transparent: 0,
        partialAlpha: 0,
      },
      'icon-192.png': {
        side: 192,
        colors: 121,
        whiteBox: [52, 139, 52, 139],
        symmetric: true,
        transparent: 868,
        partialAlpha: 596,
      },
      'icon-512.png': {
        side: 512,
        colors: 216,
        whiteBox: [137, 374, 137, 374],
        symmetric: true,
        transparent: 7148,
        partialAlpha: 1696,
      },
      // Maskable cùng hộp bao thập với bản any 512 nhưng
      // nền đầy: ít màu khử răng cưa góc hơn, alpha đầy.
      'icon-maskable-512.png': {
        side: 512,
        colors: 27,
        whiteBox: [137, 374, 137, 374],
        symmetric: true,
        transparent: 0,
        partialAlpha: 0,
      },
    };
    for (const [name, want] of Object.entries(expected)) {
      const img = decodePng(readFileSync(join(appRoot, 'public', name)), name);
      expect(img.side, name).toBe(want.side);
      expect(img.colors, `${name} palette`).toBe(want.colors);
      expect(img.whiteBox, `${name} hộp bao trắng`).toEqual(want.whiteBox);
      expect(img.symmetric, `${name} đối xứng`).toBe(want.symmetric);
      expect(img.transparent, `${name} trong suốt`).toBe(want.transparent);
      expect(img.partialAlpha, `${name} alpha một phần`).toBe(want.partialAlpha);
      // Hộp bao thập là hình vuông, tâm hộp trùng tâm ảnh
      // trong nửa pixel (kể cả apple co lẻ).
      const [minX, maxX, minY, maxY] = img.whiteBox;
      expect(maxX - minX, `${name} hộp vuông ngang`).toBe(maxY - minY);
      expect(Math.abs((minX + maxX) / 2 - (want.side - 1) / 2), name).toBeLessThanOrEqual(0.5);
      expect(Math.abs((minY + maxY) / 2 - (want.side - 1) / 2), name).toBeLessThanOrEqual(0.5);
    }
  }, 60000);

  it('favicon.ico: entry tăng dần, offset liên tục không khe/chồng, hết đúng cuối tệp', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    const count = ico.readUInt16LE(4);
    expect(count).toBe(4);
    let expectedOffset = 6 + count * 16;
    let prevSide = 0;
    for (let i = 0; i < count; i += 1) {
      const entry = 6 + i * 16;
      const side = ico[entry];
      expect(ico[entry + 1], `ico ${side} cao`).toBe(side);
      expect(ico[entry + 2], `ico ${side} palette`).toBe(0);
      expect(ico[entry + 3], `ico ${side} reserved`).toBe(0);
      expect(ico.readUInt16LE(entry + 4), `ico ${side} planes`).toBe(0);
      expect(ico.readUInt16LE(entry + 6), `ico ${side} bitcount`).toBe(32);
      const size = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      expect(side, `ico entry ${i} tăng dần`).toBeGreaterThan(prevSide);
      expect(offset, `ico ${side} offset liên tục`).toBe(expectedOffset);
      const img = decodePng(ico.subarray(offset, offset + size), `ico ${side}`);
      expect(img.side).toBe(side);
      // Entry nhỏ khử răng cưa không đối xứng tuyệt đối,
      // nhưng hộp bao thập trắng vẫn vuông và cân tâm.
      expect(img.symmetric, `ico ${side} đối xứng`).toBe(false);
      const wantIco: Record<number, { colors: number; whiteBox: number[] }> = {
        16: { colors: 57, whiteBox: [5, 10, 5, 10] },
        32: { colors: 81, whiteBox: [9, 22, 9, 22] },
        48: { colors: 118, whiteBox: [13, 34, 13, 34] },
        64: { colors: 110, whiteBox: [18, 46, 18, 46] },
      };
      expect(img.colors, `ico ${side} palette`).toBe(wantIco[side].colors);
      expect(img.whiteBox, `ico ${side} hộp bao trắng`).toEqual(wantIco[side].whiteBox);
      prevSide = side;
      expectedOffset = offset + size;
    }
    expect(expectedOffset).toBe(ico.length);
  }, 60000);

  it('SVG: thập nằm trọn trong vùng an toàn maskable, bo góc nền khóa cứng', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    const viewBox = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
    expect(viewBox?.slice(1)).toEqual(['512', '512']);
    const rect = svg.match(/<rect width="(\d+)" height="(\d+)" rx="(\d+)" fill="(#[0-9a-f]+)"\/>/);
    expect(rect?.slice(1)).toEqual(['512', '512', '96', '#0f766e']);
    // Path thập: M216 136 h80 v80 h80 v80 h-80 v80 h-80
    // v-80 h-80 v-80 h80 z — hộp bao 136..376 cả hai trục,
    // tay thập rộng 80, tâm 256.
    const d = svg.match(/<path fill="#ffffff" d="([^"]+)"\/>/)?.[1];
    expect(d).toBe('M216 136h80v80h80v80h-80v80h-80v-80h-80v-80h80z');
    const crossMin = 216 - 80;
    const crossMax = 216 + 80 + 80;
    expect([crossMin, crossMax]).toEqual([136, 376]);
    // Vùng an toàn maskable là vòng tròn tâm 256 bán kính
    // 40% cạnh (204,8); điểm thập xa tâm nhất là góc tay
    // thập (136,216): khoảng cách căn(120^2+40^2) < 204,8.
    const farthest = Math.hypot(256 - crossMin, 40);
    expect(farthest).toBeLessThan(0.4 * 512);
    // Hộp bao trắng PNG 512 (137..374) khớp hộp bao SVG
    // co theo pixel trong 1 pixel khử răng cưa.
    const png = decodePng(readFileSync(join(appRoot, 'public/icon-512.png')), 'icon-512');
    expect(Math.abs(png.whiteBox[0] - crossMin)).toBeLessThanOrEqual(1);
    expect(Math.abs(png.whiteBox[1] - (crossMax - 1))).toBeLessThanOrEqual(1);
  }, 60000);

  it('tương phản trắng/theme và theme/nền manifest trên 4,5:1, khóa số đo', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as { background_color: string; theme_color: string };
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(layout).toContain(`themeColor: '${manifest.theme_color}'`);
    const luminance = (hex: string) => {
      const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const linear = rgb.map((c) =>
        c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
      );
      return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
    };
    const contrast = (a: string, b: string) => {
      const la = luminance(a);
      const lb = luminance(b);
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    };
    // Thập trắng trên nền theme và theme trên nền sáng
    // manifest đều đạt WCAG AA cho chữ thường (4,5:1).
    expect(contrast('#ffffff', manifest.theme_color)).toBeCloseTo(5.4733, 3);
    expect(contrast('#ffffff', manifest.theme_color)).toBeGreaterThan(4.5);
    expect(contrast(manifest.theme_color, manifest.background_color)).toBeCloseTo(5.2312, 3);
    expect(contrast(manifest.theme_color, manifest.background_color)).toBeGreaterThan(4.5);
  });
});
