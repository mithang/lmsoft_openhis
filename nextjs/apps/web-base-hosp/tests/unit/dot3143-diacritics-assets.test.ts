import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3143 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 93aa8826c, tiếp dot-3137 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3137 quét lớp day/
 * lech/phia/khac/tuoi và CRC/ICO/SVG/manifest; quét tần suất
 * tại base này: chuỗi hiển thị src đã 0 hit lớp mới duoc/
 * nhung/nguoi/benh/vien, comment src còn 120 lượt ở 18 tệp,
 * docs chỉ còn mẫu sai có chủ đích trong báo cáo slice cũ;
 * assets chưa có id manifest tường minh, chưa khai
 * appleWebApp/thẻ chia sẻ, chưa khóa trường IHDR và dòng
 * quét IDAT; không login/POST/build, HO71 không đụng)
 * -> Review (senior tự approve lớp mới dot-3143 duoc/nhung/
 * nguoi/benh/vien: dạng trần không phải âm tiết hợp lệ trong
 * các cụm thực tế được, nhưng, người, bệnh; vien mơ hồ nên
 * đối chiếu từng ngữ cảnh: nhân/thành/ứng viên là viên,
 * thư/toàn viện là viện, vĩnh viễn là viễn; ví dụ dữ liệu
 * gốc trích nguyên văn "Quan tri vien", "Benh vien
 * Newtouch HIS", "Toan vien" giữ nguyên và khóa riêng, slug
 * nguoi-dung/nhan-vien/thu-vien không phải văn xuôi)
 * -> Development (sửa 120 lượt thiếu dấu lớp mới trong
 * comment ở 18 tệp src, chỉ comment, không chạm chuỗi hiển
 * thị vốn đã sạch, identifier/key/route/logic; chạy lại
 * dot-3121 tại base này đỏ 3 hit chen ở docs dot-3135/3138
 * và tập khóa manifest: sửa chen -> chèn 3 lượt, cập nhật
 * tập khóa dot-3121 thêm id; manifest bổ
 * sung id "/" tường minh để danh tính PWA ổn định; layout
 * bổ sung appleWebApp + thẻ chia sẻ cùng tên/mô tả/biểu
 * tượng có dấu; thêm khóa này) -> Testing (targeted
 * dot3143 + dot3137 + dot3134 + dot3121 + dot3115, eslint
 * tệp mới) -> Review (docs/chuỗi/comment 0 hit lớp mới
 * ngoài ví dụ trích nguyên văn đã khóa, CJK src+public 0,
 * docs chỉ còn từ khóa dữ liệu gốc ở ROUTE-INVENTORY; IHDR
 * 4 PNG + PNG nhúng ICO đúng trường, IDAT giải nén đúng
 * kích thước dòng quét, manifest id trùng scope/start_url,
 * appleWebApp/thẻ chia sẻ nhất quán manifest) -> Publishing
 * (commit cục bộ cho parent; không merge/push/login/POST/
 * build, HO71 không đụng).
 *
 * Residual, không bịa: comment src còn nhiều âm tiết thiếu
 * dấu ngoài lớp dot-3143 (khong 373 lượt và các dạng trần
 * hợp lệ một phần như cua/tai/nhu/thi/chu/lai cần đối chiếu
 * cụm riêng từng lớp); thương hiệu "Viet HIS" và tên tổ
 * chức CJK ở dữ liệu DB chờ parent/user quyết, không sửa
 * giả.
 */

// Lớp mới dot-3143: viết đúng mang dấu được, nhưng, người,
// bệnh, viên/viện/viễn; dạng trần không hợp lệ trong cụm.
const NEW_3143 = new Set('duoc nhung nguoi benh vien'.split(' '));

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  return s
    // Ví dụ dữ liệu gốc/mẫu sai trích nguyên văn, khóa riêng
    // ở test dưới; không phải văn xuôi của portal.
    .replace(/"Quan tri\s+vien"/g, ' ')
    .replace(/'Quan tri vien'/g, ' ')
    .replace(/Name:"Benh vien Newtouch HIS"/g, ' ')
    .replace(/"Toan vien"/g, ' ')
    .replace(/"benh nhan chua duoc kham"/g, ' ')
    .replace(/loi, benh, nhan, vien, muc, loai, nhom,/g, ' ')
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
      const v = violationsIn(line, NEW_3143);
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
  fixed: Record<string, number>;
  cjkHits: string[];
  corpus: string;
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
  const fixed: Record<string, number> = {
    'được': 0,
    'nhưng': 0,
    'người': 0,
    'bệnh': 0,
    'viên': 0,
    'viện': 0,
    'viễn': 0,
  };
  let strings = 0;
  let comments = 0;
  let corpus = '';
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
      const v = violationsIn(m[0], NEW_3143);
      if (v.length > 0) {
        const line = raw.slice(0, m.index).split('\n').length;
        commentHits.push(`${rel}:${line} [${v.join(',')}] ${m[0].trim().slice(0, 100)}`);
      }
      for (const key of Object.keys(fixed)) {
        fixed[key] += m[0].toLowerCase().split(key).length - 1;
      }
    }
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    const check = (s: string, index: number) => {
      strings += 1;
      const v = violationsIn(s, NEW_3143);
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
    fixed,
    cjkHits,
    corpus,
  };
  return cachedSrc;
}

describe('dot3143 diacritics lớp mới duoc/nhung/nguoi/benh/vien', () => {
  it('scanner bắt lớp mới, bỏ qua dạng có dấu/slug/ví dụ trích', () => {
    expect(violationsIn('duoc nhung nguoi benh vien', NEW_3143)).toEqual([
      'duoc',
      'nhung',
      'nguoi',
      'benh',
      'vien',
    ]);
    expect(
      violationsIn(
        'được nhưng người bệnh nhân viên thư viện vĩnh viễn, ' +
          'route /to-chuc/nguoi-dung, "Quan tri vien"',
        NEW_3143,
      ),
    ).toEqual([]);
  });

  it('quét đủ docs: trên 70 tệp, trên 22000 dòng, 0 hit lớp mới', () => {
    const r = scanDocs();
    expect(r.files).toBeGreaterThan(70);
    expect(r.lines).toBeGreaterThan(22000);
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

  it('120 lượt sửa comment lớp mới còn nguyên theo từng dạng có dấu', () => {
    const { fixed } = scanSrc();
    expect(fixed['được']).toBeGreaterThanOrEqual(36);
    expect(fixed['nhưng']).toBeGreaterThanOrEqual(19);
    expect(fixed['người']).toBeGreaterThanOrEqual(47);
    expect(fixed['bệnh']).toBeGreaterThanOrEqual(5);
    expect(fixed['viên']).toBeGreaterThanOrEqual(9);
    expect(fixed['viện']).toBeGreaterThanOrEqual(2);
    expect(fixed['viễn']).toBeGreaterThanOrEqual(2);
  }, 60000);

  it('ngữ cảnh mơ hồ vien đúng nghĩa, ví dụ gốc trích nguyên văn', () => {
    const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
    // vien: viên (nhân/thành/ứng) khác viện (thư/toàn) khác
    // viễn (vĩnh viễn).
    const crud = read('src/components/BaseCrudClient.tsx');
    expect(crud).toContain('nhan viên');
    expect(crud).toContain('thu viện chung');
    expect(read('src/lib/legacy-route-redirects.ts')).toContain('ung viên');
    expect(read('src/lib/notice.ts')).toContain('vinh viễn');
    expect(read('src/lib/notice.ts')).toContain('toan viện');
    expect(read('src/lib/notice.ts')).toContain('thanh viên');
    // Ví dụ dữ liệu gốc không bị sửa giả thành văn xuôi.
    expect(read('src/lib/dynamic-menu.ts')).toContain('"Quan tri vien"');
    expect(read('src/lib/manage-api.ts')).toContain(
      'Name:"Benh vien Newtouch HIS"',
    );
    expect(read('src/lib/notice.ts')).toContain('"Toan vien"');
    // Slug/route giữ nguyên, không bị thêm dấu.
    const { corpus } = scanSrc();
    expect(corpus).toContain('/to-chuc/nguoi-dung');
    expect(corpus).toContain('/to-chuc/nhan-vien');
    expect(corpus).not.toContain('/to-chuc/người-dung');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3143), name).toEqual([]);
    }
  });
});

interface Ihdr {
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
  compression: number;
  filter: number;
  interlace: number;
  idat: Buffer;
}

function parsePng(buf: Buffer, label: string): Ihdr {
  expect([...buf.subarray(0, 8)], label).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  let off = 8;
  let ihdr: Ihdr | null = null;
  const idatParts: Buffer[] = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      expect(len, label).toBe(13);
      ihdr = {
        width: data.readUInt32BE(0),
        height: data.readUInt32BE(4),
        bitDepth: data[8],
        colorType: data[9],
        compression: data[10],
        filter: data[11],
        interlace: data[12],
        idat: Buffer.alloc(0),
      };
    } else if (type === 'IDAT') {
      idatParts.push(Buffer.from(data));
    }
    off += 12 + len;
  }
  expect(ihdr, label).not.toBeNull();
  ihdr!.idat = Buffer.concat(idatParts);
  return ihdr!;
}

function expectScanlinesValid(ihdr: Ihdr, label: string): void {
  // RGBA 8 bit: mỗi dòng quét 1 byte lọc + width*4 byte pixel;
  // IDAT là một luồng zlib giải nén đúng kích thước đó, byte
  // lọc mỗi dòng thuộc 0..4 theo chuẩn PNG.
  expect(ihdr.bitDepth, label).toBe(8);
  expect(ihdr.colorType, label).toBe(6);
  expect(ihdr.compression, label).toBe(0);
  expect(ihdr.filter, label).toBe(0);
  expect(ihdr.interlace, label).toBe(0);
  const raw = inflateSync(ihdr.idat);
  const stride = 1 + ihdr.width * 4;
  expect(raw.length, label).toBe(ihdr.height * stride);
  for (let y = 0; y < ihdr.height; y += 1) {
    expect(raw[y * stride], `${label} dòng ${y}`).toBeLessThanOrEqual(4);
  }
}

describe('dot3143 assets favicon/manifest/icon IHDR, IDAT, danh tính', () => {
  it('IHDR + dòng quét IDAT đúng cho 4 PNG manifest/apple', () => {
    const expected: Record<string, number> = {
      'icon-192.png': 192,
      'icon-512.png': 512,
      'icon-maskable-512.png': 512,
      'apple-touch-icon.png': 180,
    };
    for (const [name, size] of Object.entries(expected)) {
      const ihdr = parsePng(readFileSync(join(appRoot, 'public', name)), name);
      expect(ihdr.width, name).toBe(size);
      expect(ihdr.height, name).toBe(size);
      expectScanlinesValid(ihdr, name);
    }
  });

  it('favicon.ico: IHDR PNG nhúng khớp kích thước thư mục khai báo', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    const count = ico.readUInt16LE(4);
    expect(count).toBe(4);
    for (let i = 0; i < count; i += 1) {
      const entry = 6 + i * 16;
      const size = ico[entry] === 0 ? 256 : ico[entry];
      const bytes = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      const ihdr = parsePng(ico.subarray(offset, offset + bytes), `ico ${size}`);
      expect(ihdr.width).toBe(size);
      expect(ihdr.height).toBe(size);
      expectScanlinesValid(ihdr, `ico ${size}`);
    }
  });

  it('manifest id tường minh trùng scope/start_url, khóa sắp xếp', () => {
    const raw = readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8');
    const manifest = JSON.parse(raw) as Record<string, unknown>;
    expect(manifest.id).toBe('/');
    expect(manifest.id).toBe(manifest.scope);
    expect(manifest.id).toBe(manifest.start_url);
    // Khóa cấp một sắp xếp bảng chữ cái để diff asset ổn định.
    const keys = Object.keys(manifest);
    expect(keys).toEqual([...keys].sort());
    expect(raw.endsWith('\n')).toBe(true);
    expect(violationsIn(String(manifest.name), NEW_3143)).toEqual([]);
    expect(violationsIn(String(manifest.description), NEW_3143)).toEqual([]);
  });

  it('layout appleWebApp/thẻ chia sẻ nhất quán manifest, chữ có dấu', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as { name: string; short_name: string; description: string };
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');

    expect(layout).toContain('appleWebApp: {');
    expect(layout).toContain('capable: true');
    expect(layout).toContain(`title: '${manifest.short_name}'`);
    expect(layout).toContain("statusBarStyle: 'default'");

    expect(layout).toContain('twitter: {');
    expect(layout).toContain("card: 'summary'");
    expect(layout).toContain(`title: '${manifest.name}'`);
    expect(layout).toContain(manifest.description);
    expect(layout).toContain("url: '/icon-512.png'");
    expect(layout).toContain("alt: 'Biểu tượng Viet HIS — Base HOSP'");
    // Không khai tên miền/tài khoản chia sẻ chưa được duyệt.
    expect(layout).not.toMatch(/twitter:[\s\S]*?(site|creator):/);
    expect(existsSync(join(appRoot, 'public/icon-512.png'))).toBe(true);
    expect(violationsIn(layout, NEW_3143)).toEqual([]);
  });
});
