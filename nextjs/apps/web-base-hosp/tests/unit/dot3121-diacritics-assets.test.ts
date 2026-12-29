import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * dot-3121 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 a6b777cf2, tiếp dot-3115 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt phải có dấu).
 * Quy trình 6 bước: Planning (khóa dot-3059..3115 quét chuỗi
 * hiển thị src + src/lib nhưng văn xuôi docs/root *.md chưa có
 * khóa hợp nhất còn chạy: 70 tệp, 21.158 dòng; assets khóa
 * dot-3050 mới kiểm magic ICO, chưa kiểm từng PNG trong ICO,
 * khóa dot-3039/3109/3115 chưa khóa toàn bộ khóa manifest và
 * hình học an toàn maskable của icon.svg; không login/build,
 * HO71 không đụng) -> Review (senior tự approve: quét docs
 * bằng hợp nhất bộ âm tiết dot-3094+3103+3115 cộng lớp mới
 * dot-3121 tieng/luoi/nguc/ngon/mach, lớp mới quét cả chuỗi
 * hiển thị toàn src; âm tiết hợp lệ không dấu/loanword trong
 * văn xuôi so/doc/viet/kia/cap/hop và cụm co giãn, vệ tinh,
 * huy hiệu, ma trận, giai đoạn không vào bộ cấm; dữ liệu thật
 * trích nguyên văn "Hong hoa", "So kham", "Quan ly nen tang",
 * slug route và ví dụ sai có chủ đích trong báo cáo dot-3059
 * là allowlist theo cụm kèm kiểm không cũ; CJK trong docs chỉ
 * còn từ khóa tìm kiếm dữ liệu gốc trích nguyên văn 2 lần ở
 * ROUTE-INVENTORY, src+public 0 CJK) -> Development (sửa thiếu
 * dấu thật: chen -> chèn ở docs/views-matrix, src/middleware,
 * src/lib/session; khoa ma -> khoa mã ở
 * docs/validation-audit-matrix và src/lib/base-bff; nối cụm
 * ma trận bị ngắt dòng ở ROUTE-INVENTORY và
 * docs/x21-live-coverage; thêm khóa này, không sửa identifier)
 * -> Testing (targeted dot3121 + dot3115 + dot3109 + dot3103 +
 * dot3094 + dot3050 + dot3039 PASS, eslint tệp mới/sửa sạch;
dot2524/dot2546 đỏ sẵn ở base a6b777cf2, đã đối chiếu main) -> Review
 * (docs 0 hit ngoài allowlist cụm, ICO 16/32/48/64 đúng PNG
 * và pixel, manifest đúng tập khóa/giá trị, icon.svg không
 * tham chiếu ngoài và thập nằm trong vùng an toàn maskable)
 * -> Publishing (commit cục bộ cho parent; không merge/push/
 * login/build, HO71 không đụng).
 *
 * Residual, không bịa: comment mã src còn nhiều dòng tiếng
 * Việt không dấu (quét tay dot-3121: khoảng 1.530 dòng ở 109
 * tệp, tập trung BaseCrudClient/notice-*) — không hiển thị cho
 * người dùng, sửa hàng loạt cần vòng riêng có đối chiếu từng
 * cụm mơ hồ và khóa test trích comment; khóa này chỉ sửa 3
 * comment chen/ma thật và khóa bề mặt hiển thị + docs + assets.
 * Thương hiệu "Viet HIS" và tên dữ liệu gốc không dấu/CJK chờ
 * parent/user quyết, không sửa giả.
 */

const BARE_3094 =
  'khong duoc thong benh thuoc vien phong tien luong muc loai nhom ' +
  'phi ten ma so co don cap tru the ho ky han cong dong tu den va la ' +
  'cac mot nhung neu de ve len xuong vao kham hong nhan nguoi thai ' +
  'hoat tiet dia loi canh ket hien buoc xac bai khoan khau xuat tro ' +
  'quyen hinh lieu tat gioi tich vuc lich phien truong thieu hoan ' +
  'doi quen khoi phieu tuyen cuu huyet nhip trieu luan huong thiet ' +
  'phai chac tiep tuc chep xep loc cuoi nhieu sach kiem nhat xoa ' +
  'luu huy chon nhap long dang chuc giuong chan doan tri he viet ' +
  'loi phat thuong thue nho thap cham som xet nghiem chup sieu ' +
  'nhiet sot chua phau thuat hiem xay duyet yeu cau phan gop soat ' +
  'khuan giay phep thau ngan bach trach nhiem trinh huan nghien ' +
  'kien tien lien truc tuyen thuc dinh cuoc chieu thoai ung mem ' +
  'du lieu tinh rieng vat suc rang mui phoi tieu nieu xuong khop ' +
  'noi mien truyen nhiem buou phuc boi nghiep hanh toan niem yet ' +
  'dien xac nhan dinh thuc thoai phan mem quyen dong ngoai giua ' +
  'moi bien bua bung buong buu cach chen chuong dap dau dem dep ' +
  'dich diem dieu duc duoi duong ghep giam gui hieu hoc huyen ' +
  'khoang khoe kip lac luc lung manh mat mieng muon nang nong nu ' +
  'nuoc phap pho phuong quoc rat ruot sua tach tap thac them thoi ';
const BARE_3103 =
  'uong trua ghe bep quat lop vo chong chau tuan mau nau xam dai ' +
  'rong hep nhe om lanh ngua chay choi doc khoc buon nha com chao ' +
  'bun thit tom muoi ot ruou ke chinh von tam chuyen hang hen dan ' +
  'vet luoi luyen luat hoach sam hop khach nen roi nua bot ben ';
const NEW_3115 =
  'hon kia dat giat nhay giu goi noi dua thia khan bac nui vuon ' +
  'goc uot gio phut chin nghin luot tho bon tran bang phu huu ';

// Lớp mới dot-3121: viết đúng gần như luôn mang dấu (tiếng,
// lưỡi, ngực, ngón, mạch); dạng trần không phải âm tiết hợp lệ.
const NEW_3121 = 'tieng luoi nguc ngon mach';
const BARE_ALL = new Set(
  `${BARE_3094} ${BARE_3103} ${NEW_3115} ${NEW_3121}`.split(' '),
);
const BARE_NEW = new Set(NEW_3121.split(' '));
// Âm tiết hợp lệ không dấu / loanword trong văn xuôi docs:
// so (so sánh/với), doc (tài liệu, loanword), viet (thương
// hiệu Viet HIS), kia, cap (absolute cap), hop (network hop).
const VALID_DOCS = new Set(['so', 'doc', 'viet', 'kia', 'cap', 'hop']);

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

function clean(s: string): string {
  return s
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\blang="[^"]*"/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, ' ')
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, ' ')
    .replace(/\$\{[^}]*\}/g, ' ');
}

// Cụm hợp lệ / dữ liệu thật trích nguyên văn / ví dụ sai có chủ
// đích trong báo cáo dot-3059: gỡ theo cụm trước khi quét.
const ALLOW_PHRASES = [
  '"Hong hoa"',
  '"So kham"',
  '"Quan ly nen tang"',
  '"thuoc" trong',
  'tru trong "trơn tru"',
  'phuong-thuc-nhap-xuat, thuoc, forbidden',
  '"Thông bao mới"',
  '"benh nhan chua duoc kham"',
  '"loi ket noi mang"',
  '"danh muc loai nhom"',
];

function stripValid(text: string): string {
  let t = text;
  for (const phrase of ALLOW_PHRASES) t = t.split(phrase).join(' ');
  return t
    .replace(/như loi, benh[^.]*\./g, ' ')
    .replace(/trơn tru/gi, 'trơn')
    .replace(/ma\s+trận/gi, 'trận')
    .replace(/diễn chay/gi, 'diễn')
    .replace(/giai đoạn/gi, 'giai')
    .replace(/co giãn/gi, 'giãn')
    .replace(/co theo/gi, 'theo')
    .replace(/vệ tinh/gi, 'vệ')
    .replace(/huy hiệu/gi, 'hiệu')
    // dot-3134: "thói quen" là cụm đúng chính tả (quen không
    // dấu), khác "quên"; docs dot-3125 dùng cụm này.
    .replace(/thói quen/gi, 'thói')
    .replace(/\blen dòng/gi, 'dòng');
}

function violationsIn(
  text: string,
  bare: Set<string>,
  valid: Set<string> = new Set(),
): string[] {
  const words = clean(stripValid(text)).match(/[\p{L}]+/gu) ?? [];
  const out: string[] = [];
  for (const w of words) {
    const lower = w.toLowerCase();
    if (/^[A-Za-z]+$/.test(w) && bare.has(lower) && !valid.has(lower)) {
      out.push(lower);
    }
  }
  return [...new Set(out)];
}

function walk(dir: string, ext: RegExp, out: string[]): void {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== 'node_modules' && name !== '.next') walk(p, ext, out);
    } else if (ext.test(name)) {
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
      const v = violationsIn(line, BARE_ALL, VALID_DOCS);
      if (v.length > 0) {
        hits.push(`${rel}:${i + 1} [${v.join(',')}] ${line.trim().slice(0, 120)}`);
      }
    });
  }
  cachedDocs = { hits, files: paths.length, lines, cjkLines, corpus };
  return cachedDocs;
}

function scanSrcNewLayer(): { hits: string[]; files: number; strings: number } {
  const paths: string[] = [];
  walk(join(appRoot, 'src'), /\.(ts|tsx)$/, paths);
  paths.sort();
  const hits: string[] = [];
  let strings = 0;
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  for (const path of paths) {
    const rel = relative(appRoot, path);
    const code = readFileSync(path, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    const check = (s: string, index: number) => {
      strings += 1;
      const v = violationsIn(s, BARE_NEW);
      if (v.length > 0) {
        const line = code.slice(0, index).split('\n').length;
        hits.push(`${rel}:${line} [${v.join(',')}] ${s.trim().slice(0, 100)}`);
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
  return { hits, files: paths.length, strings };
}

/** Giải mã PNG RGBA 8-bit từ buffer (dùng cho PNG trong ICO). */
function decodePngBuf(buf: Buffer): {
  width: number;
  height: number;
  pixel: (x: number, y: number) => number[];
} {
  expect([...buf.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  let width = 0;
  let height = 0;
  const idat: Buffer[] = [];
  let off = 8;
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      expect(data[8]).toBe(8);
      expect(data[9]).toBe(6);
    } else if (type === 'IDAT') {
      idat.push(Buffer.from(data));
    }
    off += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const px = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x += 1) {
      const a = x >= 4 ? px[y * stride + x - 4] : 0;
      const b = y > 0 ? px[(y - 1) * stride + x] : 0;
      const c = x >= 4 && y > 0 ? px[(y - 1) * stride + x - 4] : 0;
      let v = row[x];
      if (filter === 1) v = (v + a) & 0xff;
      else if (filter === 2) v = (v + b) & 0xff;
      else if (filter === 3) v = (v + Math.floor((a + b) / 2)) & 0xff;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 0xff;
      }
      px[y * stride + x] = v;
    }
  }
  return {
    width,
    height,
    pixel: (x, y) => [...px.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)],
  };
}

describe('dot3121 diacritics docs + lớp âm tiết mới src', () => {
  it('scanner bắt lớp mới và thiếu dấu docs, bỏ qua cụm hợp lệ/allowlist', () => {
    expect(
      violationsIn('Tieng Viet, luoi, nguc, ngon tay, mach mau', BARE_ALL, VALID_DOCS),
    ).toEqual(expect.arrayContaining(['tieng', 'luoi', 'nguc', 'ngon', 'mach']));
    expect(
      violationsIn('benh nhan khong duoc kham, chen giua, khoa ma mo coi', BARE_ALL, VALID_DOCS),
    ).toEqual(expect.arrayContaining(['benh', 'nhan', 'khong', 'duoc', 'kham', 'chen', 'ma']));
    expect(
      violationsIn(
        'Tiếng Việt, lưỡi, ngực, ngón tay, mạch máu, bệnh nhân được khám, ' +
          'chèn giữa, khoa mã mồ côi, so sánh với doc kia, absolute cap, ' +
          'network hop, Viet HIS, co giãn, vệ tinh, huy hiệu, ma trận, thói quen, ' +
          'giai đoạn, tìm "Hong hoa" và "Quan ly nen tang"',
        BARE_ALL,
        VALID_DOCS,
      ),
    ).toEqual([]);
  });

  it('quét đủ phạm vi docs: trên 65 tệp, trên 20000 dòng', () => {
    const r = scanDocs();
    expect(r.files).toBeGreaterThan(65);
    expect(r.lines).toBeGreaterThan(20000);
  }, 60000);

  it('văn xuôi docs + root *.md: 0 thiếu dấu ngoài allowlist cụm', () => {
    expect(scanDocs().hits).toEqual([]);
  }, 60000);

  it('allowlist cụm không cũ: mọi cụm vẫn còn trong docs', () => {
    const { corpus } = scanDocs();
    for (const phrase of ALLOW_PHRASES) {
      expect(corpus, phrase).toContain(phrase);
    }
  }, 60000);

  it('CJK docs chỉ còn từ khóa dữ liệu gốc trích nguyên văn ở ROUTE-INVENTORY', () => {
    const { cjkLines, corpus } = scanDocs();
    expect(cjkLines).toHaveLength(2);
    for (const line of cjkLines) {
      expect(line.startsWith('ROUTE-INVENTORY.md:')).toBe(true);
      expect(line).toMatch(/"[\u3400-\u4dbf\u4e00-\u9fff]/);
    }
    // Đúng 2 lần xuất hiện của từ khóa 2 ký tự, không CJK khác.
    expect(corpus.match(CJK)).toHaveLength(4);
  }, 60000);

  it('toàn src chuỗi hiển thị: 0 thiếu dấu lớp mới dot-3121', () => {
    const r = scanSrcNewLayer();
    expect(r.files).toBeGreaterThan(320);
    expect(r.strings).toBeGreaterThan(10000);
    expect(r.hits).toEqual([]);
  }, 60000);

  it('sửa thiếu dấu thật dot-3121 còn nguyên, dạng trần đã hết', () => {
    const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
    expect(read('docs/views-matrix.md')).toContain('hideInTable chèn giữa');
    expect(read('docs/validation-audit-matrix.md')).toContain('khoa mã mồ côi');
    expect(read('src/middleware.ts')).toContain('không chèn được');
    expect(read('src/lib/session.ts')).toContain('không await chèn giữa');
    expect(read('src/lib/base-bff.ts')).toContain('khoa mã mồ');
    expect(read('ROUTE-INVENTORY.md')).toContain('chỉ tra ma trận');
    expect(read('docs/x21-live-coverage.md')).toContain('promote trong ma trận');
  });
});

describe('dot3121 assets favicon/manifest/icon', () => {
  it('favicon.ico: 4 mục PNG 16/32/48/64 đúng kích thước và pixel', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    const count = ico.readUInt16LE(4);
    expect(count).toBe(4);
    const sizes: number[] = [];
    let end = 0;
    for (let i = 0; i < count; i += 1) {
      const entry = 6 + i * 16;
      const size = ico[entry] === 0 ? 256 : ico[entry];
      expect(ico[entry + 1] === 0 ? 256 : ico[entry + 1]).toBe(size);
      expect(ico.readUInt16LE(entry + 6)).toBe(32); // bits per pixel
      const bytes = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      expect(offset + bytes).toBeLessThanOrEqual(ico.length);
      end = Math.max(end, offset + bytes);
      const png = decodePngBuf(ico.subarray(offset, offset + bytes));
      expect(png.width).toBe(size);
      expect(png.height).toBe(size);
      // Tâm thập trắng, nền xanh ngọc #0f766e ở giữa cạnh trái.
      expect(png.pixel(size >> 1, size >> 1)).toEqual([255, 255, 255, 255]);
      const bg = png.pixel(Math.max(1, size >> 3), size >> 1);
      expect(bg[3]).toBe(255);
      expect(Math.abs(bg[0] - 0x0f)).toBeLessThanOrEqual(2);
      expect(Math.abs(bg[1] - 0x76)).toBeLessThanOrEqual(2);
      expect(Math.abs(bg[2] - 0x6e)).toBeLessThanOrEqual(2);
      sizes.push(size);
    }
    expect(sizes).toEqual([16, 32, 48, 64]);
    expect(end).toBe(ico.length);
  });

  it('manifest: đúng tập khóa, giá trị vi-VN có dấu, icon có file thật', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as Record<string, unknown>;
    expect(Object.keys(manifest).sort()).toEqual([
      'background_color',
      'categories',
      'description',
      'dir',
      'display',
      'icons',
      'id', // dot-3143: id PWA tường minh
      'lang',
      'name',
      'scope',
      'short_name',
      'start_url',
      'theme_color',
    ]);
    expect(manifest.lang).toBe('vi-VN');
    expect(manifest.dir).toBe('ltr');
    expect(manifest.display).toBe('standalone');
    expect(manifest.scope).toBe('/');
    expect(manifest.start_url).toBe('/');
    expect(manifest.theme_color).toBe('#0f766e');
    expect(manifest.background_color).toBe('#f8fafc');
    expect(manifest.categories).toEqual(['medical', 'productivity']);
    for (const key of ['name', 'short_name', 'description']) {
      const value = String(manifest[key]);
      expect(value.match(CJK), key).toBeNull();
      expect(violationsIn(value, BARE_ALL, VALID_DOCS), key).toEqual([]);
    }
    expect(String(manifest.name)).toContain('Quản trị bệnh viện');
    expect(String(manifest.description)).toContain('quản trị bệnh viện');
    const icons = manifest.icons as Array<Record<string, string>>;
    expect(icons.map((i) => [i.src, i.sizes, i.type, i.purpose])).toEqual([
      ['/icon.svg', 'any', 'image/svg+xml', 'any'],
      ['/icon-192.png', '192x192', 'image/png', 'any'],
      ['/icon-512.png', '512x512', 'image/png', 'any'],
      ['/icon-maskable-512.png', '512x512', 'image/png', 'maskable'],
    ]);
    for (const icon of icons) {
      expect(existsSync(join(appRoot, 'public', icon.src)), icon.src).toBe(true);
    }
  });

  it('icon.svg: title/desc có dấu, 0 CJK, không tham chiếu ngoài, vùng maskable', () => {
    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    expect(svg.match(CJK)).toBeNull();
    expect(svg).toContain('viewBox="0 0 512 512"');
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-labelledby="title desc"');
    const title = svg.match(/<title id="title">([^<]+)<\/title>/)?.[1] ?? '';
    const desc = svg.match(/<desc id="desc">([^<]+)<\/desc>/)?.[1] ?? '';
    expect(title).toContain('Biểu tượng');
    expect(desc).toContain('Dấu thập y tế');
    expect(violationsIn(`${title} ${desc}`, BARE_ALL, VALID_DOCS)).toEqual([]);
    // Chỉ xmlns là URL; không href/xlink/image/script ngoài.
    expect(svg.match(/https?:\/\//g)).toHaveLength(1);
    expect(svg).not.toMatch(/href|xlink|<image|<script|@import|url\(/);
    expect(svg).toContain('fill="#0f766e"');
    expect(svg).toContain('fill="#ffffff"');
    // Thập M216 136 ... 376: góc xa tâm (256,256) nhất phải nằm
    // trong vòng an toàn maskable bán kính 40% của 512 = 204,8.
    const d = svg.match(/<path fill="#ffffff" d="([^"]+)"/)?.[1] ?? '';
    // Đường thập dùng lệnh tương đối h/v: dựng điểm tuyệt đối.
    let x = 0;
    let y = 0;
    const points: Array<[number, number]> = [];
    for (const m of d.matchAll(/([Mhv])(-?\d+)(?: (-?\d+))?/g)) {
      if (m[1] === 'M') {
        x = Number(m[2]);
        y = Number(m[3]);
      } else if (m[1] === 'h') x += Number(m[2]);
      else y += Number(m[2]);
      points.push([x, y]);
    }
    expect(points.length).toBeGreaterThan(8);
    const xs = points.map((pt) => pt[0]);
    const ys = points.map((pt) => pt[1]);
    const min = Math.min(...xs, ...ys);
    const max = Math.max(...xs, ...ys);
    expect([min, max]).toEqual([136, 376]);
    const farthest = Math.max(
      ...points.map((pt) => Math.hypot(pt[0] - 256, pt[1] - 256)),
    );
    expect(farthest).toBeLessThan(512 * 0.4);
  });

  it('layout metadata nhất quán manifest/icon/theme/lang, có dấu 0 CJK', () => {
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(layout.match(CJK)).toBeNull();
    expect(layout).toContain('<html lang="vi">');
    expect(layout).toContain("manifest: '/manifest.webmanifest'");
    expect(layout).toContain("url: '/icon.svg'");
    expect(layout).toContain("url: '/favicon.ico'");
    expect(layout).toContain("sizes: '16x16 32x32 48x48 64x64'");
    expect(layout).toContain("url: '/apple-touch-icon.png'");
    expect(layout).toContain("locale: 'vi_VN'");
    expect(layout).toContain('robots: { index: false, follow: false }');
    expect(layout).toContain("themeColor: '#0f766e'");
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as { theme_color: string; name: string };
    expect(layout).toContain(`themeColor: '${manifest.theme_color}'`);
    expect(layout).toContain(`title: '${manifest.name}'`);
  });
});
