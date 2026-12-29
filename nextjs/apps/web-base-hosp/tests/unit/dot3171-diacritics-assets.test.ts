import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3171 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 e39095e47, tiếp dot-3163 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3163 quét lớp
 * hien/phien/thieu/chuan/chon/dieu/chuyen/luon/kieu/xuyen/
 * quyet; residual ghi rõ comment còn âm tiết thiếu dấu dạng
 * trần hợp lệ một phần — quét lại tại base này: lớp âm tiết
 * trần không phải âm tiết hợp lệ phai/duong/khoan/thuong/
 * khien/khoang/thuc/hieu/chieu/buoc/chinh/hinh còn 226 lượt
 * trong comment src ở 28 tệp, gồm 1 lượt ghép gạch nối
 * không-phai-password mà scanner slug cũ bỏ qua; chuỗi hiển
 * thị 0, docs 0; CJK src+public 0, docs chỉ còn từ khóa dữ
 * liệu gốc ở ROUTE-INVENTORY; assets chưa khóa danh mục
 * chunk PNG/metadata ẩn, thư mục ICO từng trường, cấu trúc
 * SVG an toàn và nhất quán màu theme manifest/layout/CSS)
 * -> Review (senior tự approve lớp mới dot-3171: dạng trần
 * không phải âm tiết hợp lệ, viết đúng luôn mang dấu nên sửa
 * trong comment là an toàn; ngữ cảnh mơ hồ đối chiếu tay:
 * tương duong là tương đương, còn lại đường; chinh thuc là
 * chính thức, xac/trung thuc là thực; dao chieu là chiều,
 * doi chieu là chiếu; bat buoc là buộc kể cả nối dòng, còn
 * lại bước; route /khu-benh, /benh-nhan và slug gạch nối là
 * identifier giữ nguyên, nhưng ghép gạch nối tiếng Việt thì
 * sửa thật; không chạm identifier/key/route/logic)
 * -> Development (sửa 226 lượt trong comment ở 28 tệp src —
 * phai 50, duong 42, khoan 27, thuong 16, khien 14, khoang
 * 13, thuc 13, hieu 13, chieu 12, buoc 10, chinh 10, hinh 6;
 * diff 206 dòng chỉ comment; cập nhật 2 mẫu cũ dot3157/
 * dot3163 chứa khoang/khien trần nay đã có dấu; thêm khóa này)
 * -> Testing (targeted dot3171 + dot3163 + dot3157)
 * -> Review (docs/chuỗi/comment 0 hit lớp mới ngoài route
 * identifier; CJK src+public 0, docs chỉ còn từ khóa dữ
 * liệu gốc ở ROUTE-INVENTORY; PNG chỉ IHDR/IDAT/IEND không
 * chunk văn bản/metadata ẩn, IHDR RGBA 8-bit không interlace;
 * ICO thư mục 16/32/48/64 planes/bitcount/offset liên tục
 * khớp kích thước tệp; SVG không script/href ngoài, hình học
 * thập + vùng bo góc khóa cứng; manifest khóa đúng tập khóa,
 * icons/categories/display/scope và màu theme trùng layout,
 * SVG và viền focus CSS)
 * -> Publishing (commit cục bộ cho parent; không merge/push/
 * login/POST/build, HO71 không đụng; worktree sparse riêng
 * vì quota đĩa không chứa nổi checkout đầy đủ).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu
 * dạng trần hợp lệ (qua/thay/dung/ngay/cung/moi/chua/dang/
 * cua/noi/dau/thi/tai...) cần đối chiếu cụm riêng từng lớp;
 * thương hiệu "Viet HIS" và tên tổ chức CJK ở dữ liệu DB chờ
 * bệnh viện thật/parent quyết, không sửa giả.
 */

// Lớp mới dot-3171: dạng trần không phải âm tiết hợp lệ;
// viết đúng luôn là phải, đường/đương, khoản, thường, khiển,
// khoảng, thực/thức, hiệu, chiếu/chiều, bước/buộc, chính, hình.
const NEW_3171 = new Set(
  'phai duong khoan thuong khien khoang thuc hieu chieu buoc chinh hinh'.split(
    ' ',
  ),
);

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  return s
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    // Chỉ slug gạch nối là identifier (/khu-benh, /benh-nhan);
    // ghép gạch chéo tiếng Việt (hoa/thuong) vẫn bắt.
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
      const v = violationsIn(line, NEW_3171);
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
      const v = violationsIn(m[0], NEW_3171);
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
      const v = violationsIn(s, NEW_3171);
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

describe('dot3171 diacritics lớp mới phai/duong/khoan/thuong/khien/khoang/thuc/hieu/chieu/buoc/chinh/hinh', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/route slug', () => {
    expect(
      violationsIn(
        'phai duong khoan thuong khien khoang thuc hieu chieu buoc chinh hinh hoa/thuong',
        NEW_3171,
      ),
    ).toEqual([...NEW_3171]);
    expect(
      violationsIn(
        'phải, đường, tương đương, khoản, thường, khiển, khoảng, thực, thức, ' +
          'hiệu, chiếu, chiều, bước, buộc, chính, hình, /khu-benh, /benh-nhan',
        NEW_3171,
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

  it('226 lượt sửa comment còn nguyên, ngữ cảnh mơ hồ đúng nghĩa, route giữ nguyên', () => {
    const { corpus, commentCorpus } = scanSrc();
    // Ngữ cảnh mơ hồ đối chiếu tay từng cụm.
    expect(commentCorpus).toContain('không phải đường chính thức');
    expect(commentCorpus).toContain('tương đương ngu nghia');
    expect(commentCorpus).not.toContain('tương đường');
    expect(commentCorpus).toContain('xác thực');
    expect(commentCorpus).toContain('trung thực');
    expect(commentCorpus).not.toContain('chính thực');
    expect(commentCorpus).toContain('dao chiều text');
    expect(commentCorpus).toContain('đối chiếu');
    expect(commentCorpus).toContain('bắt buộc');
    expect(commentCorpus).toContain('buộc se 502');
    expect(commentCorpus).toContain('wizard 2 bước');
    // Mẫu từng dạng có dấu từ lượt sửa dot-3171.
    expect(commentCorpus).toContain('tài khoản đang');
    expect(commentCorpus).toContain('hoa/thường');
    expect(commentCorpus).toContain('điều khiển');
    expect(commentCorpus).toContain('khoảng trắng');
    expect(commentCorpus).toContain('Hiệu lực');
    expect(commentCorpus).toContain('cấu hình');
    // Ghép gạch nối tiếng Việt sửa thật, không nấp sau slug.
    expect(commentCorpus).toContain('không-phải-password');
    // Route/identifier không bị thêm dấu.
    expect(corpus).toContain('/khu-benh');
    expect(corpus).toContain('/benh-nhan');
    expect(corpus).not.toContain('/khu-bệnh');
    expect(corpus).not.toContain('/bệnh-nhan');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3171), name).toEqual([]);
    }
  });
});

const PNG_DIMS: Record<string, number> = {
  'apple-touch-icon.png': 180,
  'icon-192.png': 192,
  'icon-512.png': 512,
  'icon-maskable-512.png': 512,
};

describe('dot3171 assets chunk PNG, thư mục ICO, SVG, manifest/layout/CSS', () => {
  it('PNG chỉ IHDR/IDAT/IEND, không chunk văn bản/metadata ẩn, IHDR RGBA 8-bit', () => {
    for (const [name, dim] of Object.entries(PNG_DIMS)) {
      const buf = readFileSync(join(appRoot, 'public', name));
      expect([...buf.subarray(0, 8)], name).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
      const chunks: string[] = [];
      let off = 8;
      while (off < buf.length) {
        const len = buf.readUInt32BE(off);
        const type = buf.toString('ascii', off + 4, off + 8);
        chunks.push(type);
        if (type === 'IHDR') {
          const d = buf.subarray(off + 8, off + 8 + len);
          expect(d.readUInt32BE(0), name).toBe(dim);
          expect(d.readUInt32BE(4), name).toBe(dim);
          // bitDepth 8, colorType 6 (RGBA), nén/lọc/interlace 0.
          expect([...d.subarray(8, 13)], name).toEqual([8, 6, 0, 0, 0]);
        }
        off += 12 + len;
      }
      // Không tEXt/iTXt/zTXt/eXIf/gAMA...: không metadata ẩn,
      // không CJK nấp trong chunk, tệp kết thúc đúng IEND.
      expect(chunks, name).toEqual(['IHDR', 'IDAT', 'IEND']);
      expect(off, name).toBe(buf.length);
    }
  });

  it('favicon.ico: thư mục 16/32/48/64, planes/bitcount/offset liên tục khớp tệp', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.readUInt16LE(0)).toBe(0); // reserved
    expect(ico.readUInt16LE(2)).toBe(1); // type icon
    expect(ico.readUInt16LE(4)).toBe(4);
    const sizes = [16, 32, 48, 64];
    let expectedOffset = 6 + 4 * 16;
    sizes.forEach((size, i) => {
      const e = 6 + i * 16;
      expect(ico[e], `${size} width`).toBe(size);
      expect(ico[e + 1], `${size} height`).toBe(size);
      expect(ico[e + 2], `${size} colorCount`).toBe(0);
      expect(ico[e + 3], `${size} reserved`).toBe(0);
      expect(ico.readUInt16LE(e + 4), `${size} planes`).toBe(0);
      expect(ico.readUInt16LE(e + 6), `${size} bitCount`).toBe(32);
      const bytes = ico.readUInt32LE(e + 8);
      const offset = ico.readUInt32LE(e + 12);
      // PNG nhúng xếp liên tục, không khe hở/chồng lấn/thừa đuôi.
      expect(offset, `${size} offset`).toBe(expectedOffset);
      expect(
        [...ico.subarray(offset, offset + 8)],
        `${size} png magic`,
      ).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
      expectedOffset = offset + bytes;
    });
    expect(expectedOffset).toBe(ico.length);
    expect(statSync(join(appRoot, 'public/favicon.ico')).size).toBe(ico.length);
  });

  it('icon.svg: không script/href ngoài, hình học thập và chữ có dấu khóa cứng', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    expect(svg).not.toMatch(/<script|href=|xlink|url\(|@import/i);
    expect(svg).toContain('viewBox="0 0 512 512"');
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-labelledby="title desc"');
    expect(svg).toContain('<title id="title">Biểu tượng Viet HIS — Base HOSP</title>');
    expect(svg).toContain('Dấu thập y tế màu trắng trên nền xanh ngọc');
    // Nền bo góc + thập trắng đúng hình học vùng an toàn maskable.
    expect(svg).toContain('<rect width="512" height="512" rx="96" fill="#0f766e"/>');
    expect(svg).toContain(
      '<path fill="#ffffff" d="M216 136h80v80h80v80h-80v80h-80v-80h-80v-80h80z"/>',
    );
    expect(violationsIn(svg, NEW_3171)).toEqual([]);
  });

  it('manifest khóa đúng tập khóa/icons, màu theme trùng layout/SVG/CSS', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as Record<string, unknown> & {
      theme_color: string;
      background_color: string;
      icons: Record<string, string>[];
    };
    expect(Object.keys(manifest).sort()).toEqual([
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
    expect(manifest.categories).toEqual(['medical', 'productivity']);
    expect(manifest.display).toBe('standalone');
    expect(manifest.id).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.start_url).toBe('/');
    expect(manifest.name).toBe('Base HOSP — Quản trị bệnh viện | Viet HIS');
    expect(manifest.short_name).toBe('Base HOSP');
    expect(manifest.description).toContain('quản trị bệnh viện');
    expect(manifest.icons).toEqual([
      { purpose: 'any', sizes: 'any', src: '/icon.svg', type: 'image/svg+xml' },
      { purpose: 'any', sizes: '192x192', src: '/icon-192.png', type: 'image/png' },
      { purpose: 'any', sizes: '512x512', src: '/icon-512.png', type: 'image/png' },
      {
        purpose: 'maskable',
        sizes: '512x512',
        src: '/icon-maskable-512.png',
        type: 'image/png',
      },
    ]);
    // Mọi icon khai trong manifest đều có tệp thật trong public.
    const publicNames = new Set(readdirSync(join(appRoot, 'public')));
    for (const icon of manifest.icons) {
      expect(publicNames.has(icon.src.replace(/^\//, '')), icon.src).toBe(true);
    }
    expect(manifest.theme_color).toBe('#0f766e');
    expect(manifest.background_color).toBe('#f8fafc');

    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(layout).toContain("manifest: '/manifest.webmanifest'");
    expect(layout).toContain("themeColor: '#0f766e'");
    expect(layout).toContain("url: '/favicon.ico'");
    expect(layout).toContain("sizes: '16x16 32x32 48x48 64x64'");
    expect(layout).toContain("url: '/apple-touch-icon.png'");
    expect(layout).toContain("sizes: '180x180'");
    expect(violationsIn(layout, NEW_3171)).toEqual([]);

    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    expect(svg).toContain(`fill="${manifest.theme_color}"`);
    const css = readFileSync(join(appRoot, 'src/app/globals.css'), 'utf8');
    // Viền focus và nền sáng CSS cùng màu theme/background manifest.
    expect(css).toContain(`outline: 2px solid ${manifest.theme_color}`);
    expect(css).toContain(manifest.background_color);
  });
});
