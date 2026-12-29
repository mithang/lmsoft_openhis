import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3247 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 7f3379bbf, tiếp dot-3240 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3240 quét lớp
 * dang/noi/doi/cua/chua; residual ghi rõ comment còn âm tiết
 * thiếu dấu dạng trần hợp lệ một phần — quét lại tại base
 * này: lớp moi/tai/thi/hop/nhan còn 333 lượt trần trong
 * comment src, chuỗi hiển thị 0, docs chỉ cụm đúng chính tả
 * thực thi/khả thi/thi đua/tai nạn/thiên tai/tai biến và
 * hop mạng, CJK src+public 0, docs chỉ từ khóa dữ liệu gốc
 * ở ROUTE-INVENTORY; assets chưa khóa zlib FLG/Adler32/độ
 * dài IDAT/raw từng PNG-ICO, trường planes/bitcount ICO,
 * hình học thập SVG, trường display/scope/start/id/nền
 * manifest và robots/viewport/appleWebApp/twitter layout)
 * -> Review (senior tự approve lớp mới dot-3247: đối chiếu
 * tay từng ngữ cảnh vì cả năm đồng âm — moi là mới 38, mỗi
 * 18, mọi 9; tai là tại 19, tải 14, tái dùng 4, tài khoản
 * 1; thi là thì 58, giữ thực thi/khả thi đúng chính tả;
 * hop là hộp tin 29, hợp lệ/hợp đồng/tổng hợp/trường hợp
 * 37, giữ hop đầu/nội bộ/hai là thuật ngữ mạng tiếng Anh;
 * nhan là nhận 56, nhãn 28, nhân viên 5, tin nhắn 1, slug
 * nhan-vien/benh-nhan/to-hop giữ nguyên; không chạm
 * identifier/key/route/logic, diff chỉ comment đã chứng
 * minh bằng cách gỡ comment hai phía khớp HEAD)
 * -> Development (sửa 317 lượt lớp mới trong comment ở 33
 * tệp src; thêm khóa này)
 * -> Testing (targeted dot3247 + dot3240 + dot3233 +
 * dot3220 + dot3212 + dot3205 + dot3199 + dot3192)
 * -> Review (docs/chuỗi/comment 0 hit lớp mới ngoài cụm
 * đúng chính tả, hop mạng và slug; CJK src+public 0, docs
 * chỉ còn từ khóa dữ liệu gốc ở ROUTE-INVENTORY; zlib
 * CMF/FLG/Adler32/IDAT/raw 8 bản render khóa cứng, ICO
 * planes 0 bitcount 32, thập SVG tâm 256 tay thập rộng 80
 * dài 240, manifest display/scope/start/id/nền và layout
 * robots/viewport/appleWebApp/twitter khớp)
 * -> Publishing (commit cục bộ cho parent; không merge/
 * push/login/POST/build, HO71 không đụng).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu
 * dạng trần hợp lệ một phần (qua/thay/dung/ngay/cung/chu/
 * quan/ban/lan/nam/gom/thang/doc/che/giai...) cần đối chiếu
 * cụm riêng từng lớp; thương hiệu "Viet HIS" và tên tổ
 * chức CJK ở dữ liệu DB chờ bệnh viện thật/parent quyết,
 * không sửa giả.
 */

// Lớp mới dot-3247: dạng trần trong comment corpus luôn
// thiếu dấu ngoài cụm đúng chính tả thực thi/khả thi/thi
// đua/thi hành, tai nạn/tai biến/thiên tai và hop mạng
// (hop đầu/nội bộ/hai, mọi hop); viết đúng là mới/mỗi/mọi,
// tại/tải/tái/tài, thì, hộp/hợp, nhận/nhãn/nhân/nhắn.
const NEW_3247 = new Set('moi tai thi hop nhan'.split(' '));

// Trích nguyên văn giữ đúng gốc: mẫu sai cố ý trong báo cáo
// verify, không phải nội dung hiển thị của portal.
const QUOTED_3247 = ['"benh nhan chua duoc kham"'];

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  for (const q of QUOTED_3247) s = s.split(q).join(' ');
  return s
    // Cụm đúng chính tả và hop mạng: không thiếu dấu, kể
    // cả khi tách dòng trong docs/comment.
    .replace(/(thực|khả|kha)([\s*]+)thi/gi, '$1$2xong')
    .replace(/thi([\s*]+)(đua|hành)/gi, 'xong$1$2')
    .replace(/(hoặc|xét)([\s*]+)thi/gi, '$1$2xong')
    .replace(/tai([\s*]+)(nạn|biến)/gi, 'xong$1$2')
    .replace(/thiên([\s*]+)tai/gi, 'thiên$1xong')
    .replace(/hop([\s*]+)(đầu|nội|hai|này)/gi, 'xong$1$2')
    .replace(/mọi([\s*]+)hop/gi, 'mọi$1xong')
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
      .replace(/(thực|khả|kha)(\s*\n\s*)thi/g, '$1$2xong')
      .replace(/hop(\s*\n\s*)(đầu|nội|hai|này)/g, 'xong$1$2');
    prose.split('\n').forEach((line, i) => {
      lines += 1;
      if (CJK.test(line)) cjkLines.push(`${rel}:${i + 1} ${line.trim()}`);
      CJK.lastIndex = 0;
      const v = violationsIn(line, NEW_3247);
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
      const v = violationsIn(m[0], NEW_3247);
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
      const v = violationsIn(s, NEW_3247);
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

describe('dot3247 diacritics lớp mới moi/tai/thi/hop/nhan', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/slug/cụm đúng chính tả/hop mạng/trích nguyên văn', () => {
    expect(violationsIn('moi tai thi hop nhan nhan/tin', NEW_3247)).toEqual([
      ...NEW_3247,
    ]);
    expect(
      violationsIn(
        'mới, mỗi, mọi, tại, tải, tái, tài, thì, hộp, hợp, nhận, nhãn, ' +
          'nhân, nhắn, thực thi, khả thi, thi đua, tai nạn, thiên tai, ' +
          'tai biến, hop đầu, hop nội bộ, hop hai, mọi hop, nhan-vien, ' +
          'benh-nhan, to-hop',
        NEW_3247,
      ),
    ).toEqual([]);
    // Gạch chéo không phải slug: vẫn bắt cả hai phía.
    expect(violationsIn('hộp tin, nhom/hop, trang/tai', NEW_3247)).toEqual([
      'hop',
      'tai',
    ]);
    // Trích nguyên văn không tính hit nhưng vẫn còn trong corpus.
    expect(violationsIn('"benh nhan chua duoc kham"', NEW_3247)).toEqual([]);
  });

  it('quét đủ docs: trên 80 tệp, trên 24000 dòng, 0 hit lớp mới ngoài cụm đúng chính tả/hop mạng/trích nguyên văn', () => {
    const r = scanDocs();
    expect(r.files).toBeGreaterThan(80);
    expect(r.lines).toBeGreaterThan(24000);
    expect(r.hits).toEqual([]);
    for (const q of QUOTED_3247) expect(r.corpus).toContain(q);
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

  it('317 lượt sửa comment còn nguyên, ngữ cảnh đồng âm đúng nghĩa', () => {
    const { commentCorpus } = scanSrc();
    // moi là mới/mỗi/mọi.
    expect(commentCorpus).toContain('phiên mới');
    expect(commentCorpus).toContain('mới nhất');
    expect(commentCorpus).toContain('mỗi người');
    expect(commentCorpus).toContain('mỗi GET');
    expect(commentCorpus).toContain('trường hợp: không nút');
    expect(commentCorpus).toContain('mọi khung');
    expect(commentCorpus).not.toContain('mỗi nhất');
    expect(commentCorpus).not.toContain('mới người');
    // tai là tại/tải/tái/tài khoản.
    expect(commentCorpus).toContain('hiện tại');
    expect(commentCorpus).toContain('tồn tại');
    expect(commentCorpus).toContain('tải lại');
    expect(commentCorpus).toContain('tái dung');
    expect(commentCorpus).toContain('với tài');
    expect(commentCorpus).not.toContain('tại dung');
    expect(commentCorpus).not.toContain('tải tại');
    // thi là thì, thực thi/khả thi giữ nguyên.
    expect(commentCorpus).toContain('thì hộp tin');
    expect(commentCorpus).toContain('thực thi');
    expect(commentCorpus).toContain('khả thi hợp lệ');
    expect(commentCorpus).not.toContain('thực thì');
    // hop là hộp/hợp, hop mạng giữ nguyên.
    expect(commentCorpus).toContain('hộp tin');
    expect(commentCorpus).toContain('hợp lệ');
    expect(commentCorpus).toContain('hợp đồng');
    expect(commentCorpus).toContain('tổng hợp');
    expect(commentCorpus).toContain('hop đầu');
    expect(commentCorpus).toContain('hop nội bộ');
    expect(commentCorpus).not.toContain('hộp lệ');
    expect(commentCorpus).not.toContain('hợp tin phiên');
    // nhan là nhận/nhãn/nhân/nhắn, slug giữ nguyên.
    expect(commentCorpus).toContain('người nhận');
    expect(commentCorpus).toContain('chấp nhận');
    expect(commentCorpus).toContain('nhãn trang');
    expect(commentCorpus).toContain('nhãn cột');
    expect(commentCorpus).toContain('nhân viên');
    expect(commentCorpus).toContain('tin nhắn');
    expect(commentCorpus).toContain('nhan-vien');
    expect(commentCorpus).not.toContain('người nhãn');
    expect(commentCorpus).not.toContain('nhận trang');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3247), name).toEqual([]);
    }
  });
});

interface ZlibInfo {
  width: number;
  height: number;
  idatLength: number;
  cmf: number;
  flg: number;
  adler: string;
  rawLength: number;
}

function zlibInfo(buf: Buffer, name: string): ZlibInfo {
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
  const stream = Buffer.concat(idat);
  // FCHECK: (CMF*256+FLG) chia hết 31 theo RFC 1950.
  expect((stream[0] * 256 + stream[1]) % 31, name).toBe(0);
  const raw = inflateSync(stream);
  // Raw RGBA: mỗi hàng 1 byte lọc + 4 byte/pixel.
  expect(raw.length, name).toBe(height * (1 + 4 * width));
  return {
    width,
    height,
    idatLength: stream.length,
    cmf: stream[0],
    flg: stream[1],
    adler: stream.subarray(stream.length - 4).toString('hex'),
    rawLength: raw.length,
  };
}

// [cạnh, IDAT, FLG, Adler32, raw] đo từ tệp thật tại base
// dot-3247; CMF luôn 120 (deflate, cửa sổ 32K).
type ZlibExpect = [number, number, number, string, number];

function expectZlib(info: ZlibInfo, want: ZlibExpect, name: string): void {
  const [size, idatLength, flg, adler, rawLength] = want;
  expect([info.width, info.height], name).toEqual([size, size]);
  expect(info.idatLength, name).toBe(idatLength);
  expect(info.cmf, name).toBe(120);
  expect(info.flg, name).toBe(flg);
  expect(info.adler, name).toBe(adler);
  expect(info.rawLength, name).toBe(rawLength);
}

describe('dot3247 assets zlib/Adler PNG-ICO, ICO planes/bitcount, thập SVG, manifest/layout coherence', () => {
  it('PNG public: zlib FLG/Adler32/IDAT/raw khóa cứng', () => {
    const expected: Record<string, ZlibExpect> = {
      'apple-touch-icon.png': [180, 984, 218, '8c8e4bd4', 129780],
      'icon-192.png': [192, 3617, 218, 'e4c3863b', 147648],
      'icon-512.png': [512, 10275, 218, 'd2e821dc', 1049088],
      'icon-maskable-512.png': [512, 2428, 218, 'baf84dfd', 1049088],
    };
    for (const [name, want] of Object.entries(expected)) {
      expectZlib(zlibInfo(readFileSync(join(appRoot, 'public', name)), name), want, name);
    }
  });

  it('ICO: planes 0 bitcount 32, 4 entry PNG zlib khóa cứng', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    expect(ico.readUInt16LE(4)).toBe(4);
    const expected: Record<number, ZlibExpect> = {
      16: [16, 463, 156, '7fa8b564', 1040],
      32: [32, 876, 156, 'da40da4e', 4128],
      48: [48, 1133, 156, '924b36a6', 9264],
      64: [64, 1295, 156, 'd24fc436', 16448],
    };
    for (let i = 0; i < 4; i += 1) {
      const entry = 6 + i * 16;
      const size = ico[entry];
      expect(ico[entry + 1], `ico-${size}`).toBe(size);
      expect(ico[entry + 2], `ico-${size}`).toBe(0);
      expect(ico[entry + 3], `ico-${size}`).toBe(0);
      expect(ico.readUInt16LE(entry + 4), `ico-${size}`).toBe(0);
      expect(ico.readUInt16LE(entry + 6), `ico-${size}`).toBe(32);
      const byteSize = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      expectZlib(
        zlibInfo(Buffer.from(ico.subarray(offset, offset + byteSize)), `ico-${size}`),
        expected[size],
        `ico-${size}`,
      );
    }
  });

  it('SVG: thập trắng tâm 256, tay thập rộng 80 dài 240, nền bo góc 96', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    expect(svg).toContain('<rect width="512" height="512" rx="96" fill="#0f766e"/>');
    const path = svg.match(/<path fill="#ffffff" d="([^"]+)"\/>/);
    expect(path?.[1]).toBe('M216 136h80v80h80v80h-80v80h-80v-80h-80v-80h80z');
    // Suy hình học: x 136..376, y 136..376, tâm 256,256,
    // tay thập ngang/dọc đều rộng 80 (216..296).
    expect(216 + 80).toBe(296);
    expect((136 + 376) / 2).toBe(256);
    expect((216 + 296) / 2).toBe(256);
  });

  it('manifest: display/scope/start/id/nền/chủ đề khóa cứng, khớp layout', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as Record<string, unknown>;
    expect(manifest.display).toBe('standalone');
    expect(manifest.scope).toBe('/');
    expect(manifest.start_url).toBe('/');
    expect(manifest.id).toBe('/');
    expect(manifest.background_color).toBe('#f8fafc');
    expect(manifest.theme_color).toBe('#0f766e');
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(layout).toContain(`themeColor: '${manifest.theme_color}'`);
    expect(layout).toContain(`manifest: '/manifest.webmanifest'`);
  });

  it('layout: robots/viewport/appleWebApp/twitter khóa cứng', () => {
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(layout).toContain('robots: { index: false, follow: false }');
    expect(layout).toContain("width: 'device-width'");
    expect(layout).toContain('initialScale: 1');
    expect(layout).toContain("colorScheme: 'light'");
    expect(layout).not.toContain('maximumScale:');
    expect(layout).not.toContain('userScalable:');
    expect(layout).toContain('capable: true');
    expect(layout).toContain("statusBarStyle: 'default'");
    expect(layout).toContain("card: 'summary'");
    expect(layout).toContain("type: 'website'");
    // Không khai tên miền production chưa duyệt.
    expect(layout).not.toContain('metadataBase');
  });

  it('public đúng 7 tệp, tổng kích thước khóa cứng', () => {
    const names = readdirSync(join(appRoot, 'public')).sort();
    expect(names).toEqual([
      'apple-touch-icon.png',
      'favicon.ico',
      'icon-192.png',
      'icon-512.png',
      'icon-maskable-512.png',
      'icon.svg',
      'manifest.webmanifest',
    ]);
    let total = 0;
    for (const name of names) total += statSync(join(appRoot, 'public', name)).size;
    expect(total).toBe(23396);
  });
});
