import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3205 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 12b78d09e, tiếp dot-3199 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3199 quét lớp
 * dau/le/nhap/cong/hoac/vuot/xac/mau/lap/gio/phay/dat/neu/he/
 * tien/lo/chot; residual ghi rõ comment còn âm tiết thiếu
 * dấu dạng trần hợp lệ một phần — quét lại tại base này: lớp
 * rieng/luu/luoi/choi/sot/het/bam/thong/roi/tung/lam/lay/cay/
 * khang/keo/huy/hen/can/ton/toan/thoi/gan/tuy/mao còn 282
 * lượt thiếu dấu trong comment src ở 30 tệp, chuỗi hiển thị
 * 0 ngoài cụm hợp lệ can thiệp, docs 0 ngoài cụm hợp lệ Tuy
 * nhiên/can thiệp/chỉ huy/huy hiệu/tham lam; CJK src+public
 * 0, docs chỉ còn từ khóa dữ liệu gốc ở ROUTE-INVENTORY;
 * assets chưa khóa đóng kín tham chiếu chéo public-layout-
 * manifest-middleware, cấu trúc chunk PNG/CRC, entry ICO là
 * PNG đúng kích thước, SVG không tham chiếu ngoài, manifest
 * JSON canonical)
 * -> Review (senior tự approve lớp mới dot-3205: đối chiếu tay
 * từng ngữ cảnh vì roi/gan/ton/thong/toan/lam/can/huy/tuy
 * đồng âm — roi là rồi riêng rơi khỏi/không rơi BODY/rồi rơi
 * nhánh, gan là gán riêng gần nhất/gắn với ô, ton là tồn tại
 * riêng tốn RAM, thong là thông riêng hệ thống một lượt và
 * ba trích nguyên văn
 * "Menu he thong" x2 (tên Sys_Module gốc trong DB, dot-3040)
 * và "Thong ke loại kham" (nhãn panel gốc Default.cshtml),
 * toan là toàn riêng trích "Toan vien" (giá trị NoticeRange
 * gốc), lam/can/huy/tuy trong comment luôn là làm/cần/hủy/
 * tùy chọn còn cụm hợp lệ Tuy nhiên/can thiệp/chỉ huy/huy
 * hiệu/tham lam ở docs/chuỗi là ngoại lệ cụm hẹp; slug gạch
 * nối thong-bao/luu-xoa-action là route/identifier giữ
 * nguyên; không chạm identifier/key/route/logic, không chạm
 * Shell.tsx)
 * -> Development (sửa 282 lượt trong comment ở 30 tệp src —
 * rieng 17, luu 15, luoi 15, choi 10, sot 7, het 7, bam 8,
 * thong 17, roi 25, tung 23, lam 18, lay 9, cay 9, khang 8,
 * keo 7, huy 7, hen 7, can 7, ton 6, toan 5, thoi 6, gan 24,
 * tuy 6, mao 19; diff chỉ comment, strip-comment so HEAD
 * trùng; cập nhật 5 mẫu cũ dot3137/dot3143/dot3157/dot3163/
 * dot3199 chứa thong/toan/luu/tuy trần nay đã có dấu, cộng
 * một mẫu stale dot3137 luon tươi fail sẵn tại base nay khớp
 * luôn tươi; thêm khóa này)
 * -> Testing (targeted dot3205 + dot3199 + dot3192 + dot3185
 * + dot3179 + dot3171)
 * -> Review (docs/chuỗi/comment 0 hit lớp mới ngoài trích
 * nguyên văn và cụm hợp lệ hẹp; CJK src+public 0, docs chỉ
 * còn từ khóa dữ liệu gốc ở ROUTE-INVENTORY; public đúng 7
 * tệp, mọi tệp được layout/manifest/loading/LoginForm tham
 * chiếu và mọi tham chiếu tồn tại, tập exempt middleware
 * trùng đúng tập public; PNG chỉ IHDR/IDAT/IEND, CRC đúng,
 * bit depth 8 color type 6, không chunk văn bản; ICO
 * reserved 0 type 1, 4 entry PNG IHDR khớp kích thước khai;
 * SVG không script/href/image ngoài, aria-labelledby khớp
 * id title/desc; manifest JSON canonical khóa sắp xếp,
 * indent 4, newline cuối)
 * -> Publishing (commit cục bộ cho parent; không merge/push/
 * login/POST/build, HO71 không đụng).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu dạng
 * trần hợp lệ một phần (qua/thay/dung/ngay/cung/moi/chua/
 * dang/cua/noi/doi/tai/thi/goc/hop/dem/tran/ban/lan/nam/gom/
 * thang/doc/che/giai...) và thuoc lẫn route /api/danh-muc/
 * thuoc cần đối chiếu cụm riêng từng lớp; thương hiệu
 * "Viet HIS" và tên tổ chức CJK ở dữ liệu DB chờ bệnh viện
 * thật/parent quyết, không sửa giả.
 */

// Lớp mới dot-3205: dạng trần trong comment corpus luôn thiếu
// dấu; viết đúng là riêng, lưu, lưới, chối, sót, hết, bấm,
// thông, rồi/rơi, từng, làm, lấy, cây, kháng, kéo, hủy, hẹn,
// cần, tồn/tốn, toàn, thời, gán/gần/gắn, tùy, mạo. Trích
// nguyên văn và cụm hợp lệ ở docs/chuỗi là ngoại lệ hẹp.
const NEW_3205 = new Set(
  (
    'rieng luu luoi choi sot het bam thong roi tung lam lay cay ' +
    'khang keo huy hen can ton toan thoi gan tuy mao'
  ).split(' '),
);

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  return s
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    // Trích nguyên văn dữ liệu/nhãn gốc, giữ không sửa giả.
    .replace(/"Menu he thong"/g, ' ')
    .replace(/"Thong ke loại\s+kham"/g, ' ')
    .replace(/"Toan vien"/g, ' ')
    // Cụm hợp lệ dạng trần ở docs/chuỗi hiển thị.
    .replace(/\bTuy nhiên\b/g, ' ')
    .replace(/\bcan thiệp\b/g, ' ')
    .replace(/\bchỉ huy\b/g, ' ')
    .replace(/\bhuy hiệu\b/g, ' ')
    .replace(/\btham lam\b/g, ' ')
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
      const v = violationsIn(line, NEW_3205);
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
      const v = violationsIn(m[0], NEW_3205);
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
      const v = violationsIn(s, NEW_3205);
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

describe('dot3205 diacritics lớp mới rieng/luu/luoi/choi/sot/het/bam/thong/roi/tung/lam/lay/cay/khang/keo/huy/hen/can/ton/toan/thoi/gan/tuy/mao', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/trích nguyên văn/cụm hợp lệ/route slug', () => {
    expect(
      violationsIn(
        'rieng luu luoi choi sot het bam thong roi tung lam lay cay khang ' +
          'keo huy hen can ton toan thoi gan tuy mao luoi/form',
        NEW_3205,
      ),
    ).toEqual([...NEW_3205]);
    expect(
      violationsIn(
        'riêng, lưu, lưới, chối, sót, hết, bấm, thông, rồi, rơi, từng, ' +
          'làm, lấy, cây, kháng, kéo, hủy, hẹn, cần, tồn, tốn, toàn, thời, ' +
          'gán, gần, gắn, tùy, mạo, "Menu he thong", "Thong ke loại kham", ' +
          '"Toan vien", Tuy nhiên, can thiệp, chỉ huy, huy hiệu, tham lam, ' +
          '/thong-bao, luu-xoa-action',
        NEW_3205,
      ),
    ).toEqual([]);
    // Ngoại lệ hẹp: bỏ cụm hợp lệ/trích thì vẫn bắt.
    expect(violationsIn('tuy can huy lam thong toan', NEW_3205)).toEqual([
      'tuy',
      'can',
      'huy',
      'lam',
      'thong',
      'toan',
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

  it('282 lượt sửa comment còn nguyên, ngữ cảnh đồng âm đúng nghĩa, trích nguyên văn giữ nguyên', () => {
    const { commentCorpus } = scanSrc();
    // Ngữ cảnh đồng âm đối chiếu tay từng cụm.
    expect(commentCorpus).toContain('rơi khỏi');
    expect(commentCorpus).toContain('không rơi BODY');
    expect(commentCorpus).toContain('rồi rơi nhanh');
    expect(commentCorpus).toContain('rồi biến thanh');
    expect(commentCorpus).not.toContain('rơi biến');
    expect(commentCorpus).toContain('gán quyền');
    expect(commentCorpus).toContain('gần nhất');
    expect(commentCorpus).toContain('gắn với o');
    expect(commentCorpus).not.toContain('gán nhất');
    expect(commentCorpus).not.toContain('gần quyền');
    expect(commentCorpus).toContain('tồn tại');
    expect(commentCorpus).toContain('tốn RAM');
    expect(commentCorpus).not.toContain('tồn RAM');
    expect(commentCorpus).not.toContain('tốn tai');
    expect(commentCorpus).toContain('thông bao đẩy');
    expect(commentCorpus).toContain('hệ thống da xác thực');
    expect(commentCorpus).toContain('toàn viện');
    expect(commentCorpus).toContain('Toàn bo');
    // Mẫu từng dạng có dấu từ lượt sửa dot-3205.
    expect(commentCorpus).toContain('Sửa riêng trong panel');
    expect(commentCorpus).toContain('quyết định riêng');
    expect(commentCorpus).toContain('không nút Lưu');
    expect(commentCorpus).toContain('lưu tiếp se gửi');
    expect(commentCorpus).toContain('lưới phải gốc');
    expect(commentCorpus).toContain('lưới chính');
    expect(commentCorpus).toContain('từ chối');
    expect(commentCorpus).toContain('con sót');
    expect(commentCorpus).toContain('xóa hết uy quyền');
    expect(commentCorpus).toContain('hết hạn');
    expect(commentCorpus).toContain('bấm Tìm');
    expect(commentCorpus).toContain('da bấm');
    expect(commentCorpus).toContain('từng qua');
    expect(commentCorpus).toContain('từng phần');
    expect(commentCorpus).toContain('sum từng loại');
    expect(commentCorpus).toContain('làm gate sửa');
    expect(commentCorpus).toContain('từng làm phep');
    expect(commentCorpus).toContain('lấy từ src');
    expect(commentCorpus).toContain('lấy Id gán');
    expect(commentCorpus).toContain('cây quyền');
    expect(commentCorpus).toContain('cây cu');
    expect(commentCorpus).toContain('tab kháng sinh');
    expect(commentCorpus).toContain('Kháng sinh');
    expect(commentCorpus).toContain('kháng định');
    expect(commentCorpus).toContain('không kéo theo');
    expect(commentCorpus).toContain('kéo tin');
    expect(commentCorpus).toContain('hủy preload');
    expect(commentCorpus).toContain('Dong/Hủy');
    expect(commentCorpus).toContain('hẹn nối lại');
    expect(commentCorpus).toContain('cần DU dấu');
    expect(commentCorpus).toContain('cần ca hai');
    expect(commentCorpus).toContain('thời gian');
    expect(commentCorpus).toContain('tam thời');
    expect(commentCorpus).toContain('tùy chọn');
    expect(commentCorpus).toContain('gia mạo');
    expect(commentCorpus).toContain('mạo danh');
    // Trích nguyên văn còn nguyên, không sửa giả.
    expect(commentCorpus).toContain('"Menu he thong"');
    expect(commentCorpus).toContain('"Thong ke loại');
    expect(commentCorpus).toContain('"Toan vien"');
    expect(commentCorpus).not.toContain('"Menu hệ thong"');
    expect(commentCorpus).not.toContain('"Thông ke');
    expect(commentCorpus).not.toContain('"Toàn vien"');
    // Slug route/identifier giữ nguyên.
    expect(commentCorpus).toContain('/thong-bao');
    expect(commentCorpus).toContain('luu-xoa-action');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3205), name).toEqual([]);
    }
  });
});

const PUBLIC_ASSETS = [
  'apple-touch-icon.png',
  'favicon.ico',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'icon.svg',
  'manifest.webmanifest',
];

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

interface PngChunk {
  type: string;
  data: Buffer;
}

function pngChunks(buf: Buffer, name: string): PngChunk[] {
  expect([...buf.subarray(0, 8)], name).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  const chunks: PngChunk[] = [];
  let offset = 8;
  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + length);
    const crc = buf.readUInt32BE(offset + 8 + length);
    expect(crc32(buf.subarray(offset + 4, offset + 8 + length)), `${name} ${type}`).toBe(crc);
    chunks.push({ type, data: Buffer.from(data) });
    offset += 12 + length;
  }
  expect(offset, name).toBe(buf.length);
  return chunks;
}

function ihdrSize(chunks: PngChunk[], name: string): [number, number] {
  expect(chunks[0].type, name).toBe('IHDR');
  return [chunks[0].data.readUInt32BE(0), chunks[0].data.readUInt32BE(4)];
}

describe('dot3205 assets đóng kín tham chiếu chéo, cấu trúc PNG/ICO/SVG, manifest canonical', () => {
  it('public đúng 7 tệp và mọi tệp được tham chiếu, mọi tham chiếu tồn tại', () => {
    expect(readdirSync(join(appRoot, 'public')).sort()).toEqual(PUBLIC_ASSETS);
    const referrers = [
      'src/app/layout.tsx',
      'src/app/loading.tsx',
      'src/app/login/loading.tsx',
      'src/components/LoginForm.tsx',
      'public/manifest.webmanifest',
    ];
    const referenced = new Set<string>();
    for (const rel of referrers) {
      const text = readFileSync(join(appRoot, rel), 'utf8');
      for (const m of text.matchAll(
        /['"]\/([a-z0-9-]+\.(?:png|svg|ico|webmanifest))['"]/g,
      )) {
        referenced.add(m[1]);
      }
    }
    expect([...referenced].sort()).toEqual(PUBLIC_ASSETS);
    for (const name of referenced) {
      expect(existsSync(join(appRoot, 'public', name)), name).toBe(true);
    }
  });

  it('tập exempt middleware trùng đúng tập public, không prefix thừa', () => {
    const middleware = readFileSync(join(appRoot, 'src/middleware.ts'), 'utf8');
    const exempt = [...middleware.matchAll(/canonicalPath === '\/([^']+)'/g)]
      .map((m) => m[1])
      .filter((p) => /\.(png|svg|ico|webmanifest)$/.test(p));
    expect(exempt.sort()).toEqual(PUBLIC_ASSETS);
    expect(middleware).toContain(
      "matcher: ['/((?!_next/static|_next/image|favicon.ico).*)']",
    );
  });

  it('PNG chỉ IHDR/IDAT/IEND, CRC đúng, depth 8 color 6, không chunk văn bản', () => {
    const expected: Record<string, [number, number]> = {
      'apple-touch-icon.png': [180, 180],
      'icon-192.png': [192, 192],
      'icon-512.png': [512, 512],
      'icon-maskable-512.png': [512, 512],
    };
    for (const [name, size] of Object.entries(expected)) {
      const chunks = pngChunks(readFileSync(join(appRoot, 'public', name)), name);
      expect(chunks.map((c) => c.type), name).toEqual(['IHDR', 'IDAT', 'IEND']);
      expect(ihdrSize(chunks, name), name).toEqual(size);
      // bit depth, color type, compression, filter, interlace.
      expect([...chunks[0].data.subarray(8, 13)], name).toEqual([8, 6, 0, 0, 0]);
      expect(chunks[1].data.length, name).toBeGreaterThan(0);
      expect(chunks[2].data.length, name).toBe(0);
    }
  });

  it('ICO reserved 0 type 1, 4 entry PNG IHDR khớp kích thước, offset trong tệp', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    expect(ico.readUInt16LE(4)).toBe(4);
    const sizes: number[] = [];
    let expectedOffset = 6 + 4 * 16;
    for (let i = 0; i < 4; i += 1) {
      const entry = 6 + i * 16;
      const width = ico[entry];
      expect(ico[entry + 1]).toBe(width);
      expect(ico[entry + 2]).toBe(0);
      expect(ico[entry + 3]).toBe(0);
      expect(ico.readUInt16LE(entry + 6)).toBe(32);
      const byteSize = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      expect(offset).toBe(expectedOffset);
      expect(offset + byteSize).toBeLessThanOrEqual(ico.length);
      const png = ico.subarray(offset, offset + byteSize);
      expect(ihdrSize(pngChunks(Buffer.from(png), `ico-${width}`), `ico-${width}`)).toEqual([
        width,
        width,
      ]);
      sizes.push(width);
      expectedOffset = offset + byteSize;
    }
    expect(sizes).toEqual([16, 32, 48, 64]);
    expect(expectedOffset).toBe(ico.length);
  });

  it('SVG không script/tham chiếu ngoài, aria-labelledby khớp id title/desc', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    expect(svg).toContain('viewBox="0 0 512 512"');
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-labelledby="title desc"');
    expect(svg).toContain('<title id="title">Biểu tượng Viet HIS — Base HOSP</title>');
    expect(svg).toContain('<desc id="desc">');
    expect(svg).not.toMatch(/<script|<image|<use|href=|xlink|url\(|@import/);
    expect(svg.match(/https?:\/\//g)).toEqual(['http://']);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
  });

  it('manifest JSON canonical: khóa sắp xếp, indent 4, newline cuối, round-trip', () => {
    const raw = readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8');
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const sorted = Object.fromEntries(
      Object.entries(parsed).sort(([a], [b]) => a.localeCompare(b)),
    );
    expect(Object.keys(parsed)).toEqual(Object.keys(sorted));
    expect(raw.endsWith('}\n')).toBe(true);
    expect(raw).not.toContain('\r');
    expect(raw).not.toContain('\t');
    // Round-trip giữ nguyên từng byte khi khóa đã sắp xếp đệ quy
    // theo đúng thứ tự tệp (icons: purpose/sizes/src/type).
    expect(JSON.stringify(parsed, null, 4) + '\n').toBe(raw);
  });
});
