import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3179 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 bef37a360, tiếp dot-3171 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3171 quét lớp
 * phai/duong/khoan/thuong/khien/khoang/thuc/hieu/chieu/buoc/
 * chinh/hinh; residual ghi rõ comment còn âm tiết thiếu dấu
 * dạng trần hợp lệ một phần — quét lại tại base này: lớp
 * dinh/loc/tinh/chuoi/mat/bat/luc/cat/dich/toi/kien/mac/bien
 * còn 286 lượt trong comment src ở 28 tệp, chuỗi hiển thị 0,
 * docs 0 ngoài cụm vệ tinh đúng dấu; CJK src+public 0, docs
 * chỉ còn từ khóa dữ liệu gốc ở ROUTE-INVENTORY; assets chưa
 * khóa CRC chunk/IDAT giải nén PNG, PNG nhúng trong ICO, tập
 * thẻ SVG, thứ tự khóa/lang/dir manifest và tập tệp public)
 * -> Review (senior tự approve lớp mới dot-3179: đối chiếu tay
 * từng ngữ cảnh vì dinh/tinh có đồng âm trần hợp lệ (dinh thự,
 * vệ tinh) nhưng corpus không có nghĩa đó — dinh là định trừ
 * segment dính khoảng trắng; tinh là danh/trung/vẫn tính,
 * option/value tĩnh, BHYT tỉnh, docs vệ tinh giữ nguyên qua
 * ngoại lệ cụm; mat là mật khẩu, có/vắng mặt, mặt phẳng, còn
 * lại mất; bat là bất biến/kỳ/khả, bật detailsReadonly/ở
 * Module, còn lại bắt; luc là hiệu lực kể cả nối dòng, còn
 * lại lúc; dich là dịch vụ, còn lại đích; toi là tối đa, còn
 * lại tới; kien là ý kiến kể cả nối dòng, còn lại điều kiện;
 * bien là biên BFF/ở biên, còn lại biến; loc/chuoi/cat/mac
 * một nghĩa lọc/chuỗi/cắt/mặc; route /doi-mat-khau và slug
 * gạch nối là identifier giữ nguyên; không chạm identifier/
 * key/route/logic)
 * -> Development (sửa 286 lượt trong comment ở 28 tệp src —
 * dinh 45, loc 42, tinh 29, chuoi 26, mat 27, bat 23, luc 19,
 * cat 14, dich 14, toi 14, kien 12, mac 11, bien 10; diff 249
 * dòng chỉ comment, 3 chỗ nối dòng sửa tay đúng nghĩa; cập
 * nhật 5 mẫu cũ dot3157/dot3163/dot3171 chứa loc/kien/dinh/
 * bat/luc trần nay đã có dấu; thêm khóa này)
 * -> Testing (targeted dot3179 + dot3171 + dot3163 + dot3157)
 * -> Review (docs/chuỗi/comment 0 hit lớp mới ngoài route
 * identifier và cụm vệ tinh; CJK src+public 0, docs chỉ còn
 * từ khóa dữ liệu gốc ở ROUTE-INVENTORY; PNG CRC32 từng chunk
 * đúng, IDAT giải nén đủ scanline RGBA và byte lọc 0-4; ICO
 * PNG nhúng đúng kích thước entry/chunk/CRC/IDAT; SVG đúng
 * tập thẻ, không DOCTYPE/ENTITY/width-height gốc; manifest
 * khóa thứ tự khóa chữ cái, lang/dir, description, newline
 * cuối, không BOM; public đúng 7 tệp; layout shortcut/apple/
 * openGraph/appleWebApp khớp manifest)
 * -> Publishing (commit cục bộ cho parent; không merge/push/
 * login/POST/build, HO71 không đụng; worktree sparse riêng
 * vì quota đĩa không chứa nổi checkout đầy đủ).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu dạng
 * trần hợp lệ một phần (qua/thay/dung/ngay/cung/moi/chua/
 * dang/cua/noi/dau/thi/tai/loi/doi...) cần đối chiếu cụm
 * riêng từng lớp; thuoc là slug route đơn đoạn (/thuoc) nên
 * chưa khóa như âm tiết; thương hiệu "Viet HIS" và tên tổ
 * chức CJK ở dữ liệu DB chờ bệnh viện thật/parent quyết,
 * không sửa giả.
 */

// Lớp mới dot-3179: dạng trần trong corpus luôn thiếu dấu;
// viết đúng là định/dính, lọc, tính/tĩnh/tỉnh, chuỗi,
// mặt/mật/mất, bắt/bật/bất, lúc/lực, cắt, đích/dịch, tới/tối,
// kiến/kiện, mặc, biên/biến. Cụm vệ tinh là ngoại lệ đúng dấu.
const NEW_3179 = new Set(
  'dinh loc tinh chuoi mat bat luc cat dich toi kien mac bien'.split(' '),
);

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  return s
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    // Cụm vệ tinh viết đúng không dấu ở tinh, giữ nguyên.
    .replace(/vệ tinh/gi, ' ')
    // Chỉ slug gạch nối là identifier (/doi-mat-khau);
    // ghép gạch chéo tiếng Việt (bo/loc) vẫn bắt.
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
      const v = violationsIn(line, NEW_3179);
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
      const v = violationsIn(m[0], NEW_3179);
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
      const v = violationsIn(s, NEW_3179);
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

describe('dot3179 diacritics lớp mới dinh/loc/tinh/chuoi/mat/bat/luc/cat/dich/toi/kien/mac/bien', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/vệ tinh/route slug', () => {
    expect(
      violationsIn(
        'dinh loc tinh chuoi mat bat luc cat dich toi kien mac bien bo/loc',
        NEW_3179,
      ),
    ).toEqual([...NEW_3179]);
    expect(
      violationsIn(
        'định, dính, lọc, tính, tĩnh, tỉnh, chuỗi, mặt, mật, mất, bắt, bật, ' +
          'bất, lúc, lực, cắt, đích, dịch, tới, tối, kiến, kiện, mặc, biên, ' +
          'biến, hệ thống vệ tinh, /doi-mat-khau',
        NEW_3179,
      ),
    ).toEqual([]);
  });

  it('quét đủ docs: trên 80 tệp, trên 24000 dòng, 0 hit lớp mới', () => {
    const r = scanDocs();
    expect(r.files).toBeGreaterThan(80);
    expect(r.lines).toBeGreaterThan(24000);
    expect(r.hits).toEqual([]);
    // Cụm vệ tinh đúng dấu còn nguyên, không bị sửa giả.
    expect(r.corpus).toContain('hệ thống vệ tinh');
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

  it('286 lượt sửa comment còn nguyên, ngữ cảnh mơ hồ đúng nghĩa, route giữ nguyên', () => {
    const { corpus, commentCorpus } = scanSrc();
    // Ngữ cảnh mơ hồ đối chiếu tay từng cụm.
    expect(commentCorpus).toContain('selected mặc định');
    expect(commentCorpus).toContain('định danh strict');
    expect(commentCorpus).toContain('segment dính khoảng');
    expect(commentCorpus).not.toContain('segment định khoảng');
    expect(commentCorpus).toContain('danh tính');
    expect(commentCorpus).not.toContain('danh tĩnh');
    expect(commentCorpus).toContain('option tĩnh');
    expect(commentCorpus).toContain('Ma BHYT tỉnh');
    expect(commentCorpus).toContain('mật khau');
    expect(commentCorpus).toContain('Vắng mặt');
    expect(commentCorpus).toContain('biến mất');
    expect(commentCorpus).toContain('bắt buộc');
    expect(commentCorpus).toContain('bất ky');
    expect(commentCorpus).toContain('bật detailsReadonly');
    expect(commentCorpus).toContain('hiệu lực');
    expect(commentCorpus).not.toContain('hiệu lúc');
    expect(commentCorpus).toContain('lực + tag');
    expect(commentCorpus).toContain('dịch vu');
    expect(commentCorpus).toContain('Đích goc');
    expect(commentCorpus).toContain('tối da');
    expect(commentCorpus).toContain('tới 500');
    expect(commentCorpus).toContain('điều kiện');
    expect(commentCorpus).toContain('y kiến');
    expect(commentCorpus).toContain('kiến dong');
    expect(commentCorpus).not.toContain('y kiện');
    expect(commentCorpus).toContain('qua biên BFF');
    expect(commentCorpus).toContain('bất biến');
    // Mẫu từng dạng có dấu từ lượt sửa dot-3179.
    expect(commentCorpus).toContain('lọc lang');
    expect(commentCorpus).toContain('chuỗi trang');
    expect(commentCorpus).toContain('cắt tran');
    // Route/identifier không bị thêm dấu.
    expect(corpus).toContain('/doi-mat-khau');
    expect(corpus).not.toContain('/doi-mặt-khau');
    expect(corpus).not.toContain('/đổi-mat-khau');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3179), name).toEqual([]);
    }
  });
});

const PNG_DIMS: Record<string, number> = {
  'apple-touch-icon.png': 180,
  'icon-192.png': 192,
  'icon-512.png': 512,
  'icon-maskable-512.png': 512,
};

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

interface PngInfo {
  chunks: string[];
  width: number;
  height: number;
  raw: Buffer;
}

function parsePng(buf: Buffer, name: string): PngInfo {
  expect([...buf.subarray(0, 8)], name).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  const chunks: string[] = [];
  const idat: Buffer[] = [];
  let width = 0;
  let height = 0;
  let off = 8;
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    // CRC32 trên type+data khớp trường CRC của chunk.
    expect(crc32(buf.subarray(off + 4, off + 8 + len)), `${name} ${type} crc`).toBe(
      buf.readUInt32BE(off + 8 + len),
    );
    chunks.push(type);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
    }
    if (type === 'IDAT') idat.push(Buffer.from(data));
    off += 12 + len;
  }
  expect(off, name).toBe(buf.length);
  return { chunks, width, height, raw: inflateSync(Buffer.concat(idat)) };
}

function expectScanlines(info: PngInfo, name: string): void {
  const stride = 1 + info.width * 4;
  // IDAT giải nén đủ RGBA từng dòng, byte lọc hợp lệ 0-4.
  expect(info.raw.length, name).toBe(info.height * stride);
  for (let y = 0; y < info.height; y += 1) {
    expect(info.raw[y * stride], `${name} filter row ${y}`).toBeLessThanOrEqual(4);
  }
}

describe('dot3179 assets CRC/IDAT PNG, ICO nhúng, SVG, manifest/layout/public', () => {
  it('PNG CRC32 từng chunk đúng, IDAT giải nén đủ scanline RGBA', () => {
    for (const [name, dim] of Object.entries(PNG_DIMS)) {
      const info = parsePng(readFileSync(join(appRoot, 'public', name)), name);
      expect(info.chunks, name).toEqual(['IHDR', 'IDAT', 'IEND']);
      expect(info.width, name).toBe(dim);
      expect(info.height, name).toBe(dim);
      expectScanlines(info, name);
    }
  });

  it('favicon.ico: PNG nhúng đúng kích thước entry, chunk, CRC, IDAT', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.readUInt16LE(4)).toBe(4);
    [16, 32, 48, 64].forEach((size, i) => {
      const e = 6 + i * 16;
      const bytes = ico.readUInt32LE(e + 8);
      const offset = ico.readUInt32LE(e + 12);
      const info = parsePng(ico.subarray(offset, offset + bytes), `ico ${size}`);
      expect(info.chunks, `ico ${size}`).toEqual(['IHDR', 'IDAT', 'IEND']);
      expect(info.width, `ico ${size}`).toBe(size);
      expect(info.height, `ico ${size}`).toBe(size);
      expectScanlines(info, `ico ${size}`);
    });
  });

  it('icon.svg: đúng tập thẻ, không DOCTYPE/ENTITY/width-height gốc', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    expect(svg).not.toMatch(/<!DOCTYPE|<!ENTITY|&[A-Za-z]+;/);
    expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(svg).not.toMatch(/<svg[^>]*\b(width|height)=/);
    const tags = [...svg.matchAll(/<([A-Za-z]+)[\s>]/g)].map((m) => m[1]);
    expect(tags).toEqual(['svg', 'title', 'desc', 'rect', 'path']);
    expect(svg).toContain(
      '<desc id="desc">Dấu thập y tế màu trắng trên nền xanh ngọc, ' +
        'biểu tượng chung của hệ thống quản trị bệnh viện Viet HIS.</desc>',
    );
    expect(violationsIn(svg, NEW_3179)).toEqual([]);
  });

  it('manifest khóa thứ tự khóa/lang/dir/description/newline, không BOM', () => {
    const raw = readFileSync(join(appRoot, 'public/manifest.webmanifest'));
    expect(raw[0]).not.toBe(0xef);
    expect(raw[raw.length - 1]).toBe(0x0a);
    const manifest = JSON.parse(raw.toString('utf8')) as Record<string, unknown>;
    // Khóa xếp thứ tự chữ cái trong tệp, không xáo trộn khi sửa.
    expect(Object.keys(manifest)).toEqual([...Object.keys(manifest)].sort());
    expect(manifest.lang).toBe('vi-VN');
    expect(manifest.dir).toBe('ltr');
    expect(manifest.description).toBe(
      'Cổng Base HOSP: quản trị bệnh viện — tổ chức, khoa/phòng, nhân viên, ' +
        'vai trò/quyền, danh mục dùng chung.',
    );
  });

  it('public đúng 7 tệp assets, layout shortcut/apple/OG khớp manifest', () => {
    expect(readdirSync(join(appRoot, 'public')).sort()).toEqual([
      'apple-touch-icon.png',
      'favicon.ico',
      'icon-192.png',
      'icon-512.png',
      'icon-maskable-512.png',
      'icon.svg',
      'manifest.webmanifest',
    ]);
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(layout).toContain("shortcut: [{ url: '/icon.svg', type: 'image/svg+xml' }]");
    expect(layout).toContain(
      "{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }",
    );
    expect(layout).toContain("url: '/icon-512.png'");
    expect(layout).toContain("alt: 'Biểu tượng Viet HIS — Base HOSP'");
    expect(layout).toContain("title: 'Base HOSP'");
    expect(violationsIn(layout, NEW_3179)).toEqual([]);
  });
});
