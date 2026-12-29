import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3284 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 aede682b5, tiếp dot-3275 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3275 quét lớp
 * de/ben/canh/den; quét lại tại base này: lớp da/chan/hong/
 * cac/rang/tieu/tam/mui/phoi còn 203 lượt trần thật trên
 * dòng comment src, chuỗi hiển thị 0 ngoài tên thuốc dữ
 * liệu thật, docs 0 ngoài tên thuốc và mã băm, CJK
 * src+public 0, docs chỉ từ khóa dữ liệu gốc ở
 * ROUTE-INVENTORY; assets đã khóa sha/CRC/pixel/palette/
 * hộp bao/đối xứng/manifest/layout ở các lớp trước, còn
 * khe tổng kênh màu, phân bố filter từng dòng, bố cục
 * chunk, chênh lệch maskable so với bản any, đóng tham
 * chiếu layout/manifest/public hai chiều và diện tích
 * thập SVG)
 * -> Review (senior tự approve lớp mới dot-3284: đối chiếu
 * tay từng ngữ cảnh vì đồng âm — da là đã 97, đa 7 (tối
 * đa), Đã 2; chan là chặn 42, chắn 4 (chac chắn), chân 1
 * (gach chân); hong là hỏng 33; cac là các 5, rang là
 * ràng 6, tieu là tiêu 2, tam là tạm 1, mui là múi 2,
 * phoi là phơi 1; tên thuốc dữ liệu thật Hong hoa và mã
 * băm chứa da giữ nguyên không sửa giả, slug chan-doan
 * giữ nguyên; không chạm identifier/key/route/logic/
 * display đã đúng, diff chỉ comment đã chứng minh bằng
 * cách gỡ comment hai phía khớp HEAD và gỡ dấu hai phía
 * từng dòng sửa khớp nhau)
 * -> Development (sửa 203 lượt lớp mới trong comment ở 30
 * tệp src, cập nhật 10 assert cũ dot3137/dot3163/dot3179/
 * dot3199/dot3205/dot3275 trỏ cụm vừa có dấu; thêm khóa này)
 * -> Testing (targeted dot3284 + các khóa diacritics/
 * assets lớp trước)
 * -> Review (docs/chuỗi/comment 0 hit lớp mới ngoài tên
 * thuốc dữ liệu thật và mã băm; CJK src+public 0, docs
 * chỉ còn từ khóa dữ liệu gốc ở ROUTE-INVENTORY; public
 * đúng 7 tệp, PNG/ICO tổng kênh/filter/chunk khóa cứng,
 * maskable chỉ khác bản any ngoài bo góc, mọi tham chiếu
 * layout/manifest đều có tệp thật và mọi tệp public đều
 * được tham chiếu, diện tích thập SVG khóa cứng)
 * -> Publishing (commit cục bộ cho parent; không merge/
 * push/login/POST/build, HO71 không đụng, Shell.tsx không
 * đụng).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu
 * dạng trần hợp lệ một phần (qua/thay/dung/ngay/cung/chu/
 * quan/nam/gom/thang/doc/che/giai/chi/gia/lang/bay...)
 * cần đối chiếu cụm riêng từng lớp; thương hiệu
 * "Viet HIS", tên thuốc dữ liệu thật Hong hoa và tên tổ
 * chức CJK ở dữ liệu DB chờ bệnh viện thật/parent quyết,
 * không sửa giả.
 */

// Lớp mới dot-3284: dạng trần trong comment corpus luôn
// thiếu dấu ngoài tên thuốc dữ liệu thật; viết đúng là
// đã/đa, chặn/chắn/chân, hỏng, các, ràng, tiêu, tạm,
// múi, phơi.
const NEW_3284 = new Set('da chan hong cac rang tieu tam mui phoi'.split(' '));

// Tên thuốc dữ liệu thật giữ đúng gốc (placeholder tìm
// thuốc và fixture đã verify live), không phải nội dung
// hiển thị tự soạn của portal.
const QUOTED_3284 = ['Hong hoa', '"Hong"'];

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  for (const q of QUOTED_3284) s = s.split(q).join(' ');
  return s
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    // Mã băm/token lẫn chữ số (da0194c55, 4f1ae90da) là
    // identifier, không phải âm tiết tiếng Việt.
    .replace(/\b(?=[A-Za-z0-9]*\d)[A-Za-z0-9]+\b/g, ' ')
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
      const v = violationsIn(line, NEW_3284);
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
      const v = violationsIn(m[0], NEW_3284);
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
      const v = violationsIn(s, NEW_3284);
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

describe('dot3284 diacritics lớp mới da/chan/hong/cac/rang/tieu/tam/mui/phoi', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/slug/mã băm/tên thuốc thật', () => {
    expect(
      violationsIn('da chan hong cac rang tieu tam mui phoi gui/da', NEW_3284),
    ).toEqual([...NEW_3284]);
    expect(
      violationsIn(
        'đã trim, tối đa, chặn o, chac chắn, gach chân, du liệu hỏng, ' +
          'các option, ro ràng, tiêu đề, tạm thời, múi giờ, phơi public, ' +
          'chan-doan, da0194c55, 4f1ae90da, Hong hoa, "Hong"',
        NEW_3284,
      ),
    ).toEqual([]);
    // Gạch chéo không phải slug: vẫn bắt cả hai phía.
    expect(violationsIn('gui/da, mạo/hong, su/chan', NEW_3284)).toEqual([
      'da',
      'hong',
      'chan',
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
    // Hiển thị thật của các trích trong comment đã có dấu.
    expect(r.corpus).toContain('Quyền đã gán');
    expect(r.corpus).toContain("'Đã tải lên'");
    expect(r.corpus).toContain('Ví dụ: Hong hoa');
  }, 60000);

  it('203 lượt sửa comment còn nguyên, ngữ cảnh đồng âm đúng nghĩa', () => {
    const { commentCorpus, corpus } = scanSrc();
    // da là đã/đa/Đã.
    expect(commentCorpus).toContain('mã đã trim');
    expect(commentCorpus).toContain('nhóm đã xóa mem');
    expect(commentCorpus).toContain('đã gửi/đã doc');
    expect(commentCorpus).toContain('nút "Quyền đã gán"');
    expect(commentCorpus).toContain('Spec tối đa hợp lệ');
    expect(commentCorpus).toContain('offset múi giờ hợp lệ (tối đa');
    expect(commentCorpus).toContain('formatter 1 Đã tải len/Đã thu hoi');
    expect(commentCorpus).not.toContain('tối đã');
    // chan là chặn/chắn/chân, slug chan-doan giữ nguyên.
    expect(commentCorpus).toContain('không ai chặn');
    expect(commentCorpus).toContain('Chặn trước');
    expect(commentCorpus).toContain('chac chắn 400');
    expect(commentCorpus).toContain('gach chân');
    expect(commentCorpus).not.toContain('gach chặn');
    expect(commentCorpus).not.toContain('chac chặn');
    expect(corpus).toContain('chan-doan');
    expect(corpus).not.toContain('chặn-doan');
    // hong là hỏng, tên thuốc thật giữ nguyên.
    expect(commentCorpus).toContain('du liệu hỏng');
    expect(commentCorpus).toContain('identity hỏng');
    expect(commentCorpus).toContain('"Hong hoa"');
    expect(commentCorpus).not.toContain('Hỏng hoa');
    // cac/rang/tieu/tam/mui/phoi.
    expect(commentCorpus).toContain('như các action');
    expect(commentCorpus).toContain('Các target con');
    expect(commentCorpus).toContain('ro ràng');
    expect(commentCorpus).toContain('ticket ràng identity');
    expect(commentCorpus).toContain('tên/tiêu đề 2000');
    expect(commentCorpus).toContain('tạm thời (van retry');
    expect(commentCorpus).toContain('offset phải là múi giờ');
    expect(commentCorpus).toContain('nếu phơi public');
    // Mã băm chứa da giữ nguyên, không sửa giả.
    expect(commentCorpus).toContain('base da0194c55');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3284), name).toEqual([]);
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
  chunks: [string, number][];
  filters: Record<number, number>;
  sums: [number, number, number, number];
  opaque: number;
  theme: number;
  white: number;
}

// Giải mã PNG RGBA 8-bit: kiểm CRC từng chunk, inflate
// IDAT, unfilter từng dòng (filter 0-4), rồi đo bố cục
// chunk, phân bố filter, tổng kênh màu và đếm pixel
// đục/theme/trắng.
function decodePng(buf: Buffer, label: string): PngImage {
  expect([...buf.subarray(0, 8)], label).toEqual([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  const side = buf.readUInt32BE(16);
  expect(buf.readUInt32BE(20), label).toBe(side);
  const idat: Buffer[] = [];
  const chunks: [string, number][] = [];
  let off = 8;
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.subarray(off + 4, off + 8).toString('ascii');
    const stored = buf.readUInt32BE(off + 8 + len);
    expect(crc32(buf.subarray(off + 4, off + 8 + len)), `${label} CRC ${type}`).toBe(stored);
    chunks.push([type, len]);
    if (type === 'IDAT') idat.push(buf.subarray(off + 8, off + 8 + len));
    off += 12 + len;
  }
  expect(off, label).toBe(buf.length);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = side * 4;
  expect(raw.length, label).toBe(side * (1 + stride));
  const rows: Buffer[] = [];
  const filters: Record<number, number> = {};
  let prev = Buffer.alloc(stride);
  let pos = 0;
  for (let y = 0; y < side; y += 1) {
    const filter = raw[pos];
    pos += 1;
    filters[filter] = (filters[filter] ?? 0) + 1;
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
  const sums: [number, number, number, number] = [0, 0, 0, 0];
  let opaque = 0;
  let theme = 0;
  let white = 0;
  for (let y = 0; y < side; y += 1) {
    for (let x = 0; x < side; x += 1) {
      const px = pixel(x, y);
      for (let k = 0; k < 4; k += 1) sums[k] += px[k];
      if (px[3] === 255) opaque += 1;
      if (px[0] === 15 && px[1] === 118 && px[2] === 110 && px[3] === 255) theme += 1;
      if (px[0] === 255 && px[1] === 255 && px[2] === 255 && px[3] === 255) white += 1;
    }
  }
  return { side, pixel, chunks, filters, sums, opaque, theme, white };
}

describe('dot3284 assets tổng kênh/filter/chunk/maskable/đóng tham chiếu/SVG', () => {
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

  it('PNG: bố cục chunk, phân bố filter, tổng kênh và đếm pixel khóa cứng từng tệp', () => {
    const expected: Record<
      string,
      {
        side: number;
        idat: number;
        filters: Record<number, number>;
        sums: [number, number, number, number];
        opaque: number;
        theme: number;
        white: number;
      }
    > = {
      'apple-touch-icon.png': {
        side: 180,
        idat: 984,
        filters: { 1: 4, 2: 153, 4: 23 },
        sums: [1434594, 4364807, 4137138, 8262000],
        opaque: 32400,
        theme: 27482,
        white: 3441,
      },
      'icon-192.png': {
        side: 192,
        idat: 3617,
        filters: { 1: 30, 2: 129, 3: 6, 4: 27 },
        sums: [1616472, 4862932, 4609112, 9113760],
        opaque: 35400,
        theme: 29688,
        white: 3816,
      },
      'icon-512.png': {
        side: 512,
        idat: 10275,
        filters: { 1: 81, 2: 397, 3: 7, 4: 27 },
        sums: [11494556, 34478532, 32686064, 64822152],
        opaque: 253300,
        theme: 218004,
        white: 30116,
      },
      'icon-maskable-512.png': {
        side: 512,
        idat: 2428,
        filters: { 1: 4, 2: 483, 4: 25 },
        sums: [11608360, 35315096, 33473940, 66846720],
        opaque: 262144,
        theme: 227292,
        white: 30116,
      },
    };
    for (const [name, want] of Object.entries(expected)) {
      const img = decodePng(readFileSync(join(appRoot, 'public', name)), name);
      expect(img.side, name).toBe(want.side);
      // Đúng ba chunk IHDR/IDAT/IEND, một IDAT duy nhất.
      expect(img.chunks, `${name} chunk`).toEqual([
        ['IHDR', 13],
        ['IDAT', want.idat],
        ['IEND', 0],
      ]);
      expect(img.filters, `${name} filter`).toEqual(want.filters);
      // Tổng filter bằng số dòng, filter Up chiếm đa số.
      const total = Object.values(img.filters).reduce((a, b) => a + b, 0);
      expect(total, `${name} tổng dòng filter`).toBe(want.side);
      expect(img.sums, `${name} tổng kênh`).toEqual(want.sums);
      expect(img.opaque, `${name} pixel đục`).toBe(want.opaque);
      expect(img.theme, `${name} pixel theme`).toBe(want.theme);
      expect(img.white, `${name} pixel trắng`).toBe(want.white);
      // Tổng alpha không vượt trần đục toàn ảnh.
      expect(img.sums[3], `${name} tổng alpha`).toBeLessThanOrEqual(
        want.side * want.side * 255,
      );
    }
  }, 60000);

  it('maskable 512 chỉ khác bản any ngoài bo góc, thập trắng trùng tuyệt đối', () => {
    const any = decodePng(readFileSync(join(appRoot, 'public/icon-512.png')), 'any');
    const mask = decodePng(
      readFileSync(join(appRoot, 'public/icon-maskable-512.png')),
      'maskable',
    );
    let diff = 0;
    let diffInside = 0;
    for (let y = 0; y < 512; y += 1) {
      for (let x = 0; x < 512; x += 1) {
        if (any.pixel(x, y).join(',') !== mask.pixel(x, y).join(',')) {
          diff += 1;
          // Vùng trong bo góc rx=96 không được khác.
          if (x >= 96 && x < 416 && y >= 96 && y < 416) diffInside += 1;
        }
      }
    }
    expect(diff).toBe(9288);
    expect(diffInside).toBe(0);
    // Góc bản any trong suốt, góc maskable là theme đục.
    expect(any.pixel(0, 0)).toEqual([0, 0, 0, 0]);
    expect(mask.pixel(0, 0)).toEqual([15, 118, 110, 255]);
    expect(mask.pixel(511, 511)).toEqual([15, 118, 110, 255]);
    // Thập trắng và tâm thập trùng nhau giữa hai bản.
    expect(mask.white).toBe(any.white);
    expect(any.pixel(256, 256)).toEqual([255, 255, 255, 255]);
    expect(mask.pixel(256, 256)).toEqual([255, 255, 255, 255]);
    expect(mask.opaque).toBe(512 * 512);
  }, 60000);

  it('favicon.ico: từng entry tổng kênh/filter/đục khóa cứng', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    const count = ico.readUInt16LE(4);
    expect(count).toBe(4);
    const wantIco: Record<
      number,
      {
        size: number;
        idat: number;
        filters: Record<number, number>;
        sums: [number, number, number, number];
        opaque: number;
      }
    > = {
      16: {
        size: 520,
        idat: 463,
        filters: { 1: 3, 2: 3, 4: 10 },
        sums: [11312, 34483, 32711, 63348],
        opaque: 224,
      },
      32: {
        size: 933,
        idat: 876,
        filters: { 1: 4, 2: 8, 4: 20 },
        sums: [45198, 137208, 129792, 253084],
        opaque: 944,
      },
      48: {
        size: 1190,
        idat: 1133,
        filters: { 1: 8, 2: 16, 4: 24 },
        sums: [102477, 306699, 290906, 569452],
        opaque: 2164,
      },
      64: {
        size: 1352,
        idat: 1295,
        filters: { 1: 11, 2: 28, 4: 25 },
        sums: [182882, 546967, 517586, 1012256],
        opaque: 3856,
      },
    };
    for (let i = 0; i < count; i += 1) {
      const entry = 6 + i * 16;
      const side = ico[entry];
      const size = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      const img = decodePng(ico.subarray(offset, offset + size), `ico ${side}`);
      expect(img.side).toBe(side);
      expect(size, `ico ${side} kích thước`).toBe(wantIco[side].size);
      expect(img.chunks, `ico ${side} chunk`).toEqual([
        ['IHDR', 13],
        ['IDAT', wantIco[side].idat],
        ['IEND', 0],
      ]);
      expect(img.filters, `ico ${side} filter`).toEqual(wantIco[side].filters);
      expect(img.sums, `ico ${side} tổng kênh`).toEqual(wantIco[side].sums);
      expect(img.opaque, `ico ${side} pixel đục`).toBe(wantIco[side].opaque);
    }
  }, 60000);

  it('đóng tham chiếu hai chiều layout/manifest và public, khóa manifest sắp xếp', () => {
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    const manifestRaw = readFileSync(
      join(appRoot, 'public/manifest.webmanifest'),
      'utf8',
    );
    const manifest = JSON.parse(manifestRaw) as {
      icons: { src: string; sizes: string; type: string; purpose: string }[];
      [k: string]: unknown;
    };
    const publicFiles = readdirSync(join(appRoot, 'public')).sort();
    // Mọi đường dẫn asset layout/manifest trỏ tới đều có
    // tệp thật trong public.
    const referenced = new Set<string>();
    for (const m of layout.matchAll(
      /'\/([a-z0-9.-]+\.(?:png|ico|svg|webmanifest))'/g,
    )) {
      referenced.add(m[1]);
    }
    for (const icon of manifest.icons) referenced.add(icon.src.slice(1));
    for (const name of referenced) {
      expect(existsSync(join(appRoot, 'public', name)), name).toBe(true);
    }
    // Ngược lại mọi tệp public đều được tham chiếu, trừ
    // chính manifest được layout trỏ tới.
    expect([...referenced].sort()).toEqual(publicFiles);
    // Khóa manifest và khóa từng icon xếp thứ tự chữ cái.
    const keys = Object.keys(manifest);
    expect(keys).toEqual([...keys].sort());
    for (const icon of manifest.icons) {
      const iconKeys = Object.keys(icon);
      expect(iconKeys).toEqual([...iconKeys].sort());
    }
    // Ma trận icon manifest khóa cứng theo thứ tự khai.
    expect(
      manifest.icons.map((i) => `${i.src} ${i.sizes} ${i.type} ${i.purpose}`),
    ).toEqual([
      '/icon.svg any image/svg+xml any',
      '/icon-192.png 192x192 image/png any',
      '/icon-512.png 512x512 image/png any',
      '/icon-maskable-512.png 512x512 image/png maskable',
    ]);
  });

  it('SVG: diện tích thập, tỉ lệ bo góc và aria khóa cứng', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    // Thập = thanh dọc 80x240 + thanh ngang 240x80 trừ
    // giao 80x80 = 32000, chiếm 12,21% diện tích khung.
    const crossArea = 80 * 240 + 240 * 80 - 80 * 80;
    expect(crossArea).toBe(32000);
    expect(crossArea / (512 * 512)).toBeCloseTo(0.12207, 5);
    // Pixel trắng thuần PNG 512 ít hơn diện tích hình học
    // do khử răng cưa ở biên thập.
    const png = decodePng(readFileSync(join(appRoot, 'public/icon-512.png')), 'icon-512');
    expect(png.white).toBeLessThan(crossArea);
    expect(crossArea - png.white).toBe(1884);
    // Bo góc rx=96 chiếm 18,75% cạnh, diện tích nền bo
    // góc xấp xỉ pixel đục bản any trong 0,4%.
    const rectArea = 512 * 512 - (4 - Math.PI) * 96 * 96;
    expect(96 / 512).toBe(0.1875);
    expect(Math.abs(rectArea - png.opaque) / rectArea).toBeLessThan(0.004);
    // aria-labelledby trỏ đúng id title/desc thật, không
    // tham chiếu ngoài, tệp kết thúc xuống dòng, không BOM.
    expect(svg).toContain('aria-labelledby="title desc"');
    expect(svg).toContain('<title id="title">');
    expect(svg).toContain('<desc id="desc">');
    expect(svg).not.toMatch(/href=|url\(|@import/);
    expect(svg.endsWith('\n')).toBe(true);
    expect(svg.charCodeAt(0)).not.toBe(0xfeff);
    expect(Buffer.byteLength(svg, 'utf8')).toBe(654);
  }, 60000);
});
