import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateSync } from 'node:zlib';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { middleware } from '@/middleware';

/**
 * dot-3115 slice3 diacritics/assets web-base-hosp (portal đầu
 * tiên), base V2.2 d5aba8605, tiếp dot-3109 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt hiển thị phải có dấu).
 * Quy trình 6 bước: Planning (các khóa dot-3059..3109 chỉ quét
 * src/app + src/components; src/lib 142 tệp + middleware chưa
 * từng vào quét dấu/CJK dù chứa thông báo lỗi BFF hiển thị cho
 * người dùng; assets chỉ có SVG+ICO nên iOS apple-touch, cài
 * PWA và ảnh OG không nhận được; không login/POST/build, HO71
 * không đụng) -> Review (senior tự approve: mở quét hợp nhất
 * bộ âm tiết dot-3094+dot-3103 sang src/lib+middleware, thêm
 * lớp âm tiết mới dot-3115 quét toàn src, CJK 0 trên toàn src
 * kể cả comment; hit thật duy nhất là từ khóa CJK trong comment
 * src/lib/manage-api.ts — viết lại bằng nghĩa tiếng Việt, nguyên
 * văn giữ ở e2e dot81; description metadata trùng chữ "Cổng
 * Base HOSP cổng mới" sửa thành "Cổng Base HOSP:"; sinh PNG
 * 192/512 bo góc + maskable 512 nền đầy + apple-touch 180 nền
 * đầy từ đúng hình học icon.svg, manifest/layout khai PNG,
 * middleware exempt exact-match 4 PNG như dot-3050, không mở
 * prefix; âm tiết hợp lệ không dấu tham/in/an/sung/mang/chia
 * không vào bộ cấm) -> Development (sửa manage-api comment,
 * layout description/apple/OG, manifest icons, middleware
 * exempt, cập nhật khóa dot-3039/dot-3109 theo bộ asset mới,
 * thêm khóa này) -> Testing (targeted dot3115 + dot3109 +
 * dot3103 + dot3094 + dot3050 + dot3039 + dot3055, eslint tệp
 * sửa) -> Review (0 hit ngoài allowlist — allowlist rỗng cho
 * bề mặt mới, PNG đúng kích thước/pixel, biến thể lạ fail-closed)
 * -> Publishing (commit cục bộ cho parent; không merge/push/
 * login/POST, HO71 không đụng).
 *
 * Residual, không bịa: thương hiệu "Viet HIS" chờ parent quyết
 * đổi đồng bộ; tên tổ chức mẫu CJK nằm ở dữ liệu DB demo, chờ
 * tên bệnh viện thật do user cấp — không sửa giả trong mã.
 */

// Hợp nhất bộ âm tiết trần dot-3094 (đã gồm 3059/3073/3078).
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
  'nuoc phap pho phuong quoc rat ruot sua tach tap thac them thoi ' +
  'thon thuy tiem toc toi tot tren truoc tuoi xau';
// Lớp dot-3103 (bỏ "giai": "giai đoạn" đúng không dấu).
const BARE_3103 =
  'uong trua ghe bep quat lop vo chong chau tuan mau nau xam dai ' +
  'rong hep nhe om lanh ngua chay choi doc khoc buon nha com chao ' +
  'bun thit tom muoi ot ruou ke chinh von tam chuyen hang hen dan ' +
  'vet luoi luyen luat hoach sam hop khach nen roi nua bot ben ' +
  'nhuc chet chien luoc hap nuong xao van';
// Lớp mới dot-3115: âm tiết viết đúng gần như luôn mang dấu mà
// các lớp trước chưa bắt; dạng trần không phải âm tiết hợp lệ.
const NEW_3115 =
  'hon kia dat giat nhay giu goi noi dua thia khan bac nui vuon ' +
  'goc uot gio phut chin nghin luot tho bon tran bang phu huu ' +
  'khuyet ngheo tuong nguyen viec phe moc tong sap tom';
const BARE_ALL = new Set(`${BARE_3094} ${BARE_3103} ${NEW_3115}`.split(' '));
const BARE_NEW = new Set(NEW_3115.split(' '));

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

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

function violationsIn(text: string, bare: Set<string>): string[] {
  const t = text
    .replace(/trơn tru/gi, 'trơn')
    .replace(/\bma trận\b/gi, 'trận')
    .replace(/diễn chay/gi, 'diễn')
    .replace(/giai đoạn/gi, 'giai');
  const words = clean(t).match(/[\p{L}]+/gu) ?? [];
  const out: string[] = [];
  for (const w of words) {
    if (/^[A-Za-z]+$/.test(w) && bare.has(w.toLowerCase())) {
      out.push(w.toLowerCase());
    }
  }
  return [...new Set(out)];
}

function walk(dir: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== 'node_modules' && name !== '.next') walk(p, out);
    } else if (/\.(ts|tsx)$/.test(name)) {
      out.push(p);
    }
  }
}

interface ScanResult {
  libHits: string[];
  newHits: string[];
  cjk: string[];
  srcFiles: number;
  libFiles: number;
  libStrings: number;
}

let cached: ScanResult | null = null;

function scan(): ScanResult {
  if (cached) return cached;
  const libHits: string[] = [];
  const newHits: string[] = [];
  const cjk: string[] = [];
  let libStrings = 0;

  const srcPaths: string[] = [];
  walk(join(appRoot, 'src'), srcPaths);
  srcPaths.sort();
  const libPaths = srcPaths.filter(
    (p) =>
      relative(appRoot, p).startsWith('src/lib/') ||
      relative(appRoot, p) === 'src/middleware.ts',
  );

  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;

  for (const path of srcPaths) {
    const rel = relative(appRoot, path);
    const raw = readFileSync(path, 'utf8');
    raw.split('\n').forEach((line, i) => {
      if (CJK.test(line)) cjk.push(`${rel}:${i + 1} ${line.trim().slice(0, 100)}`);
    });
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    const isLib = libPaths.includes(path);
    const check = (s: string, index: number) => {
      const line = code.slice(0, index).split('\n').length;
      const nv = violationsIn(s, BARE_NEW);
      if (nv.length > 0) {
        newHits.push(`${rel}:${line} [${nv.join(',')}] ${s.trim().slice(0, 100)}`);
      }
      if (isLib) {
        libStrings += 1;
        const av = violationsIn(s, BARE_ALL);
        if (av.length > 0) {
          libHits.push(`${rel}:${line} [${av.join(',')}] ${s.trim().slice(0, 100)}`);
        }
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

  cached = {
    libHits,
    newHits,
    cjk,
    srcFiles: srcPaths.length,
    libFiles: libPaths.length,
    libStrings,
  };
  return cached;
}

/** Giải mã PNG RGBA 8-bit tối thiểu để kiểm pixel thật. */
function decodePng(path: string): {
  width: number;
  height: number;
  pixel: (x: number, y: number) => number[];
} {
  const buf = readFileSync(path);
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
      expect(data[8]).toBe(8); // bit depth
      expect(data[9]).toBe(6); // color type RGBA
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

describe('dot3115 diacritics mở rộng src/lib + lớp âm tiết mới', () => {
  it('scanner bắt lớp mới dot-3115, bỏ qua âm tiết hợp lệ không dấu', () => {
    expect(
      violationsIn('Benh nhan hon sot, khong giu duoc viec, dat lich hen', BARE_NEW),
    ).toEqual(expect.arrayContaining(['hon', 'giu', 'viec', 'dat']));
    expect(
      violationsIn('Nui vuon, goc pho, tran nha, bang cap, tuong lai', BARE_NEW),
    ).toEqual(expect.arrayContaining(['nui', 'vuon', 'goc', 'tran', 'bang', 'tuong']));
    expect(
      violationsIn(
        'Bệnh nhân hơn sốt, giữ việc, đặt lịch hẹn, núi vườn, góc phố, ' +
          'trần nhà, bằng cấp, tương lai, tham số, in ấn, an toàn, bổ sung, ' +
          'mang dấu, chia sẻ, trình diễn chay trong giai đoạn mới',
        BARE_NEW,
      ),
    ).toEqual([]);
  });

  it('quét đủ phạm vi: trên 320 tệp src, 140 tệp lib+middleware, 10000 chuỗi lib', () => {
    const r = scan();
    expect(r.srcFiles).toBeGreaterThan(320);
    expect(r.libFiles).toBeGreaterThanOrEqual(140);
    expect(r.libStrings).toBeGreaterThan(10000);
  }, 60000);

  it('src/lib + middleware: 0 thiếu dấu hợp nhất dot-3094+3103+3115, allowlist rỗng', () => {
    expect(scan().libHits).toEqual([]);
  }, 60000);

  it('toàn src: 0 thiếu dấu lớp mới dot-3115 và 0 CJK kể cả comment', () => {
    const r = scan();
    expect(r.newHits).toEqual([]);
    expect(r.cjk).toEqual([]);
  }, 60000);
});

describe('dot3115 assets PNG cho iOS/PWA/OG', () => {
  it.each([
    ['public/icon-192.png', 192, true],
    ['public/icon-512.png', 512, true],
    ['public/icon-maskable-512.png', 512, false],
    ['public/apple-touch-icon.png', 180, false],
  ])('%s: PNG %ipx, tâm trắng, góc đúng bo/nền đầy', (rel, size, rounded) => {
    const png = decodePng(join(appRoot, rel));
    expect(png.width).toBe(size);
    expect(png.height).toBe(size);
    // Tâm thập trắng, điểm nền xanh biển đậm #073b5c (dot-3342).
    expect(png.pixel(size >> 1, size >> 1)).toEqual([255, 255, 255, 255]);
    const bg = png.pixel(size >> 3, size >> 1);
    expect(bg[3]).toBe(255);
    expect(Math.abs(bg[0] - 0x07)).toBeLessThanOrEqual(2);
    expect(Math.abs(bg[1] - 0x3b)).toBeLessThanOrEqual(2);
    expect(Math.abs(bg[2] - 0x5c)).toBeLessThanOrEqual(2);
    // Góc: bo góc trong suốt, nền đầy (maskable/apple) xanh biển đậm.
    const corner = png.pixel(0, 0);
    if (rounded) expect(corner[3]).toBe(0);
    else expect(corner).toEqual([0x07, 0x3b, 0x5c, 255]);
  });

  it('manifest/layout khai PNG, description không trùng chữ, có dấu', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as { icons: Array<{ src: string }> };
    for (const icon of manifest.icons) {
      expect(existsSync(join(appRoot, 'public', icon.src)), icon.src).toBe(true);
    }
    expect(manifest.icons.map((i) => i.src)).toEqual([
      '/icon.svg',
      '/icon-192.png',
      '/icon-512.png',
      '/icon-maskable-512.png',
    ]);

    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(layout).toContain("url: '/apple-touch-icon.png'");
    expect(layout).toContain("sizes: '180x180'");
    expect(layout).toContain("url: '/icon-512.png'");
    expect(layout).toContain('Cổng Base HOSP: quản trị bệnh viện');
    expect(layout).not.toContain('Cổng Base HOSP cổng mới');
    expect(layout).not.toMatch(CJK);
  });

  it.each([
    '/icon-192.png',
    '/icon-512.png',
    '/icon-maskable-512.png',
    '/apple-touch-icon.png',
  ])('khách GET %s: middleware qua thẳng, không rewrite /login', (path) => {
    const res = middleware(
      new NextRequest(`http://127.0.0.1:3533${path}`, {
        headers: { host: '127.0.0.1:3533' },
      }),
    );
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
    expect(res.headers.get('location')).toBeNull();
    expect(res.status).toBe(200);
  });

  it.each(['/icon-512.png.evil', '/ICON-512.PNG', '/apple-touch-icon.png.bak'])(
    'biến thể lạ %s của khách: fail-closed về handler /login, không mở prefix',
    (path) => {
      const res = middleware(
        new NextRequest(`http://127.0.0.1:3533${path}`, {
          headers: { host: '127.0.0.1:3533' },
        }),
      );
      expect(res.headers.get('x-middleware-rewrite')).toContain(
        '/api/legacy-redirect',
      );
      expect(res.headers.get('x-middleware-request-x-guest-login-next')).toBe(path);
    },
  );
});
