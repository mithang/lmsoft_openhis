import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3220 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 54ca40746, tiếp dot-3212 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3212 quét lớp
 * gui/giu/rong/khop/ke/mo; residual ghi rõ comment còn âm
 * tiết thiếu dấu dạng trần hợp lệ một phần — quét lại tại
 * base này: lớp goc/dem/tran còn 262 lượt trần trong comment
 * src (goc 96 gồm 1 Goc hoa đầu câu và 1 lượt scanner clean
 * nuốt trong cụm "<=...>" ở notice.ts, dem 88 gồm 3 cụm
 * gạch nối dem-trang scanner bỏ qua, tran 78 gồm 6 Tran hoa
 * đầu câu), chuỗi hiển thị 0, docs 0; CJK src+public 0, docs
 * chỉ còn từ khóa dữ liệu gốc ở ROUTE-INVENTORY; assets chưa
 * khóa kích thước IDAT/tỉ lệ nén/cờ zlib FLEVEL-FDICT-FCHECK,
 * hash dãy byte lọc từng dòng quét PNG+ICO, mã hóa văn bản
 * public NFC/LF/không BOM/không khoảng trắng cuối dòng, thứ
 * tự thuộc tính SVG và thứ tự icons/categories manifest,
 * colorCount/reserved từng entry ICO)
 * -> Review (senior tự approve lớp mới dot-3220: đối chiếu
 * tay từng ngữ cảnh vì dem đồng âm — dem là đệm 73 lượt
 * (đệm trắng/trắng đệm/đệm-trắng/đệm/trắng) và đếm 15 lượt
 * (bộ đếm x2, đếm 0 x4, đếm/phantom đếm, đếm 2 người,
 * hiện/đếm, đếm lại, đếm dòng gồm, component đếm), goc là
 * gốc cả 96, tran là trần cả 78 (giá trần, số trần, cast
 * trần, Trần rộng rãi; không tràn/trận); đối tác cụm cố
 * định trắng 46, bộ 2, lại/dòng/gồm/giá x2/số; không chạm
 * identifier/key/route/logic, không chạm Shell.tsx, cụm
 * đệm 0/số trang có sẵn đúng nghĩa giữ nguyên)
 * -> Development (sửa 262 lượt lớp mới + 54 lượt đối tác cụm
 * trong comment ở 39 tệp src; diff chỉ comment, đảo ngược
 * thay thế từng dòng khớp HEAD; cập nhật 4 mẫu cũ
 * dot3179/dot3199/dot3205 chứa goc/tran trần nay đã có dấu;
 * sửa 1 khang thiếu dấu trong docs dot-3214 làm đỏ khóa
 * dot3205 tại base này;
 * thêm khóa này)
 * -> Testing (targeted dot3220 + dot3212 + dot3205 + dot3199
 * + dot3192 + dot3185 + dot3179)
 * -> Review (docs/chuỗi/comment 0 hit lớp mới; CJK
 * src+public 0, docs chỉ còn từ khóa dữ liệu gốc ở
 * ROUTE-INVENTORY; IDAT PNG 984/3617/10275/2428 byte, ICO
 * 463/876/1133/1295 byte, zlib FLEVEL 3 public/2 ICO, FDICT
 * 0, FCHECK chia hết 31; hash dãy lọc khóa cứng 8 tệp/entry;
 * icon.svg 654 byte 8 dòng, manifest 1145 byte 43 dòng, cả
 * hai NFC, LF, không BOM, không khoảng trắng cuối dòng,
 * đúng một newline cuối)
 * -> Publishing (commit cục bộ cho parent; không merge/push/
 * login/POST/build, HO71 không đụng).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu dạng
 * trần hợp lệ một phần (qua/thay/dung/ngay/cung/moi/chua/
 * dang/cua/noi/doi/tai/thi/hop/nhan/chu/quan/ban/lan/nam/
 * gom/thang/doc/che/giai...) và thuoc lẫn route
 * /api/danh-muc/thuoc cần đối chiếu cụm riêng từng lớp;
 * thương hiệu "Viet HIS" và tên tổ chức CJK ở dữ liệu DB chờ
 * bệnh viện thật/parent quyết, không sửa giả.
 */

// Lớp mới dot-3220: dạng trần trong comment corpus luôn thiếu
// dấu; viết đúng là gốc, đệm/đếm, trần.
const NEW_3220 = new Set('goc dem tran'.split(' '));

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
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
      const v = violationsIn(line, NEW_3220);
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
      const v = violationsIn(m[0], NEW_3220);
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
      const v = violationsIn(s, NEW_3220);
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


describe('dot3220 diacritics lớp mới goc/dem/tran', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/slug', () => {
    expect(violationsIn('goc dem tran goc/form', NEW_3220)).toEqual([
      ...NEW_3220,
    ]);
    expect(
      violationsIn(
        'gốc, đệm, đếm, trần, dem-trang-la-slug, bang-goc, tran-body',
        NEW_3220,
      ),
    ).toEqual([]);
    // Gạch chéo không phải slug: vẫn bắt cả hai phía.
    expect(violationsIn('dem/trang, tran/bidi', NEW_3220)).toEqual([
      'dem',
      'tran',
    ]);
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

  it('262 lượt sửa comment còn nguyên, ngữ cảnh đồng âm dem đúng nghĩa', () => {
    const { commentCorpus } = scanSrc();
    // dem là đệm khi đi với trắng/trùng, đếm khi đếm số/phantom.
    expect(commentCorpus).toContain('đệm trắng');
    expect(commentCorpus).toContain('trắng đệm');
    expect(commentCorpus).toContain('đệm-trắng');
    expect(commentCorpus).toContain('đệm/trắng đệm');
    expect(commentCorpus).not.toContain('đếm trắng');
    expect(commentCorpus).not.toContain('trắng đếm');
    expect(commentCorpus).toContain('bộ đếm');
    expect(commentCorpus).toContain('đếm 0');
    expect(commentCorpus).toContain('đếm phantom');
    expect(commentCorpus).toContain('phantom đếm');
    expect(commentCorpus).toContain('đếm 2 người');
    expect(commentCorpus).toContain('hiện/đếm');
    expect(commentCorpus).toContain('đếm lại');
    expect(commentCorpus).toContain('đếm dòng gồm');
    expect(commentCorpus).not.toContain('đệm phantom');
    expect(commentCorpus).not.toContain('bộ đệm');
    // goc là gốc, tran là trần, kể cả hoa đầu câu và đối tác cụm.
    expect(commentCorpus).toContain('Đích gốc');
    expect(commentCorpus).toContain('Gốc btn_edit');
    expect(commentCorpus).toContain('lưới phải gốc');
    expect(commentCorpus).toContain('caller\n * gốc MRQC');
    expect(commentCorpus).toContain('giá trần');
    expect(commentCorpus).toContain('Giá trần');
    expect(commentCorpus).toContain('số trần');
    expect(commentCorpus).toContain('cast trần');
    expect(commentCorpus).toContain('Trần rộng rãi');
    expect(commentCorpus).toContain('cắt trần');
    expect(commentCorpus).toContain('vượt trần');
    expect(commentCorpus).not.toContain('gia trần');
    // Cụm có sẵn đúng nghĩa không bị sửa oan.
    expect(commentCorpus).toContain('đệm 0 tháng thiếu');
    expect(commentCorpus).toContain('số trang');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3220), name).toEqual([]);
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
}

function pngStream(buf: Buffer, name: string): PngStream {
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
  expect(offset, name).toBe(buf.length);
  const stream = Buffer.concat(idat);
  const raw = inflateSync(stream);
  const filters = Buffer.alloc(height);
  for (let y = 0; y < height; y += 1) {
    filters[y] = raw[y * (1 + width * 4)];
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
  };
}

describe('dot3220 assets IDAT/zlib/hash lọc PNG-ICO, mã hóa văn bản public, thứ tự SVG/manifest', () => {
  it('PNG public: IDAT/raw khóa cứng, FLEVEL 3, FDICT 0, FCHECK đúng, hash dãy lọc', () => {
    const expected: Record<string, [number, number, number, string]> = {
      'apple-touch-icon.png': [
        180, 984, 129780,
        '979f3895c3e1bbb30dd63172aac7a09741e0290eb5108448a569a6acc3af2c37',
      ],
      'icon-192.png': [
        192, 3617, 147648,
        '3b5e7d3426ba6bb04e275a3cef1e741818b513cd764089eaf2f2f3ab0ac5ed4a',
      ],
      'icon-512.png': [
        512, 10275, 1049088,
        'd38a284897b4e0f81e714a39e4ebd1937aabc244ce0276cba77b9936d99f0233',
      ],
      'icon-maskable-512.png': [
        512, 2428, 1049088,
        '9cc7f9ddaa0b432042fc0bcc3bbd24748f83d22146d2aebb556a0d39f4aa52eb',
      ],
    };
    for (const [name, [size, idat, raw, hash]] of Object.entries(expected)) {
      const png = pngStream(readFileSync(join(appRoot, 'public', name)), name);
      expect([png.width, png.height], name).toEqual([size, size]);
      expect(png.idatBytes, name).toBe(idat);
      expect(png.rawBytes, name).toBe(raw);
      expect(png.rawBytes, name).toBe(size * (1 + size * 4));
      // Nén mạnh dưới 3% raw, không phình asset.
      expect(png.idatBytes / png.rawBytes, name).toBeLessThan(0.03);
      expect(png.flevel, name).toBe(3);
      expect(png.fdict, name).toBe(0);
      expect(png.fcheckOk, name).toBe(true);
      expect(png.filterHash, name).toBe(hash);
    }
  });

  it('ICO entry: colorCount/reserved 0, IDAT/raw khóa cứng, FLEVEL 2, hash dãy lọc', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.readUInt16LE(4)).toBe(4);
    const expected: Record<number, [number, number, string]> = {
      16: [463, 1040, 'e12afde023f91dac0fd0c4405f944e2d01611ccdaf72add9fe670cdac724701c'],
      32: [876, 4128, '93fc34df154603733c96e44a0883a29bb0825a1e10de037bddfac51f74b21f31'],
      48: [1133, 9264, 'd65afe868854c8568bda15ba0c7d962d421449d69e53e5414984df23a9e93c95'],
      64: [1295, 16448, '197667561f1ed912ce844ecd3513cfb742527108b562d0c7ca72e6c25777d50a'],
    };
    for (let i = 0; i < 4; i += 1) {
      const entry = 6 + i * 16;
      const size = ico[entry];
      // width=height byte, colorCount và reserved đều 0.
      expect([ico[entry + 1], ico[entry + 2], ico[entry + 3]]).toEqual([
        size, 0, 0,
      ]);
      expect(ico.readUInt16LE(entry + 4)).toBe(0);
      expect(ico.readUInt16LE(entry + 6)).toBe(32);
      const byteSize = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      const png = pngStream(
        Buffer.from(ico.subarray(offset, offset + byteSize)),
        `ico-${size}`,
      );
      const [idat, raw, hash] = expected[size];
      expect([png.width, png.height]).toEqual([size, size]);
      expect(png.idatBytes).toBe(idat);
      expect(png.rawBytes).toBe(raw);
      expect(png.flevel).toBe(2);
      expect(png.fdict).toBe(0);
      expect(png.fcheckOk).toBe(true);
      expect(png.filterHash).toBe(hash);
    }
  });

  it('văn bản public: NFC, LF, không BOM, không khoảng trắng cuối dòng, một newline cuối', () => {
    const expected: Record<string, [number, number]> = {
      'icon.svg': [654, 8],
      'manifest.webmanifest': [1145, 43],
    };
    for (const [name, [bytes, lines]] of Object.entries(expected)) {
      const buf = readFileSync(join(appRoot, 'public', name));
      const text = buf.toString('utf8');
      expect(buf.length, name).toBe(bytes);
      expect(buf.subarray(0, 3), name).not.toEqual(
        Buffer.from([0xef, 0xbb, 0xbf]),
      );
      expect(text.includes('\r'), name).toBe(false);
      expect(text.endsWith('\n'), name).toBe(true);
      expect(text.endsWith('\n\n'), name).toBe(false);
      expect(text.split('\n'), name).toHaveLength(lines + 1);
      for (const line of text.split('\n')) {
        expect(line, name).toBe(line.trimEnd());
      }
      // Chuẩn NFC: dấu tiếng Việt không tách tổ hợp rời.
      expect(text.normalize('NFC'), name).toBe(text);
      expect(text.normalize('NFD'), name).not.toBe(text);
    }
  });

  it('SVG thứ tự thuộc tính gốc và manifest thứ tự icons/categories khóa cứng', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    expect(svg.split('\n')[0]).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" ' +
        'role="img" aria-labelledby="title desc">',
    );
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as {
      categories: string[];
      icons: { purpose: string; sizes: string; src: string; type: string }[];
    };
    expect(manifest.categories).toEqual(['medical', 'productivity']);
    expect(manifest.icons.map((i) => [i.src, i.sizes, i.purpose, i.type])).toEqual([
      ['/icon.svg', 'any', 'any', 'image/svg+xml'],
      ['/icon-192.png', '192x192', 'any', 'image/png'],
      ['/icon-512.png', '512x512', 'any', 'image/png'],
      ['/icon-maskable-512.png', '512x512', 'maskable', 'image/png'],
    ]);
    // viewBox SVG 512 khớp icon-512 lớn nhất khai trong manifest.
    expect(svg).toContain('viewBox="0 0 512 512"');
    expect(manifest.icons[2].sizes).toBe('512x512');
  });
});
