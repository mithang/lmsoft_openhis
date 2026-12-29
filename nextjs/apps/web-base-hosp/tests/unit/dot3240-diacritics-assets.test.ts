import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3240 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 9b8077b78, tiếp dot-3233 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3233 quét lớp
 * nhom/nen/loi/ky; residual ghi rõ comment còn âm tiết thiếu
 * dấu dạng trần hợp lệ một phần — quét lại tại base này:
 * lớp dang/noi/doi/cua/chua còn 274 lượt trần trong comment
 * src (dang 53, noi 53, doi 46, cua 61, chua 61), chuỗi
 * hiển thị 0, docs 0 ngoài cụm đúng chính tả dở dang và
 * trích mẫu sai nguyên văn; CJK src+public 0, docs chỉ còn
 * từ khóa dữ liệu gốc ở ROUTE-INVENTORY; assets chưa khóa
 * thống kê pixel từng bản render PNG/ICO, thập trắng
 * maskable trùng icon-512, chuỗi coherence tên/mô tả/ngôn
 * ngữ manifest-layout-SVG, kích thước tệp public)
 * -> Review (senior tự approve lớp mới dot-3240: đối chiếu
 * tay từng ngữ cảnh vì cả năm đồng âm — dang là đang 33,
 * dạng 12, đăng 5, đáng 1 (không đáng đổi lấy), riêng dở
 * dang 2 đúng chính tả giữ nguyên; noi là nối 30, nội 15,
 * nói 4, nơi 2, nổi 1 (tra cứu nổi), trích dữ liệu DB
 * "Khu 1 Khoa Noi" giữ nguyên văn; doi là đổi 28, đối 12,
 * đôi 5, dõi 1 (theo dõi); cua là của 51, cửa 10 (cửa sổ);
 * chua là chưa 38, chứa 22, trích legacy "Chua co so liệu"
 * giữ nguyên văn theo dot-3192; đối tác cụm cố định hiển
 * thị 37, tài khoản 18, nối lại 12, cửa sổ 10, chưa có 5,
 * nội bộ 4 và các cụm lẻ; không chạm identifier/key/route/
 * logic, slug noi-tru/dang-ky giữ nguyên, diff chỉ comment
 * đã chứng minh bằng cách gỡ comment hai phía khớp HEAD)
 * -> Development (sửa 270 lượt lớp mới + 99 lượt đối tác
 * cụm trong comment ở 32 tệp src; cập nhật 11 mẫu cũ
 * dot3137/dot3163/dot3171/dot3185/dot3199/dot3205/dot3212
 * chứa dang/noi/doi/cua/chua trần nay đã có dấu; thêm khóa
 * này)
 * -> Testing (targeted dot3240 + dot3233 + dot3220 +
 * dot3212 + dot3205 + dot3199 + dot3192 + dot3185 +
 * dot3179 + dot3171 + dot3163 + dot3137)
 * -> Review (docs/chuỗi/comment 0 hit lớp mới ngoài dở
 * dang đúng chính tả và trích nguyên văn; CJK src+public
 * 0, docs chỉ còn từ khóa dữ liệu gốc ở ROUTE-INVENTORY;
 * pixel 8 bản render khóa cứng số màu/xanh ngọc/trắng/
 * hộp bao thập/alpha, maskable và icon-512 trùng tập pixel
 * trắng, apple/maskable đục hoàn toàn; tên/mô tả/ngôn ngữ
 * manifest-layout-SVG khớp chuỗi; 7 tệp public đúng kích
 * thước, tổng 23396 byte)
 * -> Publishing (commit cục bộ cho parent; không merge/
 * push/login/POST/build, HO71 không đụng).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu
 * dạng trần hợp lệ một phần (qua/thay/dung/ngay/cung/moi/
 * tai/thi/hop/nhan/chu/quan/ban/lan/nam/gom/thang/doc/
 * che/giai...) và thuoc lẫn route /api/danh-muc/thuoc cần
 * đối chiếu cụm riêng từng lớp; thương hiệu "Viet HIS" và
 * tên tổ chức CJK ở dữ liệu DB chờ bệnh viện thật/parent
 * quyết, không sửa giả.
 */

// Lớp mới dot-3240: dạng trần trong comment corpus luôn
// thiếu dấu ngoài cụm dở dang đúng chính tả; viết đúng là
// đang/dạng/đăng/đáng, nối/nội/nói/nơi/nổi, đổi/đối/đôi/
// dõi, của/cửa, chưa/chứa.
const NEW_3240 = new Set('dang noi doi cua chua'.split(' '));

// Trích nguyên văn giữ đúng gốc: tên dữ liệu DB, empty text
// legacy và mẫu sai cố ý trong báo cáo verify, không phải
// nội dung hiển thị của portal.
const QUOTED_3240 = [
  '"Khu 1 Khoa Noi"',
  '"benh nhan chua duoc kham"',
  '"loi ket noi mang"',
];

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  for (const q of QUOTED_3240) s = s.split(q).join(' ');
  return s
    // Cụm đúng chính tả: dở dang không thiếu dấu, kể cả
    // khi tách dòng trong docs/comment.
    .replace(/dở(\s+)dang/g, 'dở$1xong')
    .replace(/"Chua co so liệu\s*\*?\s*luot kham de ve bieu do\."/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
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
    const prose = raw
      .replace(/```[\s\S]*?```/g, (m) =>
        '\n'.repeat(m.split('\n').length - 1),
      )
      // dở dang tách dòng vẫn là cụm đúng chính tả.
      .replace(/dở(\s*\n\s*)dang/g, 'dở$1xong');
    prose.split('\n').forEach((line, i) => {
      lines += 1;
      if (CJK.test(line)) cjkLines.push(`${rel}:${i + 1} ${line.trim()}`);
      CJK.lastIndex = 0;
      const v = violationsIn(line, NEW_3240);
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
      const v = violationsIn(m[0], NEW_3240);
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
      const v = violationsIn(s, NEW_3240);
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

describe('dot3240 diacritics lớp mới dang/noi/doi/cua/chua', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/slug/dở dang/trích nguyên văn', () => {
    expect(violationsIn('dang noi doi cua chua noi/gửi', NEW_3240)).toEqual([
      ...NEW_3240,
    ]);
    expect(
      violationsIn(
        'đang, dạng, đăng, đáng, nối, nội, nói, nơi, nổi, đổi, đối, đôi, ' +
          'dõi, của, cửa, chưa, chứa, dở dang, noi-tru, dang-ky-truy-cap',
        NEW_3240,
      ),
    ).toEqual([]);
    // Gạch chéo không phải slug: vẫn bắt cả hai phía.
    expect(violationsIn('nội dung, noi/hub, cua/form', NEW_3240)).toEqual([
      'noi',
      'cua',
    ]);
    // Trích nguyên văn không tính hit nhưng vẫn còn trong corpus.
    expect(violationsIn('"Khu 1 Khoa Noi"', NEW_3240)).toEqual([]);
    expect(violationsIn('"benh nhan chua duoc kham"', NEW_3240)).toEqual([]);
    expect(violationsIn('"loi ket noi mang"', NEW_3240)).toEqual([]);
  });

  it('quét đủ docs: trên 80 tệp, trên 24000 dòng, 0 hit lớp mới ngoài dở dang/trích nguyên văn', () => {
    const r = scanDocs();
    expect(r.files).toBeGreaterThan(80);
    expect(r.lines).toBeGreaterThan(24000);
    expect(r.hits).toEqual([]);
    for (const q of QUOTED_3240.slice(1)) expect(r.corpus).toContain(q);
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

  it('270 lượt sửa comment còn nguyên, ngữ cảnh đồng âm đúng nghĩa', () => {
    const { commentCorpus } = scanSrc();
    // dang là đang/dạng/đăng/đáng, dở dang giữ nguyên.
    expect(commentCorpus).toContain('tài khoản đang hiển thị');
    expect(commentCorpus).toContain('định dạng ticket');
    expect(commentCorpus).toContain('đăng nhập');
    expect(commentCorpus).toContain('không đáng đổi lấy');
    expect(commentCorpus).toContain('dở dang');
    expect(commentCorpus).not.toContain('định đang');
    expect(commentCorpus).not.toContain('đang nhập');
    // noi là nối/nội/nói/nơi/nổi, trích DB giữ nguyên văn.
    expect(commentCorpus).toContain('nội dung');
    expect(commentCorpus).toContain('nội bộ');
    expect(commentCorpus).toContain('hẹn nối lại');
    expect(commentCorpus).toContain('nói trung thực');
    expect(commentCorpus).toContain('nơi khác');
    expect(commentCorpus).toContain('tra cứu nổi');
    expect(commentCorpus).toContain('"Khu 1 Khoa Noi"');
    expect(commentCorpus).not.toContain('nội lại');
    expect(commentCorpus).not.toContain('nối dung');
    // doi là đổi/đối/đôi/dõi.
    expect(commentCorpus).toContain('đối chiếu');
    expect(commentCorpus).toContain('đổi tài khoản');
    expect(commentCorpus).toContain('gấp đôi');
    expect(commentCorpus).toContain('theo dõi');
    expect(commentCorpus).not.toContain('đổi chiếu');
    expect(commentCorpus).not.toContain('đối tài khoản');
    // cua là của/cửa sổ, chua là chưa/chứa.
    expect(commentCorpus).toContain('cửa sổ tuổi ticket');
    expect(commentCorpus).toContain('của yêu cầu');
    expect(commentCorpus).toContain('chưa đặt');
    expect(commentCorpus).toContain('chứa ký tự');
    expect(commentCorpus).not.toContain('cửa yêu cầu');
    expect(commentCorpus).not.toContain('chưa ký tự ẩn nào');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3240), name).toEqual([]);
    }
  });
});

interface PngPixels {
  width: number;
  height: number;
  colors: number;
  teal: number;
  white: number;
  whiteBbox: [number, number, number, number];
  alpha0: number;
  alphaMid: number;
  whiteSet: Set<number>;
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function pngPixels(buf: Buffer, name: string): PngPixels {
  expect([...buf.subarray(0, 8)], name).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  let width = 0;
  let height = 0;
  const idat: Buffer[] = [];
  let offset = 8;
  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
    } else if (type === 'IDAT') {
      idat.push(Buffer.from(data));
    }
    offset += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const px = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (1 + stride)];
    const row = raw.subarray(y * (1 + stride) + 1, (y + 1) * (1 + stride));
    for (let x = 0; x < stride; x += 1) {
      const left = x >= 4 ? px[y * stride + x - 4] : 0;
      const up = y > 0 ? px[(y - 1) * stride + x] : 0;
      const upLeft = y > 0 && x >= 4 ? px[(y - 1) * stride + x - 4] : 0;
      const add =
        filter === 0 ? 0
        : filter === 1 ? left
        : filter === 2 ? up
        : filter === 3 ? (left + up) >> 1
        : paeth(left, up, upLeft);
      px[y * stride + x] = (row[x] + add) & 0xff;
    }
  }
  const colorSet = new Set<number>();
  const whiteSet = new Set<number>();
  let teal = 0;
  let alpha0 = 0;
  let alphaMid = 0;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const [r, g, b, a] = [px[i], px[i + 1], px[i + 2], px[i + 3]];
      colorSet.add((r << 24) | (g << 16) | (b << 8) | a);
      if (a === 0) alpha0 += 1;
      else if (a !== 255) alphaMid += 1;
      // Xanh ngọc theme #0f766e đục hoàn toàn.
      if (r === 0x0f && g === 0x76 && b === 0x6e && a === 255) teal += 1;
      if (r === 255 && g === 255 && b === 255 && a === 255) {
        whiteSet.add(y * width + x);
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
  }
  return {
    width,
    height,
    colors: colorSet.size,
    teal,
    white: whiteSet.size,
    whiteBbox: [minX, minY, maxX, maxY],
    alpha0,
    alphaMid,
    whiteSet,
  };
}

// [cạnh, số màu, xanh ngọc, trắng, hộp bao trắng, alpha 0,
// alpha giữa] đo từ tệp thật tại base dot-3240.
type PixelExpect = [number, number, number, number, [number, number, number, number], number, number];

function expectPixels(png: PngPixels, want: PixelExpect, name: string): void {
  const [size, colors, teal, white, bbox, alpha0, alphaMid] = want;
  expect([png.width, png.height], name).toEqual([size, size]);
  expect(png.colors, name).toBe(colors);
  expect(png.teal, name).toBe(teal);
  expect(png.white, name).toBe(white);
  expect(png.whiteBbox, name).toEqual(bbox);
  // Hộp bao thập trắng luôn vuông.
  expect(bbox[2] - bbox[0], name).toBe(bbox[3] - bbox[1]);
  expect(png.alpha0, name).toBe(alpha0);
  expect(png.alphaMid, name).toBe(alphaMid);
}

describe('dot3240 assets pixel PNG/ICO, maskable trùng thập, coherence manifest-layout-SVG, kích thước public', () => {
  it('PNG public: thống kê pixel khóa cứng, apple/maskable đục hoàn toàn', () => {
    const expected: Record<string, PixelExpect> = {
      'apple-touch-icon.png': [180, 71, 27482, 3441, [48, 48, 130, 130], 0, 0],
      'icon-192.png': [192, 121, 29688, 3816, [52, 52, 139, 139], 868, 596],
      'icon-512.png': [512, 216, 218004, 30116, [137, 137, 374, 374], 7148, 1696],
      'icon-maskable-512.png': [512, 27, 227292, 30116, [137, 137, 374, 374], 0, 0],
    };
    for (const [name, want] of Object.entries(expected)) {
      expectPixels(pngPixels(readFileSync(join(appRoot, 'public', name)), name), want, name);
    }
  });

  it('maskable và icon-512 trùng tập pixel trắng, chỉ khác nền bo góc/tràn đầy', () => {
    const icon = pngPixels(readFileSync(join(appRoot, 'public/icon-512.png')), 'icon-512');
    const maskable = pngPixels(
      readFileSync(join(appRoot, 'public/icon-maskable-512.png')),
      'maskable',
    );
    expect(maskable.whiteSet).toEqual(icon.whiteSet);
    // Maskable tràn nền nên xanh ngọc nhiều hơn đúng phần
    // góc trong suốt/khử răng cưa của icon thường.
    expect(maskable.teal - icon.teal).toBe(9288);
    expect(icon.alpha0 + icon.alphaMid).toBe(8844);
  });

  it('ICO: 4 entry PNG nhúng thống kê pixel khóa cứng', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.readUInt16LE(4)).toBe(4);
    const expected: Record<number, PixelExpect> = {
      16: [16, 57, 124, 16, [5, 5, 10, 10], 0, 32],
      32: [32, 81, 652, 56, [9, 9, 22, 22], 8, 72],
      48: [48, 118, 1614, 162, [13, 13, 34, 34], 28, 112],
      64: [64, 110, 2954, 345, [18, 18, 46, 46], 68, 172],
    };
    for (let i = 0; i < 4; i += 1) {
      const entry = 6 + i * 16;
      const size = ico[entry];
      const byteSize = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      expectPixels(
        pngPixels(Buffer.from(ico.subarray(offset, offset + byteSize)), `ico-${size}`),
        expected[size],
        `ico-${size}`,
      );
    }
  });

  it('manifest-layout-SVG: tên/mô tả/ngôn ngữ khớp chuỗi, không lệch bản sao', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as {
      name: string;
      short_name: string;
      description: string;
      lang: string;
      dir: string;
    };
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    // Tên đầy đủ: manifest = title = openGraph = twitter.
    expect(manifest.name).toBe('Base HOSP — Quản trị bệnh viện | Viet HIS');
    expect(layout.split(`'${manifest.name}'`)).toHaveLength(4);
    // Mô tả: manifest = openGraph = twitter; description
    // chính dài hơn đúng hậu tố dữ liệu thật.
    expect(layout.split(`'${manifest.description}'`)).toHaveLength(3);
    expect(layout).toContain(
      `'${manifest.description} Dữ liệu thật qua máy chủ — hệ thống gốc.'`,
    );
    // Tên ngắn manifest = appleWebApp title.
    expect(manifest.short_name).toBe('Base HOSP');
    expect(layout).toContain(`title: '${manifest.short_name}'`);
    // applicationName = siteName = phần sau tiền tố title SVG.
    expect(layout.split("'Viet HIS — Base HOSP'")).toHaveLength(3);
    expect(svg).toContain('<title id="title">Biểu tượng Viet HIS — Base HOSP</title>');
    // Ngôn ngữ: manifest vi-VN, html lang vi, OG locale vi_VN.
    expect(manifest.lang).toBe('vi-VN');
    expect(manifest.dir).toBe('ltr');
    expect(layout).toContain('<html lang="vi">');
    expect(layout).toContain("locale: 'vi_VN'");
  });

  it('public đúng 7 tệp, kích thước từng tệp và tổng khóa cứng', () => {
    const expected: Record<string, number> = {
      'apple-touch-icon.png': 1041,
      'favicon.ico': 4065,
      'icon-192.png': 3674,
      'icon-512.png': 10332,
      'icon-maskable-512.png': 2485,
      'icon.svg': 654,
      'manifest.webmanifest': 1145,
    };
    expect(readdirSync(join(appRoot, 'public')).sort()).toEqual(
      Object.keys(expected).sort(),
    );
    let total = 0;
    for (const [name, size] of Object.entries(expected)) {
      expect(statSync(join(appRoot, 'public', name)).size, name).toBe(size);
      total += size;
    }
    expect(total).toBe(23396);
  });
});
