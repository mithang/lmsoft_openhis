import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3157 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 caed3b9df, tiếp dot-3151 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3151 quét lớp khong;
 * residual ghi rõ comment còn âm tiết thiếu dấu dạng trần
 * hợp lệ một phần — quét lại tại base này: lớp âm tiết trần
 * không phải âm tiết hợp lệ lieu/quyen/duoi/nhieu/cuoi/giua/
 * tiep/biet/xuong/nghiep/som/tot/tuan/truong còn 114 lượt
 * trong comment src ở 36 tệp, chuỗi hiển thị 0, docs chỉ còn
 * slug du-lieu/uy-quyen/phan-quyen/nong-nghiep là identifier;
 * CJK src+docs+public 0 ngoài từ khóa ROUTE-INVENTORY; assets
 * chưa khóa danh sách chunk PNG, tỉ lệ khung thập giữa các
 * kích thước và tham chiếu ngoài của icon.svg)
 * -> Review (senior tự approve lớp mới dot-3157: dạng trần
 * không phải âm tiết hợp lệ, viết đúng luôn mang dấu nên sửa
 * cơ học trong comment là an toàn; hai ngữ cảnh mơ hồ đối
 * chiếu tay: "khoang lieu/tan suat" là liều không phải liệu,
 * "dac biet/Nhom" là biệt không phải biết; slug/identifier/
 * key/route giữ nguyên) -> Development (sửa 114 lượt lớp mới
 * + 2 ngữ cảnh đặc biệt trong comment ở 36 tệp src, chỉ
 * comment, không chạm chuỗi hiển thị/identifier/key/route/
 * logic — diff đối chiếu từng dòng chỉ khác đúng phép thay
 * này; docs 1 dòng verify-demo-final-slice4-report.md liệt
 * kê âm tiết trần làm ví dụ được bọc backtick đúng vai trò
 * trích dẫn; thêm khóa này) -> Testing (targeted dot3157 + dot3151
 * + dot3143 + dot3137, eslint tệp mới) -> Review (docs/chuỗi/
 * comment 0 hit lớp mới ngoài slug identifier, CJK src+public
 * 0, docs chỉ còn từ khóa dữ liệu gốc ở ROUTE-INVENTORY; PNG
 * chỉ có IHDR/IDAT/IEND không chunk văn bản rò metadata,
 * khung thập trắng tỉ lệ nhất quán 192/512/maskable/apple,
 * icon.svg không tham chiếu ngoài, màu SVG/manifest/PNG khớp,
 * manifest khai kích thước khớp PNG thật) -> Publishing
 * (commit cục bộ cho parent; không merge/push/login/POST/
 * build, HO71 không đụng).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu
 * dạng trần hợp lệ (qua/thay/dung/ngay/cung/moi/chua/dang/
 * phai/noi/dau...) cần đối chiếu cụm riêng từng lớp; thương
 * hiệu "Viet HIS" và tên tổ chức CJK ở dữ liệu DB chờ
 * parent/user quyết, không sửa giả.
 */

// Lớp mới dot-3157: dạng trần không phải âm tiết hợp lệ;
// viết đúng luôn là liệu/quyền/dưới/nhiều/cuối/giữa/tiếp/
// biết/xuống/nghiệp/sớm/tốt/tuần/trường (hoặc liều/biệt
// theo ngữ cảnh đã đối chiếu tay).
const NEW_3157 = new Set(
  'lieu quyen duoi nhieu cuoi giua tiep biet xuong nghiep som tot tuan truong'.split(
    ' ',
  ),
);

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
      const v = violationsIn(line, NEW_3157);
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
      const v = violationsIn(m[0], NEW_3157);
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
      const v = violationsIn(s, NEW_3157);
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

describe('dot3157 diacritics lớp mới lieu/quyen/duoi/nhieu/cuoi/giua/tiep/biet/xuong/nghiep/som/tot/tuan/truong', () => {
  it('scanner bắt lớp mới, bỏ qua dạng có dấu/slug identifier', () => {
    expect(
      violationsIn(
        'lieu quyen duoi nhieu cuoi giua tiep biet xuong nghiep som tot tuan truong',
        NEW_3157,
      ),
    ).toEqual([...NEW_3157]);
    expect(
      violationsIn(
        'liệu quyền dưới nhiều cuối giữa tiếp biết xuống nghiệp sớm tốt tuần trường, ' +
          'đường /du-lieu-co-ban/thuoc, /thanh-toan/uy-quyen-thuoc, ' +
          '/to-chuc/phan-quyen, bao-hiem-nong-nghiep',
        NEW_3157,
      ),
    ).toEqual([]);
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

  it('116 lượt sửa comment còn nguyên, ngữ cảnh mơ hồ đúng nghĩa, slug giữ nguyên', () => {
    const { corpus, commentCorpus } = scanSrc();
    const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
    // Ngữ cảnh đặc biệt đối chiếu tay: liều/biệt, không phải liệu/biết.
    expect(read('src/components/BaseCrudClient.tsx')).toContain('khoảng liều/tan suat');
    expect(read('src/components/BaseCrudClient.tsx')).toContain('dac biệt/Nhom');
    expect(commentCorpus).not.toContain('khoang liệu');
    expect(commentCorpus).not.toContain('dac biết');
    // Mẫu từng dạng có dấu từ lượt sửa dot-3157.
    expect(commentCorpus).toContain('du liệu that');
    expect(commentCorpus).toContain('uy quyền');
    expect(commentCorpus).toContain('ben dưới');
    expect(commentCorpus).toContain('nhiều chunk');
    expect(commentCorpus).toContain('trang cuối that');
    expect(commentCorpus).toContain('lọc giữa chung');
    expect(commentCorpus).toContain('lưu tiếp se gửi');
    expect(commentCorpus).toContain('ai biết identity');
    expect(commentCorpus).toContain('tu xuống dong');
    expect(commentCorpus).toContain('nghiệp vu');
    expect(commentCorpus).toContain('mở khoa sớm');
    expect(commentCorpus).toContain('camel tốt de che loi');
    expect(commentCorpus).toContain('(ma tuần tu)');
    expect(commentCorpus).toContain('trường hop');
    expect(commentCorpus).toContain('ghi trường rỗng');
    // Slug/route identifier không bị thêm dấu.
    expect(corpus).toContain('/du-lieu-co-ban/thuoc');
    expect(corpus).not.toContain('/dữ-liệu');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3157), name).toEqual([]);
    }
  });
});

interface PngPixels {
  width: number;
  height: number;
  rgba: Uint8Array;
  chunks: string[];
}

function decodePng(buf: Buffer, label: string): PngPixels {
  expect([...buf.subarray(0, 8)], label).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  let off = 8;
  let width = 0;
  let height = 0;
  const chunks: string[] = [];
  const idatParts: Buffer[] = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    chunks.push(type);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      expect(data[8], label).toBe(8); // bitDepth
      expect(data[9], label).toBe(6); // colorType RGBA
    } else if (type === 'IDAT') {
      idatParts.push(Buffer.from(data));
    }
    off += 12 + len;
  }
  expect(off, label).toBe(buf.length);
  const raw = inflateSync(Buffer.concat(idatParts));
  const stride = 1 + width * 4;
  expect(raw.length, label).toBe(height * stride);
  const rgba = new Uint8Array(width * height * 4);
  let prev = new Uint8Array(width * 4);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * stride];
    const row = new Uint8Array(raw.subarray(y * stride + 1, (y + 1) * stride));
    for (let i = 0; i < row.length; i += 1) {
      const a = i >= 4 ? row[i - 4] : 0;
      const b = prev[i];
      const c = i >= 4 ? prev[i - 4] : 0;
      if (filter === 1) row[i] = (row[i] + a) & 0xff;
      else if (filter === 2) row[i] = (row[i] + b) & 0xff;
      else if (filter === 3) row[i] = (row[i] + Math.floor((a + b) / 2)) & 0xff;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        row[i] = (row[i] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 0xff;
      }
    }
    rgba.set(row, y * width * 4);
    prev = row;
  }
  return { width, height, rgba, chunks };
}

function whiteBbox(png: PngPixels): [number, number, number, number] {
  let minX = png.width;
  let maxX = -1;
  let minY = png.height;
  let maxY = -1;
  for (let y = 0; y < png.height; y += 1) {
    for (let x = 0; x < png.width; x += 1) {
      const i = (y * png.width + x) * 4;
      if (
        png.rgba[i] === 255 &&
        png.rgba[i + 1] === 255 &&
        png.rgba[i + 2] === 255 &&
        png.rgba[i + 3] === 255
      ) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
  }
  return [minX / png.width, (maxX + 1) / png.width, minY / png.height, (maxY + 1) / png.height];
}

const PNG_NAMES = [
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png',
];

describe('dot3157 assets chunk PNG, khung thập, SVG, manifest', () => {
  it('PNG chỉ có IHDR/IDAT/IEND, không chunk văn bản/metadata rò rỉ', () => {
    for (const name of PNG_NAMES) {
      const png = decodePng(readFileSync(join(appRoot, 'public', name)), name);
      expect(png.chunks, name).toEqual(['IHDR', 'IDAT', 'IEND']);
    }
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    const count = ico.readUInt16LE(4);
    for (let i = 0; i < count; i += 1) {
      const entry = 6 + i * 16;
      const bytes = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      const png = decodePng(ico.subarray(offset, offset + bytes), `ico ${i}`);
      expect(png.chunks, `ico ${i}`).toEqual(['IHDR', 'IDAT', 'IEND']);
    }
  });

  it('khung thập trắng tỉ lệ nhất quán giữa 192/512/maskable/apple', () => {
    const boxes = PNG_NAMES.map((name) =>
      whiteBbox(decodePng(readFileSync(join(appRoot, 'public', name)), name)),
    );
    for (const box of boxes) {
      // Thập căn giữa, chiếm khoảng 46% cạnh (136..376/512 theo
      // hình học icon.svg), sai số làm tròn raster dưới 1%.
      expect(box[0]).toBeGreaterThan(0.26);
      expect(box[0]).toBeLessThan(0.28);
      expect(box[1]).toBeGreaterThan(0.72);
      expect(box[1]).toBeLessThan(0.74);
      expect(Math.abs(box[0] - box[2])).toBeLessThan(0.01);
      expect(Math.abs(box[1] - box[3])).toBeLessThan(0.01);
      expect(Math.abs(box[0] + box[1] - 1)).toBeLessThan(0.01);
    }
  });

  it('icon.svg không tham chiếu ngoài, màu khớp manifest và PNG', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as { theme_color: string };
    // Chỉ xmlns của chuẩn SVG; không href/xlink/url()/script/
    // ảnh nhúng ngoài — biểu tượng tự chứa, không rò yêu cầu.
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg.replace('http://www.w3.org/2000/svg', '')).not.toMatch(
      /https?:\/\/|href|xlink|url\(|<script|<image|@import/i,
    );
    expect(svg).toContain(`fill="${manifest.theme_color}"`);
    expect(svg).toContain('fill="#ffffff"');
    const maskable = decodePng(
      readFileSync(join(appRoot, 'public/icon-maskable-512.png')),
      'maskable',
    );
    const corner = [maskable.rgba[0], maskable.rgba[1], maskable.rgba[2]];
    const theme = [1, 3, 5].map((i) => parseInt(manifest.theme_color.slice(i, i + 2), 16));
    expect(corner).toEqual(theme);
  });

  it('manifest khai kích thước/mục đích khớp tệp PNG thật trên đĩa', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as {
      icons: { src: string; sizes: string; type: string; purpose: string }[];
    };
    expect(manifest.icons.length).toBeGreaterThanOrEqual(4);
    for (const icon of manifest.icons) {
      const path = join(appRoot, 'public', icon.src.replace(/^\//, ''));
      expect(existsSync(path), icon.src).toBe(true);
      if (icon.type === 'image/png') {
        const png = decodePng(readFileSync(path), icon.src);
        expect(icon.sizes, icon.src).toBe(`${png.width}x${png.height}`);
        expect(png.width).toBe(png.height);
      }
    }
    const purposes = manifest.icons.map((i) => i.purpose).sort();
    expect(purposes).toEqual(['any', 'any', 'any', 'maskable']);
  });
});
