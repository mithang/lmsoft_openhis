import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3151 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 d9570ea55, tiếp dot-3143 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3143 quét lớp duoc/
 * nhung/nguoi/benh/vien và IHDR/IDAT/manifest id/appleWebApp;
 * residual dot-3143 ghi rõ khong còn 373 lượt comment — quét
 * lại tại base này: khong/Khong/KHONG còn 387 lượt, toàn bộ
 * trong comment src ở 36 tệp, chuỗi hiển thị 0, docs chỉ còn
 * mã ZZFAKE-...-KHONG-TON-TAI là identifier; assets chưa khóa
 * alpha/vùng an toàn maskable và chưa khai colorScheme)
 * -> Review (senior tự approve lớp mới dot-3151 khong: dạng
 * trần không phải âm tiết hợp lệ, viết đúng luôn là không/
 * Không/KHÔNG nên sửa cơ học trong comment là an toàn; hai
 * ví dụ dữ liệu gốc trích nguyên văn "1 co so/khong ma" và
 * "Thuoc su dung khong han che" giữ nguyên, khóa riêng; mã
 * ZZFAKE KHONG-TON-TAI là identifier, không thêm dấu)
 * -> Development (sửa 385 lượt khong/Khong/KHONG trong
 * comment ở 36 tệp src, chỉ comment, không chạm chuỗi hiển
 * thị/identifier/key/route/logic — diff đối chiếu từng dòng
 * chỉ khác đúng phép thay này; layout bổ sung viewport
 * colorScheme sáng vì giao diện chỉ có nền sáng, nhất quán
 * background_color manifest; thêm khóa này) -> Testing
 * (targeted dot3151 + dot3143 + dot3137 + dot3134 + dot3121,
 * eslint tệp mới) -> Review (docs/chuỗi/comment 0 hit lớp
 * mới ngoài ví dụ trích/mã ZZFAKE đã khóa, CJK src+public 0,
 * docs chỉ còn từ khóa dữ liệu gốc ở ROUTE-INVENTORY;
 * maskable/apple alpha đầy, thập trắng maskable nằm trong
 * vùng an toàn tròn 80%, icon any trong suốt ở góc, ICO
 * kích thước tăng dần, colorScheme khớp manifest/globals)
 * -> Publishing (commit cục bộ cho parent; không merge/push/
 * login/POST/build, HO71 không đụng).
 *
 * Residual, không bịa: comment src còn nhiều âm tiết thiếu
 * dấu ngoài lớp dot-3151 (dạng trần hợp lệ một phần như
 * cua/tai/nhu/thi/chu/lai cần đối chiếu cụm riêng từng lớp);
 * thương hiệu "Viet HIS" và tên tổ chức CJK ở dữ liệu DB chờ
 * parent/user quyết, không sửa giả.
 */

// Lớp mới dot-3151: viết đúng mang dấu không/Không/KHÔNG;
// dạng trần khong không phải âm tiết hợp lệ.
const NEW_3151 = new Set(['khong']);

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  return s
    // Ví dụ dữ liệu gốc trích nguyên văn, khóa riêng ở test
    // dưới; không phải văn xuôi của portal.
    .replace(/"1 co so\/khong ma"/g, ' ')
    .replace(/"Thuoc su dung khong han che"/g, ' ')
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
      const v = violationsIn(line, NEW_3151);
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
  khongDau: number;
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
  let strings = 0;
  let comments = 0;
  let khongDau = 0;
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
      const v = violationsIn(m[0], NEW_3151);
      if (v.length > 0) {
        const line = raw.slice(0, m.index).split('\n').length;
        commentHits.push(`${rel}:${line} [${v.join(',')}] ${m[0].trim().slice(0, 100)}`);
      }
      khongDau += m[0].match(/\b(?:không|Không|KHÔNG)\b/g)?.length ?? 0;
    }
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    const check = (s: string, index: number) => {
      strings += 1;
      const v = violationsIn(s, NEW_3151);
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
    khongDau,
    cjkHits,
    corpus,
  };
  return cachedSrc;
}

describe('dot3151 diacritics lớp mới khong', () => {
  it('scanner bắt lớp mới, bỏ qua dạng có dấu/mã ZZFAKE/ví dụ trích', () => {
    expect(violationsIn('khong Khong KHONG', NEW_3151)).toEqual(['khong']);
    expect(
      violationsIn(
        'không Không KHÔNG, mã `ZZFAKE-PILOT3066-KHONG-TON-TAI`, ' +
          'đường /du-lieu/ZZFAKE-PILOT3052-KHONG-TON-TAI, ' +
          '"1 co so/khong ma", "Thuoc su dung khong han che"',
        NEW_3151,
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

  it('385 lượt sửa comment còn nguyên, ví dụ gốc trích nguyên văn', () => {
    const { khongDau, corpus } = scanSrc();
    // Tại base d9570ea55 comment có 3685 lượt không/Không/KHÔNG;
    // sửa 385 lượt lớp mới đưa tổng lên trên 4070.
    expect(khongDau).toBeGreaterThanOrEqual(4070);
    const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
    expect(read('src/app/api/hosp/notice/route.ts')).toContain(
      'Không fallback userId',
    );
    expect(read('src/app/page.tsx')).toContain('KHÔNG link/nút gia');
    // Ví dụ dữ liệu gốc không bị sửa giả thành văn xuôi.
    expect(read('src/components/OrgsClient.tsx')).toContain('"1 co so/khong ma"');
    expect(read('src/lib/antibiotic-type.ts')).toContain(
      '"Thuoc su dung khong han che"',
    );
    expect(corpus).not.toContain('khong fallback');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3151), name).toEqual([]);
    }
  });
});

interface PngPixels {
  width: number;
  height: number;
  rgba: Uint8Array;
}

function decodePng(buf: Buffer, label: string): PngPixels {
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
      expect(data[8], label).toBe(8); // bitDepth
      expect(data[9], label).toBe(6); // colorType RGBA
    } else if (type === 'IDAT') {
      idatParts.push(Buffer.from(data));
    }
    off += 12 + len;
  }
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
  return { width, height, rgba };
}

function pixel(png: PngPixels, x: number, y: number): number[] {
  const i = (y * png.width + x) * 4;
  return [png.rgba[i], png.rgba[i + 1], png.rgba[i + 2], png.rgba[i + 3]];
}

describe('dot3151 assets alpha, vùng an toàn, ICO, colorScheme', () => {
  it('maskable/apple alpha đầy; thập trắng maskable trong vùng an toàn 80%', () => {
    for (const name of ['icon-maskable-512.png', 'apple-touch-icon.png']) {
      const png = decodePng(readFileSync(join(appRoot, 'public', name)), name);
      let notOpaque = 0;
      for (let i = 3; i < png.rgba.length; i += 4) {
        if (png.rgba[i] !== 255) notOpaque += 1;
      }
      expect(notOpaque, name).toBe(0);
    }
    const maskable = decodePng(
      readFileSync(join(appRoot, 'public/icon-maskable-512.png')),
      'maskable',
    );
    // Vùng an toàn maskable: hình tròn tâm giữa, bán kính 40%
    // cạnh; mọi pixel thập trắng phải nằm trong đó để mặt nạ
    // tròn/vuông bo góc của hệ điều hành không cắt mất thập.
    const center = (maskable.width - 1) / 2;
    const radius = maskable.width * 0.4;
    let white = 0;
    let maxDist = 0;
    for (let y = 0; y < maskable.height; y += 1) {
      for (let x = 0; x < maskable.width; x += 1) {
        const [r, g, b] = pixel(maskable, x, y);
        if (r === 255 && g === 255 && b === 255) {
          white += 1;
          maxDist = Math.max(maxDist, Math.hypot(x - center, y - center));
        }
      }
    }
    expect(white).toBeGreaterThan(20000);
    expect(maxDist).toBeLessThanOrEqual(radius);
    // Tâm thập trắng, góc nền xanh ngọc theme #0f766e.
    expect(pixel(maskable, 256, 256)).toEqual([255, 255, 255, 255]);
    expect(pixel(maskable, 0, 0)).toEqual([15, 118, 110, 255]);
  });

  it('icon any 192/512 trong suốt ở góc bo, tâm thập trắng', () => {
    for (const name of ['icon-192.png', 'icon-512.png']) {
      const png = decodePng(readFileSync(join(appRoot, 'public', name)), name);
      expect(pixel(png, 0, 0)[3], name).toBe(0);
      expect(pixel(png, png.width - 1, 0)[3], name).toBe(0);
      expect(pixel(png, 0, png.height - 1)[3], name).toBe(0);
      expect(pixel(png, png.width - 1, png.height - 1)[3], name).toBe(0);
      const mid = Math.floor(png.width / 2);
      expect(pixel(png, mid, mid), name).toEqual([255, 255, 255, 255]);
    }
  });

  it('favicon.ico: kích thước tăng dần 16/32/48/64, tâm thập trắng', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    const count = ico.readUInt16LE(4);
    const sizes: number[] = [];
    for (let i = 0; i < count; i += 1) {
      const entry = 6 + i * 16;
      const size = ico[entry] === 0 ? 256 : ico[entry];
      expect(ico[entry + 1], `entry ${i} cao`).toBe(ico[entry]);
      sizes.push(size);
      const bytes = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      const png = decodePng(ico.subarray(offset, offset + bytes), `ico ${size}`);
      expect(png.width).toBe(size);
      const mid = Math.floor(size / 2);
      expect(pixel(png, mid, mid), `ico ${size} tâm`).toEqual([255, 255, 255, 255]);
    }
    expect(sizes).toEqual([16, 32, 48, 64]);
  });

  it('viewport colorScheme sáng nhất quán manifest/globals, không khóa zoom', () => {
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as { background_color: string; theme_color: string };
    const globals = readFileSync(join(appRoot, 'src/app/globals.css'), 'utf8');

    expect(layout).toContain("colorScheme: 'light'");
    expect(layout).toContain(`themeColor: '${manifest.theme_color}'`);
    expect(layout).not.toMatch(/maximumScale\s*:/);
    expect(layout).not.toMatch(/userScalable\s*:/);
    // Nền sáng slate-50 của body trùng background_color manifest.
    expect(manifest.background_color).toBe('#f8fafc');
    expect(globals).toContain('bg-slate-50');
    expect(violationsIn(layout, NEW_3151)).toEqual([]);
    expect(existsSync(join(appRoot, 'public/icon-maskable-512.png'))).toBe(true);
  });
});
