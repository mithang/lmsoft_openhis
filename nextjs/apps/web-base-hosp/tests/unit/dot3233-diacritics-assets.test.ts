import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3233 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 4b37c4faf, tiếp dot-3220 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3220 quét lớp
 * goc/dem/tran; residual ghi rõ comment còn âm tiết thiếu
 * dấu dạng trần hợp lệ một phần — quét lại tại base này:
 * lớp nhom/nen/loi/ky còn 239 lượt trần trong comment src
 * (nhom 58 gồm 1 Nhom hoa, nen 58, loi 56, ky 68), chuỗi
 * hiển thị 0, docs 0 ngoài 2 trích nguyên văn; CJK
 * src+public 0, docs chỉ còn từ khóa dữ liệu gốc ở
 * ROUTE-INVENTORY; assets chưa khóa dãy chunk/IHDR tail/
 * CMF/phân bố byte lọc PNG-ICO, header/offset liên tục
 * ICO, hình học đối xứng SVG, thứ tự khóa + canonical
 * indent manifest)
 * -> Review (senior tự approve lớp mới dot-3233: đối chiếu
 * tay từng ngữ cảnh vì ky/nen đồng âm — ky là ký tự 52
 * (gồm 4 tách dòng), bất kỳ 7, đăng ký 2, chữ ký 3, chu
 * kỳ ping 1, ký động từ 3; nen là nên 57 và nền 1 (màu
 * nền); nhom là nhóm cả 58, loi là lỗi cả 56; đối tác cụm
 * cố định tự 52/ẩn 30/hỏng 9/giả mạo 1/đăng/chữ/chu;
 * không chạm identifier/key/route/logic, không chạm
 * Shell.tsx, slug nhom-thu-phi/dang-ky-truy-cap/
 * chi-ky-tu-an giữ nguyên)
 * -> Development (sửa 239 lượt lớp mới + 99 lượt đối tác
 * cụm trong comment ở 31 tệp src; diff chỉ comment, đảo
 * ngược thay thế từng dòng khớp HEAD; cập nhật 8 mẫu cũ
 * dot3157/dot3179/dot3185/dot3192/dot3199 chứa
 * nhom/nen/loi/ky trần nay đã có dấu; thêm khóa này)
 * -> Testing (targeted dot3233 + dot3220 + dot3212 +
 * dot3205 + dot3199 + dot3192 + dot3185 + dot3179 +
 * dot3157)
 * -> Review (docs/chuỗi/comment 0 hit lớp mới ngoài trích
 * nguyên văn; CJK src+public 0, docs chỉ còn từ khóa dữ
 * liệu gốc ở ROUTE-INVENTORY; PNG/ICO chỉ IHDR-IDAT-IEND,
 * IHDR tail 8/6/0/0/0, CMF 120 (CM 8 CINFO 7), phân bố
 * lọc khóa cứng 8 tệp/entry, ICO header 0/1/4 offset
 * 70/590/1523/2713 liên tục hết 4065 byte; SVG thập đối
 * xứng tâm 256, manifest 13 khóa alphabetical canonical
 * indent 4)
 * -> Publishing (commit cục bộ cho parent; không merge/
 * push/login/POST/build, HO71 không đụng, wt-3228 giữ
 * nguyên).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu
 * dạng trần hợp lệ một phần (qua/thay/dung/ngay/cung/moi/
 * chua/dang/cua/noi/doi/tai/thi/hop/nhan/chu/quan/ban/
 * lan/nam/gom/thang/doc/che/giai...) và thuoc lẫn route
 * /api/danh-muc/thuoc cần đối chiếu cụm riêng từng lớp;
 * thương hiệu "Viet HIS" và tên tổ chức CJK ở dữ liệu DB
 * chờ bệnh viện thật/parent quyết, không sửa giả.
 */

// Lớp mới dot-3233: dạng trần trong comment corpus luôn
// thiếu dấu; viết đúng là nhóm, nên/nền, lỗi, ký/kỳ.
const NEW_3233 = new Set('nhom nen loi ky'.split(' '));

// Trích nguyên văn giữ đúng gốc: tên dữ liệu DB cũ và mẫu
// sai cố ý trong báo cáo verify, không phải nội dung hiển
// thị của portal.
const QUOTED_3233 = [
  '"Quan ly nen tang"',
  '"loi ket noi mang"',
  '"danh muc loai nhom"',
];

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  for (const q of QUOTED_3233) s = s.split(q).join(' ');
  return s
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
    const prose = raw.replace(/```[\s\S]*?```/g, (m) =>
      '\n'.repeat(m.split('\n').length - 1),
    );
    prose.split('\n').forEach((line, i) => {
      lines += 1;
      if (CJK.test(line)) cjkLines.push(`${rel}:${i + 1} ${line.trim()}`);
      CJK.lastIndex = 0;
      const v = violationsIn(line, NEW_3233);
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
      const v = violationsIn(m[0], NEW_3233);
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
      const v = violationsIn(s, NEW_3233);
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



describe('dot3233 diacritics lớp mới nhom/nen/loi/ky', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/slug/trích nguyên văn', () => {
    expect(violationsIn('nhom nen loi ky nhom/hop', NEW_3233)).toEqual([
      ...NEW_3233,
    ]);
    expect(
      violationsIn(
        'nhóm, nên, nền, lỗi, ký, kỳ, nhom-thu-phi, dang-ky-truy-cap, chi-ky-tu-an',
        NEW_3233,
      ),
    ).toEqual([]);
    // Gạch chéo không phải slug: vẫn bắt cả hai phía.
    expect(violationsIn('nhom/hop, loi/hub', NEW_3233)).toEqual([
      'nhom',
      'loi',
    ]);
    // Trích nguyên văn không tính hit nhưng vẫn còn trong docs.
    expect(violationsIn('"Quan ly nen tang"', NEW_3233)).toEqual([]);
    expect(violationsIn('"loi ket noi mang"', NEW_3233)).toEqual([]);
  });

  it('quét đủ docs: trên 80 tệp, trên 24000 dòng, 0 hit lớp mới ngoài trích nguyên văn', () => {
    const r = scanDocs();
    expect(r.files).toBeGreaterThan(80);
    expect(r.lines).toBeGreaterThan(24000);
    expect(r.hits).toEqual([]);
    for (const q of QUOTED_3233) expect(r.corpus).toContain(q);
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

  it('239 lượt sửa comment còn nguyên, ngữ cảnh đồng âm ky/nen đúng nghĩa', () => {
    const { commentCorpus } = scanSrc();
    // ky là ký tự/bất kỳ/đăng ký/chữ ký, riêng chu kỳ ping.
    expect(commentCorpus).toContain('ký tự ẩn');
    expect(commentCorpus).toContain('ký tự hỏng');
    expect(commentCorpus).toContain('ký tự giả mạo');
    expect(commentCorpus).toContain('bất kỳ');
    expect(commentCorpus).toContain('đăng ký typed');
    expect(commentCorpus).toContain('chữ ký/vi tri');
    expect(commentCorpus).toContain('chu kỳ ping');
    expect(commentCorpus).not.toContain('chữ kỳ');
    expect(commentCorpus).not.toContain('chu ký');
    expect(commentCorpus).not.toContain('bất ký');
    // nen là nên, chỉ màu nền là nền.
    expect(commentCorpus).toContain('màu nền nguyên van');
    expect(commentCorpus).not.toContain('màu nên');
    expect(commentCorpus).toContain('nên route tu đặt');
    // nhom là nhóm kể cả hoa, loi là lỗi.
    expect(commentCorpus).toContain('Nhóm thu phi lon');
    expect(commentCorpus).toContain('nhóm/hộp');
    expect(commentCorpus).toContain('lỗi kèm token');
    expect(commentCorpus).toContain('báo lỗi');
    // Slug identifier giữ nguyên, không sửa oan.
    expect(commentCorpus).toContain('nhom-thu-phi');
    expect(commentCorpus).toContain('chi-ky-tu-an');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3233), name).toEqual([]);
    }
  });
});

interface PngStream {
  width: number;
  height: number;
  idatBytes: number;
  rawBytes: number;
  flevel: number;
  fdict: number;
  fcheckOk: boolean;
  filterHash: string;
  chunks: string[];
  ihdrTail: number[];
  cmf: number;
  filterCounts: Record<number, number>;
}

function pngStream(buf: Buffer, name: string): PngStream {
  expect([...buf.subarray(0, 8)], name).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  let width = 0;
  let height = 0;
  const chunks: string[] = [];
  let ihdrTail: number[] = [];
  const idat: Buffer[] = [];
  let offset = 8;
  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + length);
    chunks.push(`${type}:${length}`);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      ihdrTail = [...data.subarray(8, 13)];
    } else if (type === 'IDAT') {
      idat.push(Buffer.from(data));
    }
    offset += 12 + length;
  }
  expect(offset, name).toBe(buf.length);
  const stream = Buffer.concat(idat);
  const raw = inflateSync(stream);
  const filters = Buffer.alloc(height);
  const filterCounts: Record<number, number> = {};
  for (let y = 0; y < height; y += 1) {
    filters[y] = raw[y * (1 + width * 4)];
    filterCounts[filters[y]] = (filterCounts[filters[y]] ?? 0) + 1;
  }
  return {
    width,
    height,
    idatBytes: stream.length,
    rawBytes: raw.length,
    flevel: stream[1] >> 6,
    fdict: (stream[1] >> 5) & 1,
    fcheckOk: stream.readUInt16BE(0) % 31 === 0,
    filterHash: createHash('sha256').update(filters).digest('hex'),
    chunks,
    ihdrTail,
    cmf: stream[0],
    filterCounts,
  };
}


describe('dot3233 assets dãy chunk/IHDR/CMF/phân bố lọc PNG-ICO, ICO liên tục, SVG đối xứng, manifest canonical', () => {
  it('PNG public: chỉ IHDR-IDAT-IEND, IHDR tail 8/6/0/0/0, CMF 120, phân bố lọc khóa cứng', () => {
    const expected: Record<string, [number, Record<number, number>]> = {
      'apple-touch-icon.png': [984, { 1: 4, 2: 153, 4: 23 }],
      'icon-192.png': [3617, { 1: 30, 2: 129, 3: 6, 4: 27 }],
      'icon-512.png': [10275, { 1: 81, 2: 397, 3: 7, 4: 27 }],
      'icon-maskable-512.png': [2428, { 1: 4, 2: 483, 4: 25 }],
    };
    for (const [name, [idat, counts]] of Object.entries(expected)) {
      const png = pngStream(readFileSync(join(appRoot, 'public', name)), name);
      expect(png.chunks, name).toEqual([
        'IHDR:13',
        `IDAT:${idat}`,
        'IEND:0',
      ]);
      // bitDepth 8, colorType 6 RGBA, compression/filter/
      // interlace đều 0: không chunk phụ, không interlace.
      expect(png.ihdrTail, name).toEqual([8, 6, 0, 0, 0]);
      // CMF 120 = CM 8 (deflate) + CINFO 7 (cửa sổ 32K).
      expect(png.cmf, name).toBe(120);
      expect(png.cmf & 15, name).toBe(8);
      expect(png.cmf >> 4, name).toBe(7);
      expect(png.filterCounts, name).toEqual(counts);
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      expect(total, name).toBe(png.height);
      // Không dòng nào dùng filter 0 None.
      expect(png.filterCounts[0], name).toBeUndefined();
    }
  });

  it('ICO: header 0/1/4, entry offset liên tục hết tệp, chunk/CMF/phân bố lọc khóa cứng', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.length).toBe(4065);
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    expect(ico.readUInt16LE(4)).toBe(4);
    const expected: Record<
      number,
      [number, number, number, Record<number, number>]
    > = {
      16: [70, 520, 463, { 1: 3, 2: 3, 4: 10 }],
      32: [590, 933, 876, { 1: 4, 2: 8, 4: 20 }],
      48: [1523, 1190, 1133, { 1: 8, 2: 16, 4: 24 }],
      64: [2713, 1352, 1295, { 1: 11, 2: 28, 4: 25 }],
    };
    let cursor = 6 + 4 * 16;
    for (let i = 0; i < 4; i += 1) {
      const entry = 6 + i * 16;
      const size = ico[entry];
      const byteSize = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      const [wantOffset, wantBytes, idat, counts] = expected[size];
      // Entry xếp tăng dần, dữ liệu nối tiếp không khe hở.
      expect(offset).toBe(cursor);
      expect([offset, byteSize]).toEqual([wantOffset, wantBytes]);
      cursor += byteSize;
      const png = pngStream(
        Buffer.from(ico.subarray(offset, offset + byteSize)),
        `ico-${size}`,
      );
      expect(png.chunks).toEqual(['IHDR:13', `IDAT:${idat}`, 'IEND:0']);
      expect(png.ihdrTail).toEqual([8, 6, 0, 0, 0]);
      expect(png.cmf).toBe(120);
      expect(png.filterCounts).toEqual(counts);
    }
    expect(cursor).toBe(ico.length);
  });

  it('SVG: thập đối xứng tâm 256, rect/path khóa cứng, title/desc khớp aria', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    expect(svg).toContain(
      '<rect width="512" height="512" rx="96" fill="#0f766e"/>',
    );
    expect(svg).toContain(
      '<path fill="#ffffff" d="M216 136h80v80h80v80h-80v80h-80v-80h-80v-80h80z"/>',
    );
    // Thập: tay ngang 216..296 (rộng 80, tâm 256), tay dọc
    // 136..376 (dài 240, tâm 256): đối xứng hai trục.
    expect(216 + 80 / 2).toBe(256);
    expect(136 + 240 / 2).toBe(256);
    expect(svg).toContain('aria-labelledby="title desc"');
    expect(svg).toContain('<title id="title">');
    expect(svg).toContain('<desc id="desc">');
    expect(svg.indexOf('<title')).toBeLessThan(svg.indexOf('<desc'));
    expect(svg.indexOf('<rect')).toBeLessThan(svg.indexOf('<path'));
  });

  it('manifest: 13 khóa alphabetical, canonical indent 4, theme khớp SVG', () => {
    const raw = readFileSync(
      join(appRoot, 'public/manifest.webmanifest'),
      'utf8',
    );
    const manifest = JSON.parse(raw) as Record<string, unknown> & {
      icons: Record<string, string>[];
      theme_color: string;
    };
    expect(Object.keys(manifest)).toEqual([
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
    for (const icon of manifest.icons) {
      expect(Object.keys(icon)).toEqual(['purpose', 'sizes', 'src', 'type']);
    }
    // Canonical: stringify indent 4 + newline khớp từng byte.
    expect(`${JSON.stringify(manifest, null, 4)}\n`).toBe(raw);
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    expect(manifest.theme_color).toBe('#0f766e');
    expect(svg).toContain(`fill="${manifest.theme_color}"`);
  });
});
