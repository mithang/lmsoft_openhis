import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3254 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 4d64fcd42, tiếp dot-3247 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3247 quét lớp
 * moi/tai/thi/hop/nhan; residual ghi rõ comment còn âm tiết
 * thiếu dấu dạng trần hợp lệ một phần — quét lại tại base
 * này: lớp la/nhu/ban/lan còn 308 lượt trần trên dòng
 * comment src, chuỗi hiển thị chỉ ban đầu/ban hành đúng
 * chính tả, docs chỉ nhu cầu/ban đầu/ban hành/ban giám/
 * ban đêm/ban điều/ban ngày và lan lan-truyền, CJK
 * src+public 0, docs chỉ từ khóa dữ liệu gốc ở
 * ROUTE-INVENTORY; assets chưa khóa sha256 từng tệp
 * public, mảng icons manifest đối chiếu tệp/kích thước
 * thật, coherence icons/title/description layout-manifest-
 * OG-twitter và title/desc/aria SVG)
 * -> Review (senior tự approve lớp mới dot-3254: đối chiếu
 * tay từng ngữ cảnh vì cả bốn đồng âm — la là là 109, lạ 13
 * (tên/giá trị/mã/text/field/payload/query lạ), lá 14 (cây
 * nhóm/lá BaseCrudClient, gồm Lá đầu câu); nhu là như 131,
 * giữ nhu cầu đúng chính tả ở docs; ban là bản 12, bàn phím
 * 1, giữ ban đầu 9 và ban hành 1; lan là lần 13, lẫn 2 (dữ
 * liệu lẫn, banner lẫn cạnh ô), giữ lan sang 1 và trích
 * nguyên văn legacy 2; không chạm identifier/key/route/
 * logic, diff chỉ comment đã chứng minh bằng cách gỡ
 * comment hai phía khớp HEAD)
 * -> Development (sửa 295 lượt lớp mới trong comment ở 33
 * tệp src, cập nhật assert bản nháp ở dot3199; thêm khóa
 * này)
 * -> Testing (targeted dot3254 + dot3247 + dot3240 +
 * dot3233 + dot3220 + dot3212 + dot3205 + dot3199 +
 * dot3192)
 * -> Review (docs/chuỗi/comment 0 hit lớp mới ngoài cụm
 * đúng chính tả, lan lan-truyền và trích nguyên văn; CJK
 * src+public 0, docs chỉ còn từ khóa dữ liệu gốc ở
 * ROUTE-INVENTORY; sha256 7 tệp public, icons manifest
 * khớp tệp/kích thước PNG thật, layout favicon/apple/OG/
 * twitter và title/description khớp manifest, SVG
 * title/desc có dấu và aria-labelledby trỏ đúng id)
 * -> Publishing (commit cục bộ cho parent; không merge/
 * push/login/POST/build, HO71 không đụng).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu
 * dạng trần hợp lệ một phần (qua/thay/dung/ngay/cung/chu/
 * quan/nam/gom/thang/doc/che/giai...) cần đối chiếu cụm
 * riêng từng lớp; thương hiệu "Viet HIS" và tên tổ chức
 * CJK ở dữ liệu DB chờ bệnh viện thật/parent quyết, không
 * sửa giả.
 */

// Lớp mới dot-3254: dạng trần trong comment corpus luôn
// thiếu dấu ngoài cụm đúng chính tả ban đầu/ban hành/ban
// giám/ban đêm/ban điều/ban ngày, nhu cầu và lan
// lan-truyền (lỗi lan/không lan/xóa lan/lan nhiều/lan
// sang); viết đúng là là/lạ/lá, như, bản/bàn, lần/lẫn.
const NEW_3254 = new Set('la nhu ban lan'.split(' '));

// Trích nguyên văn giữ đúng gốc: ghi chú entity legacy
// trong comment notice.ts, không phải nội dung hiển thị
// của portal.
const QUOTED_3254 = [
  '"duy nhat trong lan nay, de gui',
  'nhiều lan"',
];

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  for (const q of QUOTED_3254) s = s.split(q).join(' ');
  return s
    // Cụm đúng chính tả và lan lan-truyền: không thiếu
    // dấu, kể cả khi tách dòng trong docs/comment.
    .replace(/ban([\s*]+)(đầu|hành|giám|đêm|điều|ngày)/gi, 'xong$1$2')
    .replace(/nhu([\s*]+)cầu/gi, 'xong$1cầu')
    .replace(/(lỗi|không|xóa)([\s*]+)lan/gi, '$1$2xong')
    .replace(/lan([\s*]+)(nhiều|sang)/gi, 'xong$1$2')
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
    const prose = raw
      .replace(/```[\s\S]*?```/g, (m) =>
        '\n'.repeat(m.split('\n').length - 1),
      )
      // Cụm đúng chính tả tách dòng vẫn hợp lệ.
      .replace(/ban(\s*\n\s*)(đầu|hành|giám|đêm|điều|ngày)/g, 'xong$1$2')
      .replace(/nhu(\s*\n\s*)cầu/g, 'xong$1cầu')
      .replace(/(lỗi|không|xóa)(\s*\n\s*)lan/g, '$1$2xong')
      .replace(/lan(\s*\n\s*)(nhiều|sang)/g, 'xong$1$2');
    prose.split('\n').forEach((line, i) => {
      lines += 1;
      if (CJK.test(line)) cjkLines.push(`${rel}:${i + 1} ${line.trim()}`);
      CJK.lastIndex = 0;
      const v = violationsIn(line, NEW_3254);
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
      const v = violationsIn(m[0], NEW_3254);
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
      const v = violationsIn(s, NEW_3254);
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

describe('dot3254 diacritics lớp mới la/nhu/ban/lan', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/slug/cụm đúng chính tả/lan lan-truyền/trích nguyên văn', () => {
    expect(violationsIn('la nhu ban lan nhan/lan', NEW_3254)).toEqual([
      ...NEW_3254,
    ]);
    expect(
      violationsIn(
        'là, lạ, lá, như, bản, bàn, lần, lẫn, ban đầu, ban hành, ' +
          'ban giám đốc, ban đêm, ban điều hành, ban ngày, nhu cầu, ' +
          'lỗi lan nhiều, không lan sang, xóa lan, du-lieu-co-ban, ' +
          'kich-ban-demo',
        NEW_3254,
      ),
    ).toEqual([]);
    // Gạch chéo không phải slug: vẫn bắt cả hai phía.
    expect(violationsIn('nhận/lan, ma la/rỗng', NEW_3254)).toEqual([
      'lan',
      'la',
    ]);
    // Trích nguyên văn không tính hit nhưng vẫn còn trong corpus.
    expect(
      violationsIn('"duy nhat trong lan nay, de gui nhiều lan"', NEW_3254),
    ).toEqual([]);
  });

  it('quét đủ docs: trên 80 tệp, trên 24000 dòng, 0 hit lớp mới ngoài cụm đúng chính tả/lan lan-truyền', () => {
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
    for (const q of QUOTED_3254) expect(r.commentCorpus).toContain(q);
  }, 60000);

  it('295 lượt sửa comment còn nguyên, ngữ cảnh đồng âm đúng nghĩa', () => {
    const { commentCorpus } = scanSrc();
    // la là là/lạ/lá.
    expect(commentCorpus).toContain('van là mã lạ');
    expect(commentCorpus).toContain('gia tri lạ');
    expect(commentCorpus).toContain('mã lạ/rỗng');
    expect(commentCorpus).toContain('payload lạ');
    expect(commentCorpus).toContain('query lạ');
    expect(commentCorpus).toContain('làm lá rơi khỏi nhóm');
    expect(commentCorpus).toContain('Lá parentId không khớp');
    expect(commentCorpus).toContain('id lá tồn tại');
    expect(commentCorpus).not.toContain('là mã là');
    expect(commentCorpus).not.toContain('làm là rơi');
    // nhu là như, nhu cầu giữ nguyên ở docs.
    expect(commentCorpus).toContain('như gốc');
    expect(commentCorpus).toContain('như trước');
    expect(commentCorpus).not.toContain('nhu gốc');
    // ban là bản/bàn, ban đầu/ban hành giữ nguyên.
    expect(commentCorpus).toContain('khớp bản ghi');
    expect(commentCorpus).toContain('bản nháp');
    expect(commentCorpus).toContain('bản sao');
    expect(commentCorpus).toContain('bàn phím');
    expect(commentCorpus).toContain('mật khẩu ban đầu');
    expect(commentCorpus).toContain('Căn cứ ban hành');
    expect(commentCorpus).not.toContain('bản đầu');
    expect(commentCorpus).not.toContain('bản phím');
    // lan là lần/lẫn, lan sang và trích nguyên văn giữ nguyên.
    expect(commentCorpus).toContain('hiện 1 lần');
    expect(commentCorpus).toContain('mỗi lần connect');
    expect(commentCorpus).toContain('nhận/lần');
    expect(commentCorpus).toContain('du liệu lẫn');
    expect(commentCorpus).toContain('banner lẫn canh');
    expect(commentCorpus).toContain('không lan sang');
    expect(commentCorpus).not.toContain('1 lẫn');
    expect(commentCorpus).not.toContain('du liệu lần');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3254), name).toEqual([]);
    }
  });
});

// sha256 đo từ tệp thật tại base dot-3254; đổi bất kỳ byte
// nào của assets đều phải qua review riêng.
const PUBLIC_SHA256: Record<string, string> = {
  'apple-touch-icon.png':
    'e57fec10456deb7a2bca9be4e5e295787009b27daa6e1f6cd07d09bc08045db6',
  'favicon.ico':
    '487c6ec6911ecac9df94ac1a08856a25b906fc0fe20faee4c7b2ccad5d99eb9d',
  'icon-192.png':
    '175aec0447663e56484bb929f87503f7d2f8f49e46127f73eeda92fcc23db9a2',
  'icon-512.png':
    '33f0eaafa9fe105e786e18d3e948779c6f6de7de024a8539ba49758d33f7785d',
  'icon-maskable-512.png':
    'cacbb78eb8d508f6dfa7d8a1b418d8313ac44086a07a8e857b8eaa528b653ca2',
  'icon.svg':
    'fbde4b09e987f9ce04351e38608f9ce2b49d0e2c32a8990bbd4fd6a5a1148b19',
  'manifest.webmanifest':
    '006fd595de970a5e91780bea8cedfb767d3df3add5e6a889de28550ccb60e55b',
};

describe('dot3254 assets sha256 public, icons manifest/layout coherence, SVG title/desc', () => {
  it('public đúng 7 tệp, sha256 và kích thước từng tệp khóa cứng', () => {
    const names = readdirSync(join(appRoot, 'public')).sort();
    expect(names).toEqual(Object.keys(PUBLIC_SHA256).sort());
    for (const name of names) {
      const buf = readFileSync(join(appRoot, 'public', name));
      expect(createHash('sha256').update(buf).digest('hex'), name).toBe(
        PUBLIC_SHA256[name],
      );
      expect(statSync(join(appRoot, 'public', name)).size, name).toBe(buf.length);
    }
  });

  it('manifest icons: mảng khóa cứng, src tồn tại, sizes khớp IHDR PNG thật', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as {
      icons: { purpose: string; sizes: string; src: string; type: string }[];
    };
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
    for (const icon of manifest.icons) {
      const path = join(appRoot, 'public', icon.src.slice(1));
      expect(existsSync(path), icon.src).toBe(true);
      if (icon.type === 'image/png') {
        const buf = readFileSync(path);
        const [w, h] = icon.sizes.split('x').map(Number);
        expect(buf.readUInt32BE(16), icon.src).toBe(w);
        expect(buf.readUInt32BE(20), icon.src).toBe(h);
      }
    }
  });

  it('layout icons: favicon sizes khớp entry ICO thật, apple 180, OG/twitter 512', () => {
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    const sizes: string[] = [];
    for (let i = 0; i < ico.readUInt16LE(4); i += 1) {
      const entry = 6 + i * 16;
      sizes.push(`${ico[entry]}x${ico[entry + 1]}`);
    }
    expect(sizes).toEqual(['16x16', '32x32', '48x48', '64x64']);
    expect(layout).toContain(`sizes: '${sizes.join(' ')}'`);
    expect(layout).toContain("url: '/favicon.ico'");
    expect(layout).toContain("type: 'image/x-icon'");
    expect(layout).toContain(
      "{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }",
    );
    const apple = readFileSync(join(appRoot, 'public/apple-touch-icon.png'));
    expect(apple.readUInt32BE(16)).toBe(180);
    expect(apple.readUInt32BE(20)).toBe(180);
    // OG và twitter cùng dùng icon-512 thật.
    expect(layout.split("url: '/icon-512.png'")).toHaveLength(3);
    expect(layout).toContain('width: 512');
    expect(layout).toContain('height: 512');
  });

  it('title/description/short_name khớp manifest-layout-OG-twitter, có dấu', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as Record<string, string>;
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(manifest.name).toBe('Base HOSP — Quản trị bệnh viện | Viet HIS');
    expect(manifest.short_name).toBe('Base HOSP');
    expect(manifest.description).toContain('quản trị bệnh viện');
    // title layout + OG + twitter: 3 lượt cùng tên manifest.
    expect(layout.split(`'${manifest.name}'`)).toHaveLength(4);
    // description manifest là tiền tố description layout/OG/twitter.
    expect(layout.split(manifest.description)).toHaveLength(4);
    // appleWebApp title trùng short_name manifest.
    expect(layout).toContain(`title: '${manifest.short_name}'`);
    expect(violationsIn(manifest.name, NEW_3254)).toEqual([]);
    expect(violationsIn(manifest.description, NEW_3254)).toEqual([]);
  });

  it('SVG: title/desc có dấu, aria-labelledby trỏ đúng id, role img', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-labelledby="title desc"');
    expect(svg).toContain(
      '<title id="title">Biểu tượng Viet HIS — Base HOSP</title>',
    );
    const desc = svg.match(/<desc id="desc">([^<]+)<\/desc>/);
    expect(desc?.[1]).toContain('Dấu thập y tế màu trắng trên nền xanh ngọc');
    expect(desc?.[1]).toContain('quản trị bệnh viện');
    expect(violationsIn(desc?.[1] ?? '', NEW_3254)).toEqual([]);
    // Không tham chiếu ngoài: chỉ xmlns w3.org.
    const urls = svg.match(/https?:\/\/[^" ]+/g) ?? [];
    expect(urls).toEqual(['http://www.w3.org/2000/svg']);
  });
});
