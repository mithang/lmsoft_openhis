import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3212 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 3a0bfb8f5, tiếp dot-3205 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3205 quét lớp
 * rieng/luu/luoi/choi/sot/het/bam/thong/roi/tung/lam/lay/cay/
 * khang/keo/huy/hen/can/ton/toan/thoi/gan/tuy/mao; residual
 * ghi rõ comment còn âm tiết thiếu dấu dạng trần hợp lệ một
 * phần — quét lại tại base này: lớp gui/giu/rong/khop/ke/mo
 * còn 294 lượt trần trong comment src (gui 81 gồm 1 trích
 * legacy + 1 slug nguoi-gui, giu 70, rong 58, khop 46, ke 18
 * gồm 1 trích nhãn gốc, mo 22; scanner clean kiểu dot-3205
 * đếm gui 78 vì cụm "<=...->" nuốt 2 lượt, đối chiếu tay đủ
 * 81), chuỗi hiển thị 0, docs 0; CJK src+public 0, docs chỉ
 * còn từ khóa dữ liệu gốc ở ROUTE-INVENTORY; assets chưa khóa
 * luồng zlib/adler/phân bố byte lọc từng dòng quét PNG+ICO,
 * hình học thập SVG theo diện tích/bbox, img biểu tượng trang
 * chờ/đăng nhập trang trí đúng kích thước, chuỗi màu
 * SVG-manifest-layout-globals)
 * -> Review (senior tự approve lớp mới dot-3212: đối chiếu tay
 * từng ngữ cảnh vì rong/ke/mo đồng âm — rong là rỗng riêng
 * rộng rãi x2, ke là kể cả/kể hubUrl riêng kế hoạch x2/kế
 * thừa/nút kế/thống kê (sửa luôn "thông ke" dot-3205 gán sai
 * dấu thành thống kê) và trích "Thong ke loại kham" giữ
 * nguyên, mo là mở riêng mô tả x2/mơ hồ, gui là gửi trừ trích
 * legacy entity ghi "duy nhat trong lan nay, de gui nhiều
 * lan" giữ nguyên và slug nguoi-gui/danh-sach-mo là
 * route/identifier giữ nguyên, biến mo trong code không đụng;
 * không chạm identifier/key/route/logic, không chạm Shell.tsx)
 * -> Development (sửa 292 lượt lớp mới trong comment ở 26 tệp
 * src — gui 79, giu 70, rong 58, khop 46, ke 17, mo 22; cộng
 * 20 lượt đối tác cụm cố định: cả 11, rãi 2, tả 2, hoạch 2,
 * thừa 1, hồ 1, thống 1; diff chỉ comment kể cả comment cuối
 * dòng, strip-comment so HEAD trùng; cập nhật 5 mẫu cũ
 * dot3157/dot3192/dot3205 chứa gui/mo/rong trần nay đã có dấu; thêm khóa này)
 * -> Testing (targeted dot3212 + dot3205 + dot3199 + dot3192
 * + dot3185 + dot3179 + dot3171)
 * -> Review (docs/chuỗi/comment 0 hit lớp mới ngoài 2 trích
 * nguyên văn và slug; CJK src+public 0, docs chỉ còn từ khóa
 * dữ liệu gốc ở ROUTE-INVENTORY; PNG public zlib 78da, ICO
 * zlib 789c, adler32 khớp dữ liệu giải nén, độ dài giải nén
 * đúng h*(1+w*4), phân bố byte lọc khóa cứng từng tệp/entry;
 * thập SVG bbox 136..376 hai trục, tâm 256, diện tích 32000;
 * img /icon.svg ở loading/login/LoginForm alt rỗng trang trí,
 * width=height khớp class h/w; màu #0f766e chuỗi
 * SVG-manifest-layout-globals, nền #f8fafc manifest-globals)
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

// Lớp mới dot-3212: dạng trần trong comment corpus luôn thiếu
// dấu; viết đúng là gửi, giữ, rỗng/rộng, khớp, kể/kế/kê,
// mở/mô/mơ. Trích nguyên văn và slug là ngoại lệ hẹp.
const NEW_3212 = new Set('gui giu rong khop ke mo'.split(' '));

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  return s
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    // Trích nguyên văn dữ liệu/nhãn gốc, giữ không sửa giả.
    .replace(/"Thong ke loại\s+kham"/g, ' ')
    .replace(/"duy nhat trong lan nay, de gui/g, ' ')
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
      const v = violationsIn(line, NEW_3212);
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
      const v = violationsIn(m[0], NEW_3212);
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
      const v = violationsIn(s, NEW_3212);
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

describe('dot3212 diacritics lớp mới gui/giu/rong/khop/ke/mo', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/trích nguyên văn/slug', () => {
    expect(violationsIn('gui giu rong khop ke mo gui/form', NEW_3212)).toEqual([
      ...NEW_3212,
    ]);
    expect(
      violationsIn(
        'gửi, giữ, rỗng, rộng, khớp, kể, kế, kê, mở, mô, mơ, ' +
          '"Thong ke loại kham", "duy nhat trong lan nay, de gui nhiều lan", ' +
          'nguoi-gui, danh-sach-mo, bang-ke',
        NEW_3212,
      ),
    ).toEqual([]);
    // Ngoại lệ hẹp: bỏ trích thì vẫn bắt gui/ke.
    expect(violationsIn('de gui nhieu lan, thong ke loai kham', NEW_3212)).toEqual([
      'gui',
      'ke',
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

  it('292 lượt sửa comment còn nguyên, ngữ cảnh đồng âm đúng nghĩa, trích nguyên văn giữ nguyên', () => {
    const { corpus, commentCorpus } = scanSrc();
    // Ngữ cảnh đồng âm đối chiếu tay từng cụm.
    expect(commentCorpus).toContain('rộng rãi');
    expect(commentCorpus).toContain('option rỗng');
    expect(commentCorpus).toContain('Rỗng/thiếu');
    expect(commentCorpus).not.toContain('rỗng rãi');
    expect(commentCorpus).not.toContain('rộng/thiếu');
    expect(commentCorpus).toContain('kể cả');
    expect(commentCorpus).toContain('kể hubUrl');
    expect(commentCorpus).toContain('kế hoạch');
    expect(commentCorpus).toContain('kế thừa');
    expect(commentCorpus).toContain('nút kế');
    expect(commentCorpus).toContain('thống kê theo org');
    expect(commentCorpus).not.toContain('thông kê');
    expect(commentCorpus).not.toContain('kể hoạch');
    expect(commentCorpus).not.toContain('kế cả');
    expect(commentCorpus).toContain('mô tả/noi dung');
    expect(commentCorpus).toContain('mơ hồ');
    expect(commentCorpus).toContain('socket mở');
    expect(commentCorpus).toContain('Mở cua so ngay');
    expect(commentCorpus).not.toContain('mở tả');
    expect(commentCorpus).not.toContain('mô hồ');
    // Mẫu từng dạng có dấu từ lượt sửa dot-3212.
    expect(commentCorpus).toContain('người gửi');
    expect(commentCorpus).toContain('không gửi');
    expect(commentCorpus).toContain('gửi bằng token');
    expect(commentCorpus).toContain('giữ nguyên');
    expect(commentCorpus).toContain('Giữ nguyên thu tu');
    expect(commentCorpus).toContain('không khớp');
    expect(commentCorpus).toContain('khớp FindUser');
    expect(commentCorpus).toContain('không mở lai form');
    // Trích nguyên văn còn nguyên, không sửa giả.
    expect(commentCorpus).toContain('"Thong ke loại');
    expect(commentCorpus).toContain('"duy nhat trong lan nay, de gui');
    expect(commentCorpus).not.toContain('"Thống kê loại');
    expect(commentCorpus).not.toContain('de gửi\n  // nhiều lan');
    // Slug route/identifier và biến code giữ nguyên.
    expect(commentCorpus).toContain('org:nguoi-gui');
    expect(commentCorpus).toContain('danh-sach-mo');
    expect(corpus).toContain('const [, y, mo, d');
    expect(corpus).not.toContain('danh-sach-mở');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3212), name).toEqual([]);
    }
  });
});

function adler32(buf: Buffer): number {
  let a = 1;
  let b = 0;
  for (const byte of buf) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

interface PngStream {
  width: number;
  height: number;
  zlibHeader: string;
  filters: Record<number, number>;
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
  // Adler32 cuối luồng zlib khớp dữ liệu giải nén; độ dài đúng
  // mỗi dòng quét 1 byte lọc + width*4 byte RGBA.
  expect(stream.readUInt32BE(stream.length - 4), name).toBe(adler32(raw));
  expect(raw.length, name).toBe(height * (1 + width * 4));
  const filters: Record<number, number> = {};
  for (let y = 0; y < height; y += 1) {
    const f = raw[y * (1 + width * 4)];
    expect(f, `${name} dòng ${y}`).toBeLessThanOrEqual(4);
    filters[f] = (filters[f] ?? 0) + 1;
  }
  return { width, height, zlibHeader: stream.subarray(0, 2).toString('hex'), filters };
}

describe('dot3212 assets luồng zlib/adler/lọc PNG-ICO, hình học SVG, img trang trí, chuỗi màu', () => {
  it('PNG public: zlib 78da, adler khớp, phân bố byte lọc khóa cứng', () => {
    const expected: Record<string, [number, Record<number, number>]> = {
      'apple-touch-icon.png': [180, { 1: 4, 2: 153, 4: 23 }],
      'icon-192.png': [192, { 1: 30, 2: 129, 3: 6, 4: 27 }],
      'icon-512.png': [512, { 1: 81, 2: 397, 3: 7, 4: 27 }],
      'icon-maskable-512.png': [512, { 1: 4, 2: 483, 4: 25 }],
    };
    for (const [name, [size, filters]] of Object.entries(expected)) {
      const png = pngStream(readFileSync(join(appRoot, 'public', name)), name);
      expect([png.width, png.height], name).toEqual([size, size]);
      expect(png.zlibHeader, name).toBe('78da');
      expect(png.filters, name).toEqual(filters);
      // Tổng số dòng lọc bằng chiều cao, không dòng nào thiếu.
      expect(Object.values(filters).reduce((a, b) => a + b, 0), name).toBe(size);
    }
  });

  it('ICO entry PNG: zlib 789c, adler khớp, phân bố byte lọc khóa cứng', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.readUInt16LE(4)).toBe(4);
    const expected: Record<number, Record<number, number>> = {
      16: { 1: 3, 2: 3, 4: 10 },
      32: { 1: 4, 2: 8, 4: 20 },
      48: { 1: 8, 2: 16, 4: 24 },
      64: { 1: 11, 2: 28, 4: 25 },
    };
    for (let i = 0; i < 4; i += 1) {
      const entry = 6 + i * 16;
      const size = ico[entry];
      const byteSize = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      const png = pngStream(
        Buffer.from(ico.subarray(offset, offset + byteSize)),
        `ico-${size}`,
      );
      expect([png.width, png.height]).toEqual([size, size]);
      expect(png.zlibHeader).toBe('789c');
      expect(png.filters).toEqual(expected[size]);
    }
  });

  it('thập SVG: bbox 136..376 hai trục, tâm 256, diện tích 32000, bo góc 96', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    const rect = svg.match(/<rect width="(\d+)" height="(\d+)" rx="(\d+)" fill="(#[0-9a-f]+)"\/>/);
    expect(rect?.slice(1)).toEqual(['512', '512', '96', '#0f766e']);
    const path = svg.match(/<path fill="(#[0-9a-f]+)" d="([^"]+)"\/>/);
    expect(path?.[1]).toBe('#ffffff');
    expect(path?.[2]).toBe('M216 136h80v80h80v80h-80v80h-80v-80h-80v-80h80z');
    // Dựng đa giác thập từ path tương đối, kiểm bbox/diện tích.
    let x = 216;
    let y = 136;
    const points: [number, number][] = [[x, y]];
    for (const m of path![2].matchAll(/([hv])(-?\d+)/g)) {
      if (m[1] === 'h') x += Number(m[2]);
      else y += Number(m[2]);
      points.push([x, y]);
    }
    // z đóng thẳng về điểm đầu (216,136).
    expect([x, y]).toEqual([216, 216]);
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([136, 376]);
    expect([Math.min(...ys), Math.max(...ys)]).toEqual([136, 376]);
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBe(256);
    let twiceArea = 0;
    for (let i = 0; i < points.length; i += 1) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      twiceArea += x1 * y2 - x2 * y1;
    }
    expect(Math.abs(twiceArea) / 2).toBe(32000);
  });

  it('img /icon.svg trang chờ/đăng nhập: alt rỗng trang trí, width=height khớp class', () => {
    const expected: Record<string, [number, string]> = {
      'src/app/loading.tsx': [40, 'h-10 w-10'],
      'src/app/login/loading.tsx': [48, 'h-12 w-12'],
      'src/components/LoginForm.tsx': [48, 'h-12 w-12'],
    };
    for (const [rel, [size, cls]] of Object.entries(expected)) {
      const text = readFileSync(join(appRoot, rel), 'utf8');
      const imgs = [...text.matchAll(/<img src="\/icon\.svg"[^>]*\/>/g)];
      expect(imgs, rel).toHaveLength(1);
      expect(imgs[0][0], rel).toContain('alt=""');
      expect(imgs[0][0], rel).toContain(`width={${size}} height={${size}}`);
      expect(imgs[0][0], rel).toContain(cls);
      // Kích thước khai là bội 4px của class Tailwind h/w.
      expect(size / 4, rel).toBe(Number(cls.match(/h-(\d+)/)?.[1]));
    }
  });

  it('chuỗi màu nhất quán SVG-manifest-layout-globals, nền manifest-globals', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as { theme_color: string; background_color: string };
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    const globals = readFileSync(join(appRoot, 'src/app/globals.css'), 'utf8');
    expect(manifest.theme_color).toBe('#0f766e');
    expect(svg).toContain(`fill="${manifest.theme_color}"`);
    expect(layout).toContain(`themeColor: '${manifest.theme_color}'`);
    expect(globals).toContain(`outline: 2px solid ${manifest.theme_color}`);
    expect(manifest.background_color).toBe('#f8fafc');
    expect(globals).toContain(`background-color: ${manifest.background_color}`);
    expect(globals).toContain(`#ffffff, ${manifest.background_color}`);
  });
});
