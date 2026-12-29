import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3185 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 caef9ca54, tiếp dot-3179 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3179 quét lớp
 * dinh/loc/tinh/chuoi/mat/bat/luc/cat/dich/toi/kien/mac/bien;
 * residual ghi rõ comment còn âm tiết thiếu dấu dạng trần hợp
 * lệ một phần — quét lại tại base này: lớp ten/nut/xoa/kiem/
 * vao/ket/loai/deu/goi/cot/nao/rac/them/tiet/tach/voi còn 267
 * lượt trong comment src ở 38 tệp, chuỗi hiển thị 0, docs chỉ
 * 2 mẫu sai trích nguyên văn để tự chứng minh bộ quét ở
 * verify-demo-final-slice4-report.md; CJK src+public 0, docs
 * chỉ còn từ khóa dữ liệu gốc ở ROUTE-INVENTORY; assets chưa
 * khóa pixel sau khi gỡ lọc PNG: đối xứng hai trục, hộp bao
 * và số pixel thập trắng, số pixel xanh ngọc/trong suốt, mặt
 * nạ thập maskable trùng icon-512, mục icons manifest trỏ
 * đúng tệp thật và kích thước khai)
 * -> Review (senior tự approve lớp mới dot-3185: đối chiếu tay
 * từng ngữ cảnh vì ket/kiem có đồng âm — ket là kết quả/kết
 * nối/cam kết/kết luận, riêng kẹt loading và loading kẹt là
 * kẹt; kiem là kiểm tra/kiểm kiểu, riêng chi tiết kiệm là
 * kiệm; còn lại một nghĩa tên/nút/xóa/vào/loại/đều/gọi/cột/
 * nào/rác/thêm/tiết/tách/với; hai mẫu sai trong docs giữ
 * nguyên văn qua ngoại lệ cụm hẹp, không sửa giả thành đúng
 * làm mất bằng chứng tự chứng minh; route slug gạch nối
 * /to-chuc/nut-chuc-nang và /tu-dien/loai-tu-dien là
 * identifier giữ nguyên; không chạm identifier/key/route/
 * logic, không chạm Shell.tsx)
 * -> Development (sửa 267 lượt trong comment ở 38 tệp src —
 * ten 33, nut 26, xoa 23, kiem 20, vao 20, ket 19, loai 15,
 * deu 14, goi 13, cot 13, nao 12, rac 12, them 12, tiet 12,
 * tach 12, voi 11; diff 243 dòng chỉ comment, 3 chỗ mơ hồ sửa
 * tay đúng nghĩa; cập nhật 2 mẫu cũ dot3151/dot3163 chứa
 * nut/ten trần nay đã có dấu; thêm khóa này)
 * -> Testing (targeted dot3185 + dot3179 + dot3171 + dot3163
 * + dot3151)
 * -> Review (docs/chuỗi/comment 0 hit lớp mới ngoài hai mẫu
 * sai trích nguyên văn và route identifier; CJK src+public
 * 0, docs chỉ còn từ khóa dữ liệu gốc ở ROUTE-INVENTORY; PNG
 * gỡ lọc đủ pixel RGBA, icon-192/512/maskable đối xứng
 * ngang+dọc tuyệt đối, hộp bao/số pixel thập trắng và xanh
 * ngọc/trong suốt khớp từng tệp, mặt nạ thập maskable trùng
 * icon-512; manifest icons trỏ tệp thật, kích thước khai
 * khớp PNG thật, id/scope/start_url/display/categories/
 * name/short_name/màu khóa cứng)
 * -> Publishing (commit cục bộ cho parent; không merge/push/
 * login/POST/build, HO71 không đụng; worktree sparse riêng
 * vì quota đĩa không chứa nổi checkout đầy đủ).
 *
 * Residual, không bịa: comment src còn âm tiết thiếu dấu dạng
 * trần hợp lệ một phần (qua/thay/dung/ngay/cung/moi/chua/
 * dang/cua/noi/dau/thi/tai/loi/doi/sua/phan/han/bang/mot/
 * cau/nam/tim/nap/khoi/gop/kem/vang/dai/nhat...) cần đối
 * chiếu cụm riêng từng lớp; thang/thao/ban có hit chuỗi/docs
 * là dạng trần hợp lệ hoặc tên riêng nên chưa khóa như âm
 * tiết; thương hiệu "Viet HIS" và tên tổ chức CJK ở dữ liệu
 * DB chờ bệnh viện thật/parent quyết, không sửa giả.
 */

// Lớp mới dot-3185: dạng trần trong corpus luôn thiếu dấu;
// viết đúng là tên, nút, xóa, kiểm/kiệm, vào, kết/kẹt, loại,
// đều, gọi, cột, nào, rác, thêm, tiết, tách, với. Hai mẫu sai
// trích nguyên văn trong docs là ngoại lệ hẹp duy nhất.
const NEW_3185 = new Set(
  'ten nut xoa kiem vao ket loai deu goi cot nao rac them tiet tach voi'.split(' '),
);

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  return s
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    // Mẫu sai trích nguyên văn để tự chứng minh bộ quét trong
    // verify-demo-final-slice4-report.md, giữ nguyên không sửa.
    .replace(/"loi ket noi mang"/g, ' ')
    .replace(/"danh muc loai nhom"/g, ' ')
    // Chỉ slug gạch nối là identifier (/to-chuc/nut-chuc-nang,
    // /tu-dien/loai-tu-dien); ghép gạch chéo (ten/ma) vẫn bắt.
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
      const v = violationsIn(line, NEW_3185);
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
      const v = violationsIn(m[0], NEW_3185);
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
      const v = violationsIn(s, NEW_3185);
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

describe('dot3185 diacritics lớp mới ten/nut/xoa/kiem/vao/ket/loai/deu/goi/cot/nao/rac/them/tiet/tach/voi', () => {
  it('scanner bắt lớp mới kể cả ghép gạch chéo, bỏ qua dạng có dấu/mẫu sai trích/route slug', () => {
    expect(
      violationsIn(
        'ten nut xoa kiem vao ket loai deu goi cot nao rac them tiet tach voi ten/ma',
        NEW_3185,
      ),
    ).toEqual([...NEW_3185]);
    expect(
      violationsIn(
        'tên, nút, xóa, kiểm, kiệm, vào, kết, kẹt, loại, đều, gọi, cột, ' +
          'nào, rác, thêm, tiết, tách, với, "loi ket noi mang", ' +
          '"danh muc loai nhom", /to-chuc/nut-chuc-nang, /tu-dien/loai-tu-dien',
        NEW_3185,
      ),
    ).toEqual([]);
    // Ngoại lệ hẹp: bỏ dấu ngoặc trích thì vẫn bắt ket/loai.
    expect(violationsIn('loi ket noi mang, danh muc loai nhom', NEW_3185)).toEqual([
      'ket',
      'loai',
    ]);
  });

  it('quét đủ docs: trên 80 tệp, trên 24000 dòng, 0 hit lớp mới ngoài mẫu sai trích', () => {
    const r = scanDocs();
    expect(r.files).toBeGreaterThan(80);
    expect(r.lines).toBeGreaterThan(24000);
    expect(r.hits).toEqual([]);
    // Hai mẫu sai trích nguyên văn còn nguyên, không bị sửa giả.
    expect(r.corpus).toContain('"loi ket noi mang"');
    expect(r.corpus).toContain('"danh muc loai nhom"');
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

  it('267 lượt sửa comment còn nguyên, ngữ cảnh mơ hồ đúng nghĩa, route giữ nguyên', () => {
    const { corpus, commentCorpus } = scanSrc();
    // Ngữ cảnh mơ hồ đối chiếu tay từng cụm.
    expect(commentCorpus).toContain('chi tiết kiệm');
    expect(commentCorpus).not.toContain('chi tiết kiểm');
    expect(commentCorpus).toContain('không kẹt loading');
    expect(commentCorpus).toContain('loading kẹt cua');
    expect(commentCorpus).not.toContain('kết loading');
    expect(commentCorpus).toContain('kết qua');
    expect(commentCorpus).toContain('kết noi');
    expect(commentCorpus).toContain('cam kết bắt buộc');
    expect(commentCorpus).toContain('câu kết luan');
    expect(commentCorpus).toContain('bao kiểm tra');
    expect(commentCorpus).toContain('Kiểm xong');
    // Mẫu từng dạng có dấu từ lượt sửa dot-3185.
    expect(commentCorpus).toContain('Hiện tên/ma');
    expect(commentCorpus).toContain('KHÔNG link/nút gia');
    expect(commentCorpus).toContain('xóa mem');
    expect(commentCorpus).toContain('Sửa/Xóa/uy');
    expect(commentCorpus).toContain('không vào entity');
    expect(commentCorpus).toContain('loại ky tu');
    expect(commentCorpus).toContain('Thong ke loại');
    expect(commentCorpus).toContain('đều qua');
    expect(commentCorpus).toContain('gọi upstream');
    expect(commentCorpus).toContain('đường gọi thang');
    expect(commentCorpus).toContain('nhan cột');
    expect(commentCorpus).toContain('khung nào');
    expect(commentCorpus).toContain('dong rác');
    expect(commentCorpus).toContain('rác đều');
    expect(commentCorpus).toContain('thêm option');
    expect(commentCorpus).toContain('Chi tiết');
    expect(commentCorpus).toContain('tách khỏi draft');
    expect(commentCorpus).toContain('dấu tách that');
    expect(commentCorpus).toContain('so sanh với');
    expect(commentCorpus).toContain('trung với nhom');
    // Route/identifier không bị thêm dấu.
    expect(corpus).toContain('/to-chuc/nut-chuc-nang');
    expect(corpus).toContain('/tu-dien/loai-tu-dien');
    expect(corpus).not.toContain('/to-chuc/nút');
    expect(corpus).not.toContain('/tu-dien/loại');
  }, 60000);

  it('public văn bản 0 CJK và 0 hit lớp mới', () => {
    for (const name of ['icon.svg', 'manifest.webmanifest']) {
      const text = readFileSync(join(appRoot, 'public', name), 'utf8');
      expect(text.match(CJK), name).toBeNull();
      expect(violationsIn(text, NEW_3185), name).toEqual([]);
    }
  });
});

interface PngPixels {
  width: number;
  height: number;
  px: Buffer;
}

function decodePng(buf: Buffer, name: string): PngPixels {
  expect([...buf.subarray(0, 8)], name).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat: Buffer[] = [];
  let width = 0;
  let height = 0;
  let off = 8;
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      // 8-bit RGBA, nén/lọc chuẩn, không interlace.
      expect([...data.subarray(8, 13)], name).toEqual([8, 6, 0, 0, 0]);
    }
    if (type === 'IDAT') idat.push(Buffer.from(data));
    off += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  expect(raw.length, name).toBe(height * (stride + 1));
  const px = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const out = px.subarray(y * stride, (y + 1) * stride);
    const prev = y === 0 ? null : px.subarray((y - 1) * stride, y * stride);
    for (let i = 0; i < stride; i += 1) {
      const a = i >= 4 ? out[i - 4] : 0;
      const b = prev ? prev[i] : 0;
      const c = prev && i >= 4 ? prev[i - 4] : 0;
      let predictor = 0;
      if (filter === 1) predictor = a;
      else if (filter === 2) predictor = b;
      else if (filter === 3) predictor = Math.floor((a + b) / 2);
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        predictor = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else {
        expect(filter, `${name} filter row ${y}`).toBe(0);
      }
      out[i] = (line[i] + predictor) & 0xff;
    }
  }
  return { width, height, px };
}

function pixel(img: PngPixels, x: number, y: number): number[] {
  const i = (y * img.width + x) * 4;
  return [img.px[i], img.px[i + 1], img.px[i + 2], img.px[i + 3]];
}

const TEAL = [15, 118, 110, 255];
const WHITE = [255, 255, 255, 255];
const CLEAR = [0, 0, 0, 0];

function samePixel(a: number[], b: number[]): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
}

interface PixelStats {
  white: number;
  teal: number;
  clear: number;
  bbox: [number, number, number, number];
  hSymDiff: number;
  vSymDiff: number;
}

function pixelStats(img: PngPixels): PixelStats {
  let white = 0;
  let teal = 0;
  let clear = 0;
  let minX = img.width;
  let maxX = -1;
  let minY = img.height;
  let maxY = -1;
  let hSymDiff = 0;
  let vSymDiff = 0;
  for (let y = 0; y < img.height; y += 1) {
    for (let x = 0; x < img.width; x += 1) {
      const p = pixel(img, x, y);
      if (samePixel(p, WHITE)) {
        white += 1;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      } else if (samePixel(p, TEAL)) {
        teal += 1;
      } else if (samePixel(p, CLEAR)) {
        clear += 1;
      }
      if (x < img.width / 2 && !samePixel(p, pixel(img, img.width - 1 - x, y))) {
        hSymDiff += 1;
      }
      if (y < img.height / 2 && !samePixel(p, pixel(img, x, img.height - 1 - y))) {
        vSymDiff += 1;
      }
    }
  }
  return { white, teal, clear, bbox: [minX, maxX, minY, maxY], hSymDiff, vSymDiff };
}

const PNG_STATS: Record<string, PixelStats> = {
  // Apple 180 không đối xứng tuyệt đối do co giãn lẻ, khóa số
  // lệch thật thay vì bịa đối xứng.
  'apple-touch-icon.png': {
    white: 3441,
    teal: 27482,
    clear: 0,
    bbox: [48, 130, 48, 130],
    hSymDiff: 531,
    vSymDiff: 534,
  },
  'icon-192.png': {
    white: 3816,
    teal: 29688,
    clear: 864,
    bbox: [52, 139, 52, 139],
    hSymDiff: 0,
    vSymDiff: 0,
  },
  'icon-512.png': {
    white: 30116,
    teal: 218004,
    clear: 7148,
    bbox: [137, 374, 137, 374],
    hSymDiff: 0,
    vSymDiff: 0,
  },
  'icon-maskable-512.png': {
    white: 30116,
    teal: 227292,
    clear: 0,
    bbox: [137, 374, 137, 374],
    hSymDiff: 0,
    vSymDiff: 0,
  },
};

describe('dot3185 assets pixel PNG, mặt nạ thập, manifest icons/identity', () => {
  it('PNG gỡ lọc: hộp bao/số pixel thập trắng, xanh ngọc, trong suốt, đối xứng khớp', () => {
    for (const [name, expected] of Object.entries(PNG_STATS)) {
      const img = decodePng(readFileSync(join(appRoot, 'public', name)), name);
      expect(img.width, name).toBe(img.height);
      expect(pixelStats(img), name).toEqual(expected);
      // Tâm thập trắng, góc theo loại nền đầy/trong suốt.
      expect(pixel(img, img.width >> 1, img.height >> 1), name).toEqual(WHITE);
      expect(pixel(img, 0, 0), name).toEqual(expected.clear > 0 ? CLEAR : TEAL);
    }
  });

  it('mặt nạ thập trắng maskable trùng từng pixel icon-512, nền khác ở bo góc', () => {
    const any = decodePng(readFileSync(join(appRoot, 'public/icon-512.png')), '512');
    const maskable = decodePng(
      readFileSync(join(appRoot, 'public/icon-maskable-512.png')),
      'maskable',
    );
    let whiteMismatch = 0;
    let otherDiff = 0;
    for (let y = 0; y < 512; y += 1) {
      for (let x = 0; x < 512; x += 1) {
        const a = pixel(any, x, y);
        const b = pixel(maskable, x, y);
        if (samePixel(a, WHITE) !== samePixel(b, WHITE)) whiteMismatch += 1;
        else if (!samePixel(a, b)) otherDiff += 1;
      }
    }
    expect(whiteMismatch).toBe(0);
    // Khác biệt chỉ ở vùng bo góc trong suốt -> nền xanh đầy.
    expect(otherDiff).toBeGreaterThan(0);
    expect(pixel(any, 0, 0)).toEqual(CLEAR);
    expect(pixel(maskable, 0, 0)).toEqual(TEAL);
  });

  it('manifest icons trỏ tệp thật, kích thước khai khớp PNG, identity khóa cứng', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as {
      background_color: string;
      categories: string[];
      display: string;
      icons: { purpose: string; sizes: string; src: string; type: string }[];
      id: string;
      name: string;
      scope: string;
      short_name: string;
      start_url: string;
      theme_color: string;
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
        const img = decodePng(readFileSync(path), icon.src);
        expect(icon.sizes, icon.src).toBe(`${img.width}x${img.height}`);
      } else {
        expect(icon.sizes, icon.src).toBe('any');
        expect(readFileSync(path, 'utf8')).toContain('viewBox="0 0 512 512"');
      }
      expect(violationsIn(icon.src, NEW_3185), icon.src).toEqual([]);
    }
    expect(manifest.id).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.start_url).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.categories).toEqual(['medical', 'productivity']);
    expect(manifest.name).toBe('Base HOSP — Quản trị bệnh viện | Viet HIS');
    expect(manifest.short_name).toBe('Base HOSP');
    expect(manifest.theme_color).toBe('#0f766e');
    expect(manifest.background_color).toBe('#f8fafc');
    // theme_color trùng màu xanh ngọc pixel trội và rect SVG.
    expect(TEAL.slice(0, 3)).toEqual([0x0f, 0x76, 0x6e]);
    expect(readFileSync(join(appRoot, 'public/icon.svg'), 'utf8')).toContain(
      'fill="#0f766e"',
    );
  });
});
