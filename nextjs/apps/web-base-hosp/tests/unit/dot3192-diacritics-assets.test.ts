import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3192 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 2dddfa644, tiếp dot-3185 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3185 quét lớp
 * ten/nut/xoa/kiem/vao/ket/loai/deu/goi/cot/nao/rac/them/tiet/
 * tach/voi; residual ghi rõ comment còn âm tiết thiếu dấu dạng
 * trần hợp lệ một phần — quét lại tại base này: lớp sua/phan/
 * han/bang/mot/cau/tim/nap/khoi/gop/kem/vang/dai/nhat/ve/ngoai
 * còn 263 lượt trong comment src ở 41 tệp, chuỗi hiển thị 0,
 * docs 0; CJK src+public 0, docs chỉ còn từ khóa dữ liệu gốc ở
 * ROUTE-INVENTORY; assets chưa khóa pixel 4 PNG nhúng trong
 * favicon.ico, hình học/chữ icon.svg, và nhất quán chéo
 * public = exempt middleware = hợp icon layout+manifest)
 * -> Review (senior tự approve lớp mới dot-3192: đối chiếu tay
 * từng ngữ cảnh vì phan/han/bang/cau/khoi/dai/nhat/ve đồng âm
 * — phan là phần/phân trang/phân cách/phân-quyền/phản hồi,
 * han là hạn riêng thiếu/bỏ/vắng mặt hẳn, bang là bằng riêng
 * bảng quan hệ/bảng giá/vào bảng, cau là câu/yêu cầu/cấu
 * hình/cấu trúc, khoi là khỏi riêng khôi phục, dai là dài
 * riêng đại diện, nhat là nhất riêng cập nhật, ve là về riêng
 * vẽ đường; ba trích nguyên văn dữ liệu gốc legacy giữ qua
 * ngoại lệ cụm hẹp, không sửa giả làm mất bằng chứng:
 * "Thuoc su dung khong han che" (qxjbmc demo), "Chua co so
 * liệu luot kham de ve bieu do." (empty text gốc), "duy nhat
 * trong lan nay, de gui nhiều lan" (entity ghi); slug gạch
 * nối bang-ke/cau-hinh/phan-loai/phan-quyen là identifier
 * route giữ nguyên; không chạm identifier/key/route/logic,
 * không chạm Shell.tsx)
 * -> Development (sửa 263 lượt trong comment ở 41 tệp src —
 * phan 27, sua 24, han 21, bang 17, mot 16, cau 16, tim 16,
 * ngoai 16, ve 15, nap 15, khoi 15, gop 15, vang 14, kem 13,
 * dai 12, nhat 11; diff 233 dòng chỉ comment; cập nhật 6 mẫu
 * cũ dot1950/dot3171/dot3179/dot3185 chứa sua/cau/vang/khoi
 * trần nay đã có dấu; thêm khóa này)
 * -> Testing (targeted dot3192 + dot3185 + dot3179 + dot3171
 * + dot1950)
 * -> Review (docs/chuỗi/comment 0 hit lớp mới ngoài ba trích
 * nguyên văn legacy và route identifier; CJK src+public 0,
 * docs chỉ còn từ khóa dữ liệu gốc ở ROUTE-INVENTORY; ICO 4
 * PNG nhúng 16/32/48/64 gỡ lọc đủ pixel, số màu/trắng/xanh
 * ngọc/trong suốt/khác, hộp bao thập, lệch đối xứng thật
 * khớp từng cỡ; icon.svg hình học thập tâm 256, title/desc
 * có dấu khóa cứng; public 7 tệp = exempt exact-match
 * middleware = hợp icon layout+manifest, tên/màu/mô tả
 * layout khớp manifest)
 * -> Publishing (commit cục bộ cho parent; không merge/push/
 * login/POST/build, HO71 không đụng).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu dạng
 * trần hợp lệ một phần (qua/thay/dung/ngay/cung/moi/chua/
 * dang/cua/noi/dau/thi/tai/loi/doi...) cần đối chiếu cụm
 * riêng từng lớp; thương hiệu "Viet HIS" và tên tổ chức CJK
 * ở dữ liệu DB chờ bệnh viện thật/parent quyết, không sửa
 * giả.
 */

// Lớp mới dot-3192: dạng trần trong corpus luôn thiếu dấu;
// viết đúng là sửa, phần/phân/phản, hạn/hẳn, bằng/bảng, một,
// câu/cầu/cấu, tìm, nạp, khỏi/khôi, gộp, kèm, vắng, dài/đại,
// nhất/nhật, về/vẽ, ngoài. Ba trích legacy là ngoại lệ hẹp.
const NEW_3192 = new Set(
  'sua phan han bang mot cau tim nap khoi gop kem vang dai nhat ve ngoai'.split(' '),
);

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  return s
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    // Trích nguyên văn dữ liệu gốc legacy, giữ không sửa giả.
    .replace(/"Thuoc su dung khong han che"/g, ' ')
    .replace(/"Chua co so liệu\s*\*?\s*luot kham de ve bieu do\."/g, ' ')
    .replace(/"duy nhat trong lan nay, de gui/g, ' ')
    // Chỉ slug gạch nối là identifier (bang-ke, cau-hinh,
    // phan-loai, phan-quyen); ghép gạch chéo (bang/Form) bắt.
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
      const v = violationsIn(line, NEW_3192);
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
      const v = violationsIn(m[0], NEW_3192);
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
      const v = violationsIn(s, NEW_3192);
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

describe('dot3192 diacritics lớp mới sua/phan/han/bang/mot/cau/tim/nap/khoi/gop/kem/vang/dai/nhat/ve/ngoai', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/trích legacy/route slug', () => {
    expect(
      violationsIn(
        'sua phan han bang mot cau tim nap khoi gop kem vang dai nhat ve ngoai bang/Form',
        NEW_3192,
      ),
    ).toEqual([...NEW_3192]);
    expect(
      violationsIn(
        'sửa, phần, phân, phản, hạn, hẳn, bằng, bảng, một, câu, cầu, cấu, ' +
          'tìm, nạp, khỏi, khôi, gộp, kèm, vắng, dài, đại, nhất, nhật, về, ' +
          'vẽ, ngoài, "Thuoc su dung khong han che", ' +
          '"Chua co so liệu luot kham de ve bieu do.", ' +
          '"duy nhat trong lan nay, de gui nhiều lan", ' +
          '/bang-ke, /cau-hinh, /phan-loai, /phan-quyen',
        NEW_3192,
      ),
    ).toEqual([]);
    // Ngoại lệ hẹp: bỏ dấu ngoặc trích thì vẫn bắt han/ve/nhat.
    expect(
      violationsIn('khong han che, de ve bieu do, duy nhat trong lan', NEW_3192),
    ).toEqual(['han', 've', 'nhat']);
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

  it('263 lượt sửa comment còn nguyên, ngữ cảnh đồng âm đúng nghĩa, trích legacy giữ nguyên', () => {
    const { corpus, commentCorpus } = scanSrc();
    // Ngữ cảnh đồng âm đối chiếu tay từng cụm.
    expect(commentCorpus).toContain('phân trang');
    expect(commentCorpus).toContain('phản hồi');
    expect(commentCorpus).toContain('phần tử');
    expect(commentCorpus).toContain('thanh phần');
    expect(commentCorpus).toContain('phân-quyền');
    expect(commentCorpus).toContain('phân cach khoa');
    expect(commentCorpus).not.toContain('phần trang');
    expect(commentCorpus).not.toContain('phần hồi');
    expect(commentCorpus).toContain('bo hẳn thay');
    expect(commentCorpus).toContain('vắng mặt hẳn');
    expect(commentCorpus).toContain('vo hạn');
    expect(commentCorpus).toContain('gioi hạn');
    expect(commentCorpus).not.toContain('vắng mặt hạn');
    expect(commentCorpus).toContain('bảng quan hệ');
    expect(commentCorpus).toContain('đường/bảng gia');
    expect(commentCorpus).toContain('gửi bằng token');
    expect(commentCorpus).not.toContain('bằng quan hệ');
    expect(commentCorpus).toContain('câu ghi cung');
    expect(commentCorpus).toContain('yeu cầu moi nhất');
    expect(commentCorpus).toContain('cấu hình');
    expect(commentCorpus).toContain('cấu truc');
    expect(commentCorpus).not.toContain('câu hình');
    expect(commentCorpus).toContain('khôi phuc');
    expect(commentCorpus).toContain('tách khỏi draft');
    expect(commentCorpus).not.toContain('khỏi phuc');
    expect(commentCorpus).toContain('đại dien');
    expect(commentCorpus).toContain('dài hon');
    expect(commentCorpus).not.toContain('đại hon');
    expect(commentCorpus).toContain('cap nhật khoa');
    expect(commentCorpus).not.toContain('cap nhất');
    expect(commentCorpus).toContain('vẽ đường');
    expect(commentCorpus).toContain('tra về');
    expect(commentCorpus).not.toContain('về đường/bảng');
    // Mẫu từng dạng có dấu từ lượt sửa dot-3192.
    expect(commentCorpus).toContain('Sửa/Xóa/uy');
    expect(commentCorpus).toContain('một đích');
    expect(commentCorpus).toContain('nút Tìm');
    expect(commentCorpus).toContain('nạp lai GetFormJson');
    expect(commentCorpus).toContain('không gộp hoa/thường');
    expect(commentCorpus).toContain('loi kèm token');
    expect(commentCorpus).toContain('VẮNG mặt');
    expect(commentCorpus).toContain('vắng/null');
    expect(commentCorpus).not.toContain('Vang mặt');
    expect(commentCorpus).toContain('ngoài production');
    // Ba trích legacy nguyên văn còn nguyên, không sửa giả.
    expect(commentCorpus).toContain('"Thuoc su dung khong han che"');
    expect(commentCorpus).toContain('luot kham de ve bieu do."');
    expect(commentCorpus).toContain('"duy nhat trong lan nay, de gui');
    expect(commentCorpus).not.toContain('duy nhất trong lan');
    // Route/identifier không bị thêm dấu.
    expect(corpus).toContain('cau-hinh');
    expect(corpus).not.toContain('cấu-hinh');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3192), name).toEqual([]);
    }
  });
});

interface PngPixels {
  width: number;
  height: number;
  px: Buffer;
}

function decodePng(buf: Buffer, name: string): PngPixels {
  expect([...buf.subarray(0, 8)], name).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat: Buffer[] = [];
  let width = 0;
  let height = 0;
  let off = 8;
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      expect([...data.subarray(8, 13)], name).toEqual([8, 6, 0, 0, 0]);
    }
    if (type === 'IDAT') idat.push(Buffer.from(data));
    off += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  expect(raw.length, name).toBe(height * (stride + 1));
  const px = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const out = px.subarray(y * stride, (y + 1) * stride);
    const prev = y === 0 ? null : px.subarray((y - 1) * stride, y * stride);
    for (let i = 0; i < stride; i += 1) {
      const a = i >= 4 ? out[i - 4] : 0;
      const b = prev ? prev[i] : 0;
      const c = prev && i >= 4 ? prev[i - 4] : 0;
      let predictor = 0;
      if (filter === 1) predictor = a;
      else if (filter === 2) predictor = b;
      else if (filter === 3) predictor = Math.floor((a + b) / 2);
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        predictor = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else {
        expect(filter, `${name} filter row ${y}`).toBe(0);
      }
      out[i] = (line[i] + predictor) & 0xff;
    }
  }
  return { width, height, px };
}

function pixel(img: PngPixels, x: number, y: number): number[] {
  const i = (y * img.width + x) * 4;
  return [img.px[i], img.px[i + 1], img.px[i + 2], img.px[i + 3]];
}

const TEAL = [15, 118, 110, 255];
const WHITE = [255, 255, 255, 255];
const CLEAR = [0, 0, 0, 0];

function samePixel(a: number[], b: number[]): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
}

interface IcoStats {
  size: number;
  colors: number;
  white: number;
  teal: number;
  clear: number;
  other: number;
  bbox: [number, number, number, number];
  hSymDiff: number;
  vSymDiff: number;
}

// Số thật đo từ favicon.ico hiện tại: PNG nhúng có khử răng
// cưa (other > 0) và lệch đối xứng nhỏ do co giãn, khóa đúng
// số thật thay vì bịa phẳng/đối xứng như PNG 192/512.
const ICO_STATS: IcoStats[] = [
  { size: 16, colors: 57, white: 16, teal: 124, clear: 0, other: 116, bbox: [5, 10, 5, 10], hSymDiff: 30, vSymDiff: 34 },
  { size: 32, colors: 81, white: 56, teal: 652, clear: 8, other: 308, bbox: [9, 22, 9, 22], hSymDiff: 43, vSymDiff: 54 },
  { size: 48, colors: 118, white: 162, teal: 1614, clear: 28, other: 500, bbox: [13, 34, 13, 34], hSymDiff: 124, vSymDiff: 134 },
  { size: 64, colors: 110, white: 345, teal: 2954, clear: 68, other: 729, bbox: [18, 46, 18, 46], hSymDiff: 207, vSymDiff: 210 },
];

describe('dot3192 assets ICO pixel, icon.svg hình học, nhất quán chéo public/middleware/layout/manifest', () => {
  it('favicon.ico: header 4 mục 16/32/48/64, PNG nhúng pixel khớp từng cỡ', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.length).toBe(4065);
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    expect(ico.readUInt16LE(4)).toBe(4);
    ICO_STATS.forEach((expected, i) => {
      const entry = 6 + i * 16;
      expect(ico[entry], `entry ${i} width`).toBe(expected.size);
      expect(ico[entry + 1], `entry ${i} height`).toBe(expected.size);
      expect(ico.readUInt16LE(entry + 6), `entry ${i} bpp`).toBe(32);
      const bytes = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      expect(offset + bytes).toBeLessThanOrEqual(ico.length);
      const img = decodePng(ico.subarray(offset, offset + bytes), `ico-${expected.size}`);
      expect(img.width).toBe(expected.size);
      expect(img.height).toBe(expected.size);
      const seen = new Set<string>();
      let white = 0;
      let teal = 0;
      let clear = 0;
      let other = 0;
      let minX = img.width;
      let maxX = -1;
      let minY = img.height;
      let maxY = -1;
      let hSymDiff = 0;
      let vSymDiff = 0;
      for (let y = 0; y < img.height; y += 1) {
        for (let x = 0; x < img.width; x += 1) {
          const p = pixel(img, x, y);
          seen.add(p.join(','));
          if (samePixel(p, WHITE)) {
            white += 1;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          } else if (samePixel(p, TEAL)) teal += 1;
          else if (samePixel(p, CLEAR)) clear += 1;
          else other += 1;
          if (x < img.width / 2 && !samePixel(p, pixel(img, img.width - 1 - x, y))) hSymDiff += 1;
          if (y < img.height / 2 && !samePixel(p, pixel(img, x, img.height - 1 - y))) vSymDiff += 1;
        }
      }
      expect(
        { size: expected.size, colors: seen.size, white, teal, clear, other, bbox: [minX, maxX, minY, maxY], hSymDiff, vSymDiff },
        `ico-${expected.size}`,
      ).toEqual(expected);
      // Tâm thập trắng ở mọi cỡ favicon.
      expect(pixel(img, img.width >> 1, img.height >> 1)).toEqual(WHITE);
    });
  });

  it('icon.svg: thập tâm 256, bo góc 96, title/desc tiếng Việt có dấu khóa cứng', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    expect(svg).toContain('viewBox="0 0 512 512"');
    expect(svg).toContain('<rect width="512" height="512" rx="96" fill="#0f766e"/>');
    const d = svg.match(/<path fill="#ffffff" d="([^"]+)"/)?.[1];
    expect(d).toBe('M216 136h80v80h80v80h-80v80h-80v-80h-80v-80h80z');
    // Hình học thập suy từ path: tay ngang/dọc 136..376, dày
    // 80, tâm 256 — nằm trong vùng an toàn maskable.
    expect(216 + 80 / 2).toBe(256);
    expect(136 + 240).toBe(376);
    expect(376 - 136).toBe(240);
    expect(svg).toContain('<title id="title">Biểu tượng Viet HIS — Base HOSP</title>');
    expect(svg).toContain(
      '<desc id="desc">Dấu thập y tế màu trắng trên nền xanh ngọc, biểu tượng chung của hệ thống quản trị bệnh viện Viet HIS.</desc>',
    );
    expect(svg).toContain('aria-labelledby="title desc"');
  });

  it('public 7 tệp = exempt middleware = hợp icon layout+manifest, tên/màu/mô tả khớp', () => {
    const publicFiles = readdirSync(join(appRoot, 'public')).sort();
    expect(publicFiles).toEqual([
      'apple-touch-icon.png',
      'favicon.ico',
      'icon-192.png',
      'icon-512.png',
      'icon-maskable-512.png',
      'icon.svg',
      'manifest.webmanifest',
    ]);
    const middleware = readFileSync(join(appRoot, 'src/middleware.ts'), 'utf8');
    const exempt = [...middleware.matchAll(/canonicalPath === '\/([^']+\.(?:ico|svg|png|webmanifest))'/g)]
      .map((m) => m[1])
      .sort();
    expect(exempt).toEqual(publicFiles);
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    const layoutIcons = [...layout.matchAll(/url: '\/([^']+\.(?:ico|svg|png))'/g)].map((m) => m[1]);
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as {
      description: string;
      icons: { src: string }[];
      name: string;
      theme_color: string;
    };
    const manifestIcons = manifest.icons.map((icon) => icon.src.slice(1));
    const union = [...new Set([...layoutIcons, ...manifestIcons, 'manifest.webmanifest'])].sort();
    expect(union).toEqual(publicFiles);
    for (const name of union) {
      expect(existsSync(join(appRoot, 'public', name)), name).toBe(true);
    }
    expect(layout).toContain(`title: '${manifest.name}'`);
    expect(layout).toContain(`themeColor: '${manifest.theme_color}'`);
    expect(layout).toContain(manifest.description);
    expect(layout).toContain("manifest: '/manifest.webmanifest'");
  });
});
