import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3137 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 257b68b74, tiếp dot-3134 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3134 quét lớp truoc/
 * tren/tuong/tong/nguyen/moc/tiem trên docs/chuỗi/comment và
 * pixel PNG, nhưng residual ghi rõ "tuoi" chưa vào lớp vì mơ
 * hồ tuổi/tươi; quét tần suất tại base này: docs 78 tệp
 * 23.827 dòng và chuỗi hiển thị src đã 0 hit các dạng trần
 * không hợp lệ day/lech/phia/khac/tuoi, comment src còn 223
 * lượt ở 31 tệp; assets chưa khóa CRC chunk PNG, trường thư
 * mục ICO, hình học SVG khai báo và nhất quán màu/tên giữa
 * manifest, layout, globals; không login/POST/build, HO71
 * không đụng) -> Review (senior tự approve lớp mới dot-3137
 * day/lech/phia/khac/tuoi: dạng trần không phải âm tiết hợp
 * lệ trong các cụm thực tế đây/đầy/đẩy, lệch, phía, khác,
 * tuổi/tươi; day và tuoi mơ hồ nên đối chiếu từng ngữ cảnh:
 * trước đây/o đây/vào đây/dưới đây là đây, trang đầy/đầy đủ/
 * đầy khóa là đầy, đã đẩy/đẩy qua hub/thông báo đẩy là đẩy,
 * cửa sổ tuổi ticket là tuổi, ticket luôn tươi là tươi;
 * identifier/key day của Intl (day: '2-digit', parts.day,
 * get('day')) không phải văn xuôi, giữ nguyên và khóa riêng)
 * -> Development (sửa 223 lượt thiếu dấu lớp mới trong
 * comment ở 31 tệp src, chỉ comment, không chạm chuỗi hiển
 * thị vốn đã sạch, identifier/key/route/logic; chạy lại
 * dot-3121 tại base này đỏ 13 hit docs mới dot-3130/3133:
 * sửa chen -> chèn 12 lượt ở docs dot-3133 và nối "ma trận"
 * bị ngắt dòng ở docs dot-3130; thêm khóa này) -> Testing
 * (targeted dot3137 + dot3134 + dot3121 + dot3115 + dot3109,
 * eslint tệp mới) -> Review (docs/chuỗi/comment 0
 * hit lớp mới, CJK src+public 0, docs chỉ còn từ khóa dữ
 * liệu gốc ở ROUTE-INVENTORY; CRC mọi chunk PNG/ICO đúng,
 * thư mục ICO chặt, SVG đúng hình học khai báo, manifest/
 * layout/globals nhất quán màu và tên, tương phản trắng
 * trên xanh ngọc 5,47:1 đạt WCAG AA) -> Publishing (commit
 * cục bộ cho parent; không merge/push/login/POST/build,
 * HO71 không đụng).
 *
 * Residual, không bịa: comment src còn nhiều âm tiết thiếu
 * dấu ngoài lớp dot-3137 (các dạng trần hợp lệ một phần như
 * cua/tai/nhu/thi/chu/lai cần đối chiếu cụm riêng từng lớp);
 * thương hiệu "Viet HIS" và tên tổ chức CJK ở dữ liệu DB chờ
 * parent/user quyết, không sửa giả.
 */

// Lớp mới dot-3137: viết đúng mang dấu đây/đầy/đẩy, lệch,
// phía, khác, tuổi/tươi; dạng trần không hợp lệ trong cụm.
const NEW_3137 = new Set('day lech phia khac tuoi'.split(' '));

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
      const v = violationsIn(line, NEW_3137);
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
    'đây': 0,
    'đầy': 0,
    'đẩy': 0,
    'lệch': 0,
    'phía': 0,
    'khác': 0,
    'tuổi': 0,
    'tươi': 0,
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
      const v = violationsIn(m[0], NEW_3137);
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
      const v = violationsIn(s, NEW_3137);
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

describe('dot3137 diacritics lớp mới day/lech/phia/khac/tuoi', () => {
  it('scanner bắt lớp mới, bỏ qua dạng có dấu/slug/camelCase', () => {
    expect(violationsIn('day lech phia khac tuoi', NEW_3137)).toEqual([
      'day',
      'lech',
      'phia',
      'khac',
      'tuoi',
    ]);
    expect(
      violationsIn(
        'trước đây trang đầy đã đẩy lệch phía khác tuổi tươi, ' +
          'ảnh `02-day-lech`, ticketFresh',
        NEW_3137,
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

  it('223 lượt sửa comment lớp mới còn nguyên theo từng dạng có dấu', () => {
    const { fixed } = scanSrc();
    expect(fixed['đây']).toBeGreaterThanOrEqual(68);
    expect(fixed['đầy']).toBeGreaterThanOrEqual(5);
    expect(fixed['đẩy']).toBeGreaterThanOrEqual(4);
    expect(fixed['lệch']).toBeGreaterThanOrEqual(64);
    expect(fixed['phía']).toBeGreaterThanOrEqual(35);
    expect(fixed['khác']).toBeGreaterThanOrEqual(43);
    expect(fixed['tuổi']).toBeGreaterThanOrEqual(3);
    expect(fixed['tươi']).toBeGreaterThanOrEqual(1);
  }, 60000);

  it('ngữ cảnh mơ hồ day/tuoi đúng nghĩa, identifier day giữ nguyên', () => {
    const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
    // tuoi: tuổi ticket (age) khác tươi (fresh, isNoticeHubTicketFresh).
    const realtime = read('src/lib/notice-realtime.ts');
    expect(realtime).toContain('cua so tuổi ticket phía client');
    expect(realtime).toContain('luon tươi trong cua so nay');
    expect(read('src/app/api/thong-bao/route.ts')).toContain('110s tuổi khi');
    // day: đầy/đẩy khác đây.
    expect(read('src/components/BaseCrudClient.tsx')).toContain('khi trang đầy');
    expect(read('src/components/NoticeSendForm.tsx')).toContain('da đẩy');
    expect(read('src/lib/notice.ts')).toContain('thong bao đẩy');
    // Identifier/key Intl không bị sửa thành văn xuôi.
    const { corpus } = scanSrc();
    expect(corpus.split("day: '2-digit'").length - 1).toBeGreaterThanOrEqual(4);
    expect(corpus).toContain('parts.day');
    expect(corpus).toContain("get('day')");
    expect(corpus).not.toContain("đây: '2-digit'");
  }, 60000);

  it('sửa docs dot-3130/3133 còn nguyên: ma trận nối dòng, chèn có dấu', () => {
    const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
    const pilot = read('docs/pilot-residual-production-dot3130.md');
    expect(pilot).toContain('không sửa ma trận');
    expect(pilot).not.toContain('không sửa ma\n');
    const zzfake = read('docs/zzfake-verify-readonly-dot3133.md');
    expect(zzfake.split('chèn').length - 1).toBeGreaterThanOrEqual(12);
    expect(zzfake).not.toMatch(/\bchen\b/);
  });

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3137), name).toEqual([]);
    }
  });
});

/** CRC32 (IEEE) cho chunk PNG: khóa tính toàn vẹn từng chunk. */
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function expectPngChunksValid(buf: Buffer, label: string): void {
  expect([...buf.subarray(0, 8)], label).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  let off = 8;
  const types: string[] = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const stored = buf.readUInt32BE(off + 8 + len);
    // CRC phủ type + data; sai CRC là file hỏng dù pixel còn đọc được.
    expect(crc32(buf.subarray(off + 4, off + 8 + len)), `${label} ${type}`).toBe(stored);
    types.push(type);
    off += 12 + len;
  }
  expect(off, label).toBe(buf.length); // không byte thừa sau IEND
  expect(types, label).toEqual(['IHDR', 'IDAT', 'IEND']);
}

function luminance(hex: string): number {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot3137 assets favicon/manifest/icon toàn vẹn và nhất quán', () => {
  it('CRC32 đúng mọi chunk của 4 PNG manifest/apple', () => {
    for (const name of [
      'icon-192.png',
      'icon-512.png',
      'icon-maskable-512.png',
      'apple-touch-icon.png',
    ]) {
      expectPngChunksValid(readFileSync(join(appRoot, 'public', name)), name);
    }
  });

  it('favicon.ico: thư mục chặt, offset liên tục, CRC PNG nhúng đúng', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.readUInt16LE(0)).toBe(0); // reserved
    expect(ico.readUInt16LE(2)).toBe(1); // type icon
    const count = ico.readUInt16LE(4);
    expect(count).toBe(4);
    let expectedOffset = 6 + count * 16;
    const sizes: number[] = [];
    for (let i = 0; i < count; i += 1) {
      const entry = 6 + i * 16;
      const size = ico[entry] === 0 ? 256 : ico[entry];
      expect(ico[entry + 1], `entry ${i} height`).toBe(ico[entry]);
      expect(ico[entry + 2], `entry ${i} colorCount`).toBe(0);
      expect(ico[entry + 3], `entry ${i} reserved`).toBe(0);
      expect(ico.readUInt16LE(entry + 4), `entry ${i} planes`).toBe(0);
      expect(ico.readUInt16LE(entry + 6), `entry ${i} bitCount`).toBe(32);
      const bytes = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      expect(offset, `entry ${i} offset`).toBe(expectedOffset);
      expectPngChunksValid(ico.subarray(offset, offset + bytes), `ico ${size}`);
      expectedOffset = offset + bytes;
      sizes.push(size);
    }
    expect(sizes).toEqual([16, 32, 48, 64]);
    expect(expectedOffset).toBe(ico.length); // không byte thừa cuối file
  });

  it('icon.svg: hình học khai báo đúng thập, aria trỏ id thật, chữ có dấu', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    expect(svg).toContain('viewBox="0 0 512 512"');
    expect(svg).not.toMatch(/href=|url\(|@import/); // không tham chiếu ngoài
    const rect = svg.match(/<rect[^>]*width="512"[^>]*height="512"[^>]*rx="(\d+)"[^>]*fill="(#[0-9a-f]{6})"\/>/);
    expect(rect).not.toBeNull();
    expect(Number(rect![1])).toBe(96); // bo góc 18,75% cạnh
    const path = svg.match(/<path fill="(#[0-9a-f]{6})" d="([^"]+)"\/>/);
    expect(path).not.toBeNull();
    expect(path![1]).toBe('#ffffff');
    // Tọa độ thập suy từ path: bbox 136..376 cả hai trục, tay
    // thập rộng 80, tâm 256 — khớp bbox pixel PNG dot-3134.
    const nums = (path![2].match(/-?\d+/g) ?? []).map(Number);
    expect(path![2]).toBe('M216 136h80v80h80v80h-80v80h-80v-80h-80v-80h80z');
    expect(nums).toContain(136);
    expect(216 + 80).toBe(296);
    expect(136 + 80 + 80 + 80).toBe(376);
    const labelledBy = svg.match(/aria-labelledby="([^"]+)"/)![1].split(' ');
    for (const id of labelledBy) expect(svg).toContain(`id="${id}"`);
    const title = svg.match(/<title id="title">([^<]+)<\/title>/)![1];
    const desc = svg.match(/<desc id="desc">([^<]+)<\/desc>/)![1];
    expect(title).toContain('Biểu tượng');
    expect(desc).toContain('Dấu thập y tế');
    expect(violationsIn(`${title} ${desc}`, NEW_3137)).toEqual([]);
  });

  it('manifest/layout/globals nhất quán tên, màu, ngôn ngữ; không asset mồ côi', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as {
      name: string;
      short_name: string;
      description: string;
      lang: string;
      dir: string;
      display: string;
      scope: string;
      start_url: string;
      theme_color: string;
      background_color: string;
      categories: string[];
      icons: Array<{ src: string; sizes: string; type: string; purpose: string }>;
    };
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    const globals = readFileSync(join(appRoot, 'src/app/globals.css'), 'utf8');
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');

    expect(layout).toContain(`title: '${manifest.name}'`);
    expect(layout).toContain(manifest.description);
    expect(manifest.name.startsWith(manifest.short_name)).toBe(true);
    expect(manifest.lang).toBe('vi-VN');
    expect(layout).toContain('lang="vi"');
    expect(layout).toContain("locale: 'vi_VN'");
    expect(manifest.dir).toBe('ltr');
    expect(manifest.display).toBe('standalone');
    expect(manifest.scope).toBe('/');
    expect(manifest.start_url).toBe('/');
    expect(manifest.categories).toEqual(['medical', 'productivity']);

    // Một màu chủ đạo duy nhất xuyên manifest, viewport, SVG,
    // viền focus; nền manifest trùng nền body trong globals.
    expect(layout).toContain(`themeColor: '${manifest.theme_color}'`);
    expect(svg).toContain(`fill="${manifest.theme_color}"`);
    expect(globals).toContain(`outline: 2px solid ${manifest.theme_color}`);
    expect(globals).toContain(`background-color: ${manifest.background_color}`);

    // Tương phản tính thật: trắng trên xanh ngọc đạt AA cho
    // chữ thường (khớp ghi chú 5,47:1 ở layout), xanh ngọc
    // trên nền sáng cũng đạt AA.
    expect(contrast('#ffffff', manifest.theme_color)).toBeGreaterThan(4.5);
    expect(contrast('#ffffff', manifest.theme_color)).toBeCloseTo(5.47, 1);
    expect(contrast(manifest.theme_color, manifest.background_color)).toBeGreaterThan(4.5);

    // Mọi asset public đều được manifest hoặc layout tham
    // chiếu, và mọi tham chiếu đều trỏ file thật.
    const referenced = new Set<string>();
    for (const icon of manifest.icons) referenced.add(icon.src.replace(/^\//, ''));
    for (const m of layout.matchAll(/url: '\/([^']+)'/g)) referenced.add(m[1]);
    expect(layout).toContain("manifest: '/manifest.webmanifest'");
    referenced.add('manifest.webmanifest');
    expect([...referenced].sort()).toEqual(readdirSync(join(appRoot, 'public')).sort());
    for (const name of referenced) {
      expect(existsSync(join(appRoot, 'public', name)), name).toBe(true);
    }
    expect(manifest.icons.map((i) => `${i.src} ${i.sizes} ${i.purpose}`)).toEqual([
      '/icon.svg any any',
      '/icon-192.png 192x192 any',
      '/icon-512.png 512x512 any',
      '/icon-maskable-512.png 512x512 maskable',
    ]);
  });
});
