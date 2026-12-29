import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3261 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 ca78b5a3d, tiếp dot-3254 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3254 quét lớp
 * la/nhu/ban/lan; residual ghi rõ comment còn âm tiết thiếu
 * dấu dạng trần hợp lệ một phần — quét lại tại base này:
 * lớp co/ma còn 268 lượt trần cần sửa trên dòng comment
 * src, chuỗi hiển thị 0, docs chỉ ma trận/co giãn/co theo
 * đúng chính tả, CJK src+public 0, docs chỉ từ khóa dữ
 * liệu gốc ở ROUTE-INVENTORY; assets chưa khóa cứng toàn
 * bộ object manifest, dãy chunk/IHDR từng PNG, từng entry
 * ICO kèm PNG nhúng, hình học rect/path SVG và coherence
 * lang/locale/applicationName/siteName/robots/theme
 * layout-manifest-SVG)
 * -> Review (senior tự approve lớp mới dot-3261: đối chiếu
 * tay từng ngữ cảnh vì cả hai đồng âm — co là có 87, cơ
 * sở 22, cố ý/cố định 9, cờ 5 (cờ x3/cờ truncated/cờ
 * fake), giữ có định danh không thành cố, có số không
 * thành cơ; ma là mã 123, mà 22 (mà quên/mà UI/mà ack/có
 * mặt mà...), giữ ma trận 20 đúng chính tả, mã BN/mã NFC/
 * mã khoa không thành mà, 2 trích nguyên văn legacy giữ
 * đúng gốc, identifier MA_BENH_CHÍNH/Ma-van không chạm;
 * không chạm identifier/key/route/logic, diff chỉ comment
 * đã chứng minh bằng cách gỡ comment hai phía khớp HEAD)
 * -> Development (sửa 268 lượt lớp mới trong comment ở 36
 * tệp src; thêm khóa này)
 * -> Testing (targeted dot3261 + dot3254 + dot3247 +
 * dot3240 + dot3233 + dot3220 + dot3212 + dot3205 +
 * dot3199 + dot3192)
 * -> Review (docs/chuỗi/comment 0 hit lớp mới ngoài ma
 * trận, co giãn/co theo và trích nguyên văn; CJK
 * src+public 0, docs chỉ còn từ khóa dữ liệu gốc ở
 * ROUTE-INVENTORY; manifest đúng 13 khóa, PNG chỉ
 * IHDR/IDAT/IEND với IHDR khóa cứng, ICO 4 entry PNG
 * nhúng khớp kích thước, SVG rect/path/fill khóa cứng,
 * layout lang vi + locale vi_VN + lang manifest vi-VN và
 * theme khớp manifest/SVG)
 * -> Publishing (commit cục bộ cho parent; không merge/
 * push/login/POST/build, HO71 không đụng).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu
 * dạng trần hợp lệ một phần (qua/thay/dung/ngay/cung/chu/
 * quan/nam/gom/thang/doc/che/giai/tu/va...) cần đối chiếu
 * cụm riêng từng lớp; thương hiệu "Viet HIS" và tên tổ
 * chức CJK ở dữ liệu DB chờ bệnh viện thật/parent quyết,
 * không sửa giả.
 */

// Lớp mới dot-3261: dạng trần trong comment corpus luôn
// thiếu dấu ngoài ma trận, co giãn/co theo đúng chính tả
// và trích nguyên văn; viết đúng là có/cơ/cố/cờ, mã/mà.
const NEW_3261 = new Set('co ma'.split(' '));

// Trích nguyên văn giữ đúng gốc: câu probe cũ trong
// OrgsClient và chữ trạng thái rỗng gốc trong visit-num,
// không phải nội dung hiển thị của portal.
const QUOTED_3261 = ['"1 co so/khong ma"', '"Chua co so liệu'];

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  for (const q of QUOTED_3261) s = s.split(q).join(' ');
  return s
    // Cụm đúng chính tả: không thiếu dấu, kể cả khi tách
    // dòng/chèn sao comment trong docs/comment.
    .replace(/ma([\s*]+)trận/gi, 'xong$1trận')
    .replace(/co([\s*]+)(giãn|theo)/gi, 'xong$1$2')
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    // Chỉ slug gạch nối/gạch dưới là identifier (Ma-van,
    // MA_BENH_CHÍNH); ghép gạch chéo vẫn bắt cả hai phía.
    .replace(/[A-Za-z0-9_]+(?:-[A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/[A-Za-z]+(?:_[A-Za-z0-9]+)+/g, ' ')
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
    const prose = raw
      .replace(/```[\s\S]*?```/g, (m) =>
        '\n'.repeat(m.split('\n').length - 1),
      )
      // Cụm đúng chính tả tách dòng vẫn hợp lệ.
      .replace(/ma(\s*\n\s*)trận/g, 'xong$1trận')
      .replace(/co(\s*\n\s*)(giãn|theo)/g, 'xong$1$2');
    prose.split('\n').forEach((line, i) => {
      lines += 1;
      if (CJK.test(line)) cjkLines.push(`${rel}:${i + 1} ${line.trim()}`);
      CJK.lastIndex = 0;
      const v = violationsIn(line, NEW_3261);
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
      const v = violationsIn(m[0], NEW_3261);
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
      const v = violationsIn(s, NEW_3261);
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

describe('dot3261 diacritics lớp mới co/ma', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/slug/identifier/ma trận/co giãn/trích nguyên văn', () => {
    expect(violationsIn('co ma ten/ma co so', NEW_3261)).toEqual([
      ...NEW_3261,
    ]);
    expect(
      violationsIn(
        'có, cơ sở, cố ý, cố định, cờ, mã, mà, ma trận, Ma trận, ' +
          'co giãn, thẻ co theo, chon-co-so, MA_BENH_CHÍNH, Ma-van',
        NEW_3261,
      ),
    ).toEqual([]);
    // Gạch chéo không phải slug: vẫn bắt cả hai phía.
    expect(violationsIn('tên/ma, co/ma', NEW_3261)).toEqual(['ma', 'co']);
    // Trích nguyên văn không tính hit nhưng vẫn còn trong corpus.
    expect(
      violationsIn('"1 co so/khong ma" và "Chua co so liệu', NEW_3261),
    ).toEqual([]);
  });

  it('quét đủ docs: trên 130 tệp, trên 24000 dòng, 0 hit lớp mới ngoài ma trận/co giãn/co theo', () => {
    const r = scanDocs();
    expect(r.files).toBeGreaterThan(130);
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
    for (const q of QUOTED_3261) expect(r.commentCorpus).toContain(q);
  }, 60000);

  it('268 lượt sửa comment còn nguyên, ngữ cảnh đồng âm đúng nghĩa', () => {
    const { commentCorpus } = scanSrc();
    // co là có/cơ/cố/cờ theo ngữ cảnh.
    expect(commentCorpus).toContain('không fallback cơ so khác');
    expect(commentCorpus).toContain('nội dung có the chưa thông');
    expect(commentCorpus).toContain('cờ x3/sqlx');
    expect(commentCorpus).toContain('cờ truncated có mặt');
    expect(commentCorpus).toContain('cờ fake');
    expect(commentCorpus).toContain('cố y kiểm');
    expect(commentCorpus).toContain('Cửa sổ cố định');
    // có định danh/có số không thành cố/cơ.
    expect(commentCorpus).toContain('khi có định danh');
    expect(commentCorpus).toContain('mà có so đều');
    expect(commentCorpus).not.toContain('cố định danh');
    expect(commentCorpus).not.toContain('có x3');
    expect(commentCorpus).not.toContain('có truncated');
    // ma là mã/mà, ma trận giữ nguyên.
    expect(commentCorpus).toContain('tên/mã đệm trắng');
    expect(commentCorpus).toContain('mã trang không khớp');
    expect(commentCorpus).toContain('Mã đầu chu');
    expect(commentCorpus).toContain('mã BN là qua');
    expect(commentCorpus).toContain('mà quen khai');
    expect(commentCorpus).toContain('mà UI bao connected');
    expect(commentCorpus).toContain('mà ack SUCCESS');
    expect(commentCorpus).toContain('có mặt mà sai định dạng');
    expect(commentCorpus).toContain('ma trận verify386');
    expect(commentCorpus).not.toContain('mà đệm');
    expect(commentCorpus).not.toContain('mã UI bao');
    expect(commentCorpus).not.toContain('mã trận');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3261), name).toEqual([]);
    }
  });
});

describe('dot3261 assets manifest/PNG/ICO/SVG/layout coherence', () => {
  it('manifest đúng 13 khóa, toàn bộ giá trị khóa cứng', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as Record<string, unknown>;
    expect(manifest).toEqual({
      background_color: '#f8fafc',
      categories: ['medical', 'productivity'],
      description:
        'Cổng Base HOSP: quản trị bệnh viện — tổ chức, khoa/phòng, nhân viên, vai trò/quyền, danh mục dùng chung.',
      dir: 'ltr',
      display: 'standalone',
      icons: [
        { purpose: 'any', sizes: 'any', src: '/icon.svg', type: 'image/svg+xml' },
        { purpose: 'any', sizes: '192x192', src: '/icon-192.png', type: 'image/png' },
        { purpose: 'any', sizes: '512x512', src: '/icon-512.png', type: 'image/png' },
        {
          purpose: 'maskable',
          sizes: '512x512',
          src: '/icon-maskable-512.png',
          type: 'image/png',
        },
      ],
      id: '/',
      lang: 'vi-VN',
      name: 'Base HOSP — Quản trị bệnh viện | Viet HIS',
      scope: '/',
      short_name: 'Base HOSP',
      start_url: '/',
      theme_color: '#0f766e',
    });
    // Mọi src icon trỏ tệp public thật.
    for (const icon of manifest.icons as { src: string }[]) {
      expect(existsSync(join(appRoot, 'public', icon.src.slice(1))), icon.src).toBe(true);
    }
  });

  it('PNG public: chỉ IHDR/IDAT/IEND, IHDR khóa cứng từng tệp', () => {
    const expected: Record<string, [number, number, number]> = {
      // tên tệp: [cạnh, byte IDAT, tổng byte]
      'apple-touch-icon.png': [180, 984, 1041],
      'icon-192.png': [192, 3617, 3674],
      'icon-512.png': [512, 10275, 10332],
      'icon-maskable-512.png': [512, 2428, 2485],
    };
    for (const [name, [side, idat, total]] of Object.entries(expected)) {
      const buf = readFileSync(join(appRoot, 'public', name));
      expect(buf.length, name).toBe(total);
      expect([...buf.subarray(0, 8)], name).toEqual([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      ]);
      const chunks: [string, number][] = [];
      let off = 8;
      while (off < buf.length) {
        const len = buf.readUInt32BE(off);
        chunks.push([buf.subarray(off + 4, off + 8).toString('ascii'), len]);
        off += 12 + len;
      }
      expect(off, name).toBe(buf.length);
      expect(chunks, name).toEqual([
        ['IHDR', 13],
        ['IDAT', idat],
        ['IEND', 0],
      ]);
      // IHDR: cạnh x cạnh, bit depth 8, color type 6 (RGBA),
      // compression/filter/interlace đều 0.
      expect(buf.readUInt32BE(16), name).toBe(side);
      expect(buf.readUInt32BE(20), name).toBe(side);
      expect([...buf.subarray(24, 29)], name).toEqual([8, 6, 0, 0, 0]);
    }
  });

  it('favicon.ico: header + 4 entry khóa cứng, PNG nhúng khớp kích thước khai', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.length).toBe(4065);
    expect(ico.readUInt16LE(0)).toBe(0); // reserved
    expect(ico.readUInt16LE(2)).toBe(1); // type icon
    expect(ico.readUInt16LE(4)).toBe(4); // count
    const entries: [number, number, number][] = [
      // [cạnh, byte PNG nhúng, offset]
      [16, 520, 70],
      [32, 933, 590],
      [48, 1190, 1523],
      [64, 1352, 2713],
    ];
    entries.forEach(([side, size, offset], i) => {
      const e = 6 + i * 16;
      expect(ico[e], `entry ${i} width`).toBe(side);
      expect(ico[e + 1], `entry ${i} height`).toBe(side);
      expect(ico[e + 2], `entry ${i} colorCount`).toBe(0);
      expect(ico[e + 3], `entry ${i} reserved`).toBe(0);
      expect(ico.readUInt16LE(e + 4), `entry ${i} planes`).toBe(0);
      expect(ico.readUInt16LE(e + 6), `entry ${i} bitCount`).toBe(32);
      expect(ico.readUInt32LE(e + 8), `entry ${i} size`).toBe(size);
      expect(ico.readUInt32LE(e + 12), `entry ${i} offset`).toBe(offset);
      // PNG nhúng: chữ ký + IHDR cạnh khớp entry, RGBA 8-bit.
      expect([...ico.subarray(offset, offset + 8)]).toEqual([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      ]);
      expect(ico.readUInt32BE(offset + 16)).toBe(side);
      expect(ico.readUInt32BE(offset + 20)).toBe(side);
      expect([...ico.subarray(offset + 24, offset + 29)]).toEqual([8, 6, 0, 0, 0]);
      // Entry nối tiếp nhau, entry cuối kết thúc đúng EOF.
      const next = i + 1 < entries.length ? entries[i + 1][2] : ico.length;
      expect(offset + size).toBe(next);
    });
  });

  it('SVG: viewBox/rect/path/fill khóa cứng, fill trùng theme manifest', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as Record<string, string>;
    expect(svg).toContain('viewBox="0 0 512 512"');
    expect(svg).toContain(
      `<rect width="512" height="512" rx="96" fill="${manifest.theme_color}"/>`,
    );
    expect(svg).toContain(
      '<path fill="#ffffff" d="M216 136h80v80h80v80h-80v80h-80v-80h-80v-80h80z"/>',
    );
    // Chỉ 2 màu: nền theme + thập trắng, không màu lạ.
    expect([...new Set(svg.match(/#[0-9a-f]{6}/g))].sort()).toEqual([
      '#0f766e',
      '#ffffff',
    ]);
  });

  it('layout: lang/locale/applicationName/siteName/robots/theme khớp manifest', () => {
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as Record<string, string>;
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    expect(layout).toContain('<html lang="vi">');
    expect(layout).toContain("locale: 'vi_VN'");
    expect(manifest.lang).toBe('vi-VN');
    expect(layout).toContain("applicationName: 'Viet HIS — Base HOSP'");
    expect(layout).toContain("siteName: 'Viet HIS — Base HOSP'");
    expect(layout).toContain("manifest: '/manifest.webmanifest'");
    expect(layout).toContain('robots: { index: false, follow: false }');
    expect(layout).toContain(`themeColor: '${manifest.theme_color}'`);
    expect(layout).toContain("colorScheme: 'light'");
    expect(manifest.background_color).toBe('#f8fafc');
    // alt OG/twitter trùng title SVG, shortcut trùng icon SVG.
    const title = svg.match(/<title id="title">([^<]+)<\/title>/)?.[1];
    expect(title).toBe('Biểu tượng Viet HIS — Base HOSP');
    expect(layout.split(`alt: '${title}'`)).toHaveLength(3);
    expect(layout).toContain("shortcut: [{ url: '/icon.svg', type: 'image/svg+xml' }]");
  });
});
