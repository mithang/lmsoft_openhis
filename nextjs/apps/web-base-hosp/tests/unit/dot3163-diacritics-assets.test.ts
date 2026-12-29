import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3163 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 73ccf4323, tiếp dot-3157 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3157 quét lớp
 * lieu/quyen/duoi/nhieu/cuoi/giua/tiep/biet/xuong/nghiep/som/
 * tot/tuan/truong; residual ghi rõ comment còn âm tiết thiếu
 * dấu dạng trần hợp lệ một phần — quét lại tại base này: lớp
 * âm tiết trần không phải âm tiết hợp lệ hien/phien/thieu/
 * chuan/chon/dieu/chuyen/luon/kieu/xuyen/quyet còn 301 lượt
 * trong comment src ở 39 tệp, gồm 33 lượt ghép dấu gạch chéo
 * kiểu thieu/ma, dieu khien, hien/an mà scanner cũ bỏ qua như
 * slug; chuỗi hiển thị 0, docs 0; CJK src+public 0, docs chỉ
 * còn từ khóa dữ liệu gốc ở ROUTE-INVENTORY; assets chưa khóa
 * danh tính SHA-256/kích thước tệp, thống kê bảng màu pixel
 * và hash PNG nhúng trong ICO)
 * -> Review (senior tự approve lớp mới dot-3163: dạng trần
 * không phải âm tiết hợp lệ, viết đúng luôn mang dấu nên sửa
 * trong comment là an toàn; ngữ cảnh mơ hồ đối chiếu tay:
 * hien thi là hiển thị (39 lượt, kể cả nối dòng và TEXT HIEN
 * THI viết hoa), còn lại hiện/hiện tại; route /chon-co-so,
 * /gioi-thieu và slug gạch nối là identifier giữ nguyên,
 * nhưng ghép gạch chéo tiếng Việt thì sửa thật; không chạm
 * identifier/key/route/logic) -> Development (sửa 301 lượt
 * trong comment ở 39 tệp src — hien 128, phien 32, thieu 42,
 * chuan 18, chon 20, dieu 24, chuyen 10, luon 8, kieu 13,
 * xuyen 3, quyet 3; diff 272 dòng đối chiếu đảo ngược khớp
 * đúng phép thay này, chỉ comment; thêm khóa này)
 * -> Testing (targeted dot3163 + dot3157 + dot3151, eslint
 * tệp mới) -> Review (docs/chuỗi/comment 0 hit lớp mới ngoài
 * route identifier, scanner nay bắt cả ghép gạch chéo; CJK
 * src+public 0, docs chỉ còn từ khóa dữ liệu gốc ở
 * ROUTE-INVENTORY; 7 tệp public khóa SHA-256 + kích thước,
 * bảng màu PNG trội xanh ngọc/trắng thập nhất quán, PNG
 * nhúng ICO khóa hash, manifest không khóa treo tham chiếu
 * tệp không tồn tại, tương phản theme đạt WCAG AA)
 * -> Publishing (commit cục bộ cho parent; không merge/push/
 * login/POST/build, HO71 không đụng).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu
 * dạng trần hợp lệ (qua/thay/dung/ngay/cung/moi/chua/dang/
 * phai/noi/dau/thi/tai...) cần đối chiếu cụm riêng từng lớp;
 * thương hiệu "Viet HIS" và tên tổ chức CJK ở dữ liệu DB chờ
 * bệnh viện thật/parent quyết, không sửa giả.
 */

// Lớp mới dot-3163: dạng trần không phải âm tiết hợp lệ;
// viết đúng luôn là hiện/hiển, phiên, thiếu, chuẩn, chọn,
// điều, chuyển, luôn, kiểu, xuyên, quyết.
const NEW_3163 = new Set(
  'hien phien thieu chuan chon dieu chuyen luon kieu xuyen quyet'.split(' '),
);

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  return s
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    // Chỉ slug gạch nối là identifier (/chon-co-so, /gioi-thieu);
    // ghép gạch chéo tiếng Việt (thieu/ma, dieu khien) vẫn bắt.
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
      const v = violationsIn(line, NEW_3163);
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
      const v = violationsIn(m[0], NEW_3163);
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
      const v = violationsIn(s, NEW_3163);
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

describe('dot3163 diacritics lớp mới hien/phien/thieu/chuan/chon/dieu/chuyen/luon/kieu/xuyen/quyet', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/route slug', () => {
    expect(
      violationsIn(
        'hien phien thieu chuan chon dieu chuyen luon kieu xuyen quyet thieu/ma dieu khien',
        NEW_3163,
      ),
    ).toEqual([...NEW_3163]);
    expect(
      violationsIn(
        'hiển thị, hiện tại, phiên, thiếu, chuẩn, chọn, điều, chuyển, luôn, ' +
          'kiểu, xuyên, quyết, đường /chon-co-so, /gioi-thieu',
        NEW_3163,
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

  it('301 lượt sửa comment còn nguyên, ngữ cảnh hien đúng nghĩa, route giữ nguyên', () => {
    const { corpus, commentCorpus } = scanSrc();
    // Ngữ cảnh mơ hồ đối chiếu tay: hiển thị, còn lại hiện.
    expect(commentCorpus).toContain('dang hiển thi');
    expect(commentCorpus).toContain('TEXT HIỂN THI');
    expect(commentCorpus).not.toContain('TEXT Hien');
    expect(commentCorpus).toContain('hiện tai');
    expect(commentCorpus).toContain('Hiện ten/ma');
    expect(commentCorpus).not.toContain('hiển tai');
    // Mẫu từng dạng có dấu từ lượt sửa dot-3163.
    expect(commentCorpus).toContain('phiên cookie');
    expect(commentCorpus).toContain('Thiếu top');
    expect(commentCorpus).toContain('chuẩn hoa');
    expect(commentCorpus).toContain('tuy chọn');
    expect(commentCorpus).toContain('điều kien');
    expect(commentCorpus).toContain('Chuyển co so');
    expect(commentCorpus).toContain('luôn hiện');
    expect(commentCorpus).toContain('sai kiểu');
    expect(commentCorpus).toContain('xuyên chunk');
    expect(commentCorpus).toContain('quyết dinh');
    // Ghép gạch chéo tiếng Việt sửa thật, không nấp sau slug.
    expect(commentCorpus).toContain('thiếu/ma hong');
    expect(commentCorpus).toContain('hiện/an sai');
    expect(commentCorpus).toContain('bidi/điều khiển');
    expect(commentCorpus).toContain('chọn/chuyển co so');
    // Route/identifier không bị thêm dấu.
    expect(corpus).toContain('/chon-co-so');
    expect(corpus).toContain('/gioi-thieu');
    expect(corpus).not.toContain('/chọn-co-so');
    expect(corpus).not.toContain('/giới-thiếu');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3163), name).toEqual([]);
    }
  });
});

function sha256(buf: Buffer): string {
  return createHash('sha256').update(buf).digest('hex');
}

interface PngStats {
  width: number;
  height: number;
  distinct: number;
  teal: number;
  white: number;
  transparent: number;
  semi: number;
  opaque: number;
}

function pngStats(buf: Buffer, label: string): PngStats {
  expect([...buf.subarray(0, 8)], label).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  let off = 8;
  let width = 0;
  let height = 0;
  const idatParts: Buffer[] = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
    } else if (type === 'IDAT') {
      idatParts.push(Buffer.from(data));
    }
    off += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idatParts));
  const stride = 1 + width * 4;
  const colors = new Set<number>();
  let teal = 0;
  let white = 0;
  let transparent = 0;
  let semi = 0;
  let opaque = 0;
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
    for (let x = 0; x < width; x += 1) {
      const i = x * 4;
      const [r, g, b, alpha] = [row[i], row[i + 1], row[i + 2], row[i + 3]];
      colors.add(((r << 24) | (g << 16) | (b << 8) | alpha) >>> 0);
      if (r === 15 && g === 118 && b === 110 && alpha === 255) teal += 1;
      if (r === 255 && g === 255 && b === 255 && alpha === 255) white += 1;
      if (alpha === 0) transparent += 1;
      else if (alpha === 255) opaque += 1;
      else semi += 1;
    }
    prev = row;
  }
  return { width, height, distinct: colors.size, teal, white, transparent, semi, opaque };
}

// Danh tính assets tại base 73ccf4323: đổi bất kỳ tệp public
// nào cũng phải cập nhật khóa này một cách có ý thức.
const PUBLIC_IDENTITY: Record<string, { size: number; sha256: string }> = {
  'apple-touch-icon.png': {
    size: 1041,
    sha256: 'e57fec10456deb7a2bca9be4e5e295787009b27daa6e1f6cd07d09bc08045db6',
  },
  'favicon.ico': {
    size: 4065,
    sha256: '487c6ec6911ecac9df94ac1a08856a25b906fc0fe20faee4c7b2ccad5d99eb9d',
  },
  'icon-192.png': {
    size: 3674,
    sha256: '175aec0447663e56484bb929f87503f7d2f8f49e46127f73eeda92fcc23db9a2',
  },
  'icon-512.png': {
    size: 10332,
    sha256: '33f0eaafa9fe105e786e18d3e948779c6f6de7de024a8539ba49758d33f7785d',
  },
  'icon-maskable-512.png': {
    size: 2485,
    sha256: 'cacbb78eb8d508f6dfa7d8a1b418d8313ac44086a07a8e857b8eaa528b653ca2',
  },
  'icon.svg': {
    size: 654,
    sha256: 'fbde4b09e987f9ce04351e38608f9ce2b49d0e2c32a8990bbd4fd6a5a1148b19',
  },
  'manifest.webmanifest': {
    size: 1145,
    sha256: '006fd595de970a5e91780bea8cedfb767d3df3add5e6a889de28550ccb60e55b',
  },
};

const PNG_NAMES = [
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png',
];

describe('dot3163 assets danh tính, bảng màu, ICO, manifest/layout', () => {
  it('public đúng 7 tệp, khóa SHA-256 và kích thước từng tệp', () => {
    const names = readdirSync(join(appRoot, 'public')).sort();
    expect(names).toEqual(Object.keys(PUBLIC_IDENTITY).sort());
    for (const name of names) {
      const path = join(appRoot, 'public', name);
      expect(statSync(path).size, name).toBe(PUBLIC_IDENTITY[name].size);
      expect(sha256(readFileSync(path)), name).toBe(PUBLIC_IDENTITY[name].sha256);
    }
  });

  it('bảng màu PNG: xanh ngọc trội, thập trắng nhất quán, bán trong suốt chỉ ở bo góc', () => {
    const stats = new Map(
      PNG_NAMES.map((name) => [
        name,
        pngStats(readFileSync(join(appRoot, 'public', name)), name),
      ]),
    );
    for (const [name, s] of stats) {
      const total = s.width * s.height;
      // Màu trội là xanh ngọc theme #0f766e trên 80% diện tích,
      // thập trắng 10-12%, bảng màu khử răng cưa có giới hạn.
      expect(s.teal / total, name).toBeGreaterThan(0.8);
      expect(s.white / total, name).toBeGreaterThan(0.1);
      expect(s.white / total, name).toBeLessThan(0.12);
      expect(s.distinct, name).toBeLessThan(250);
      expect(s.semi / total, name).toBeLessThan(0.02);
    }
    // Maskable và icon-512 cùng thập trắng từng pixel đếm được,
    // chỉ khác nền bo góc trong suốt so với nền đầy.
    expect(stats.get('icon-maskable-512.png')?.white).toBe(
      stats.get('icon-512.png')?.white,
    );
    expect(stats.get('icon-maskable-512.png')?.transparent).toBe(0);
    expect(stats.get('apple-touch-icon.png')?.transparent).toBe(0);
    expect(stats.get('icon-192.png')?.transparent).toBeGreaterThan(0);
    expect(stats.get('icon-512.png')?.transparent).toBeGreaterThan(0);
  });

  it('favicon.ico: khóa SHA-256 từng PNG nhúng 16/32/48/64', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.readUInt16LE(0)).toBe(0); // reserved
    expect(ico.readUInt16LE(2)).toBe(1); // type icon
    const count = ico.readUInt16LE(4);
    expect(count).toBe(4);
    const expected: Record<number, string> = {
      16: 'fb3e763de8c30299787a2c4593b6c56a3095662d598153002fec1554e137679d',
      32: '24106a7998fec8e8587895f39004bac908567faf4dac5901ed82ca61816de97b',
      48: '4193d8e7dc642decfe8e188f7a37eac1ff36a23a722d2dd32f3bd5bee76dc237',
      64: 'ac952a0ebc08acb749d10538ebb1161f495ef6aa5a8ee9f649d2c5b73008fbc5',
    };
    for (let i = 0; i < count; i += 1) {
      const entry = 6 + i * 16;
      const size = ico[entry] === 0 ? 256 : ico[entry];
      const bytes = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      expect(sha256(ico.subarray(offset, offset + bytes)), `${size}`).toBe(
        expected[size],
      );
      const s = pngStats(ico.subarray(offset, offset + bytes), `ico ${size}`);
      expect(s.width).toBe(size);
      expect(s.height).toBe(size);
      expect(s.teal).toBeGreaterThan(s.white);
    }
  });

  it('manifest không khóa treo, tương phản theme đạt WCAG AA, layout nhất quán', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as Record<string, unknown> & {
      theme_color: string;
      background_color: string;
      lang: string;
      dir: string;
      icons: { src: string }[];
    };
    // Không khai screenshots/shortcuts/related_applications trỏ
    // tới tệp/ứng dụng chưa tồn tại trong portal đầu tiên.
    for (const key of ['screenshots', 'shortcuts', 'related_applications']) {
      expect(manifest, key).not.toHaveProperty(key);
    }
    expect(manifest.lang).toBe('vi-VN');
    expect(manifest.dir).toBe('ltr');
    expect(manifest.icons.map((i) => i.src)).toEqual([
      '/icon.svg',
      '/icon-192.png',
      '/icon-512.png',
      '/icon-maskable-512.png',
    ]);
    const luminance = (hex: string): number => {
      const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const lin = rgb.map((c) =>
        c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
      );
      return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
    };
    const contrast = (a: string, b: string): number => {
      const [la, lb] = [luminance(a), luminance(b)];
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    };
    // Trắng thập trên xanh ngọc và xanh ngọc trên nền sáng đều
    // trên ngưỡng AA 4.5:1 cho văn bản thường.
    expect(contrast('#ffffff', manifest.theme_color)).toBeGreaterThan(4.5);
    expect(contrast(manifest.theme_color, manifest.background_color)).toBeGreaterThan(4.5);

    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(layout).toContain("applicationName: 'Viet HIS — Base HOSP'");
    expect(layout).toContain("locale: 'vi_VN'");
    expect(layout).toContain("card: 'summary'");
    expect(layout).toContain('<html lang="vi">');
    expect(violationsIn(layout, NEW_3163)).toEqual([]);
  });
});
