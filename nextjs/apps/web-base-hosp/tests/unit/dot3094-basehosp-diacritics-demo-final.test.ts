import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3094 slice5 demo-ready cuối web-base-hosp, base V2.2
 * 83ea59d50, tiếp dot-3059/dot-3073/dot-3078 (lệnh user
 * 2026-12-29: mọi nội dung tiếng Việt hiển thị phải có dấu).
 * Quy trình 6 bước: Planning (quét tĩnh toàn bộ bề mặt demo:
 * src/app + src/components đệ quy — chuỗi literal gồm
 * placeholder/title/aria-label/thông báo lỗi/metadata, chữ JSX
 * gồm trang error/loading/not-found/forbidden — cộng docs
 * demo/kịch bản và public/manifest.webmanifest; không đổi
 * identifier/key/route/API field/testid, không login/POST/DB)
 * -> Review (senior tự approve: hợp nhất bộ âm tiết trần của
 * dot-3078 + EXTRA dot-3059 và mở rộng 59 âm tiết lớp mới mà
 * ba scanner trước chưa bắt — bien/bua/bung/buong/buu/cach/
 * chen/chuong/dap/dau/dem/dep/dich/diem/dieu/duc/duoi/duong/
 * ghep/giam/gui/hieu/hoc/huyen/khoang/khoe/kip/lac/luc/lung/
 * manh/mat/mieng/muon/nang/nong/nu/nuoc/phap/pho/phuong/
 * quoc/rat/ruot/sua/tach/tap/thac/them/thoi/thon/thuy/tiem/
 * toc/toi/tot/tren/truoc/tuoi/xau; loại "tang" vì "tang lễ"
 * là từ đúng không dấu, "tru" trong "trơn tru" là từ đúng;
 * âm tiết hợp lệ không dấu khoa/trang/danh/chung/quan/ban/
 * bao/dung/thanh/gia/hoa không nằm trong bộ cấm; allowlist
 * tường minh: thương hiệu "Viet HIS" chờ parent quyết đổi
 * đồng bộ, ví dụ từ khóa dữ liệu thật "So kham"/"Hong hoa",
 * mã tab/id 'giuong'/'thuoc' là identifier) -> Development
 * (0 chuỗi hiển thị phải sửa: audit sạch ngoài allowlist,
 * chỉ thêm khóa này và cập nhật assertion dot-3078 đã stale
 * sau khi dot-3079 viết lại trang giới thiệu — ghi chú ZZFAKE
 * còn nguyên ý, wording mới; 0 CJK trên bề mặt quét kể cả
 * comment) ->
 * Testing (targeted dot3094+dot3073+dot3078+dot3059, eslint
 * tệp sửa, scanner tự chứng minh bắt mẫu sai lớp mới) ->
 * Review (0 hit ngoài allowlist, allowlist không stale) ->
 * Publishing (commit cục bộ cho parent; không merge/push/
 * login/build, HO71 không đụng).
 *
 * Residual, không bịa: tên tổ chức mẫu CJK nằm ở dữ liệu DB
 * demo (không có trong mã/docs bề mặt demo), chờ tên bệnh
 * viện thật do user cấp; thương hiệu "Viet HIS" chờ parent
 * quyết đổi đồng bộ Shell/manifest/gói dùng chung.
 */

// Bộ âm tiết trần dot-3078 (đã gồm dot-3073).
const BARE_3078 =
  'khong duoc thong benh thuoc vien phong tien luong muc loai nhom ' +
  'phi ten ma so co don cap tru the ho ky han cong dong tu den va la ' +
  'cac mot nhung neu de ve len xuong vao kham hong nhan nguoi thai ' +
  'hoat tiet dia loi canh ket hien buoc xac bai khoan khau xuat tro ' +
  'quyen hinh lieu tat gioi tich vuc lich phien truong thieu hoan ' +
  'doi quen khoi phieu tuyen cuu huyet nhip trieu luan huong thiet ' +
  'phai chac tiep tuc chep xep loc cuoi nhieu sach kiem nhat xoa ' +
  'luu huy chon nhap long dang chuc giuong chan doan tri he viet';

// Bộ EXTRA dot-3059.
const EXTRA_3059 =
  'loi benh nhan vien muc loai nhom phat thuong thue nhieu nho ' +
  'thap cham som xet nghiem chup sieu huyet nhiet sot kham chua ' +
  'phau thuat cuu hiem tat xay duyet yeu cau phan gop xep hong ' +
  'soat khuan giay phep thau ngan bach trach nhiem trinh ' +
  'xuat huan nghien kien tien tuc lien truc tuyen thuc dinh cuoc ' +
  'chieu thoai ung mem du lieu tinh rieng vat thiet suc hoi ' +
  'rang mui phoi tieu tiet nieu xuong khop noi mien truyen nhiem ' +
  'buou phuc chuc boi nghiep hanh thau sach toan kiem niem yet ' +
  'cong cuu kien trinh tuc thong dien xac nhan ' +
  'chuc nghiep dinh cong thuc thuong lien dien thoai phan mem ' +
  'thong tinh quyen rieng dong ngoai giua moi';

// Lớp mới dot-3094: âm tiết khi viết đúng gần như luôn mang
// dấu mà dot-3059/3073/3078 chưa bắt (59 âm tiết).
const NEW_3094 =
  'bien bua bung buong buu cach chen chuong dap dau dem dep dich ' +
  'diem dieu duc duoi duong ghep giam gui hieu hoc huyen khoang ' +
  'khoe kip lac luc lung manh mat mieng muon nang nong nu nuoc ' +
  'phap pho phuong quoc rat ruot sua tach tap thac them thoi ' +
  'thon thuy tiem toc toi tot tren truoc tuoi xau';

const BARE = new Set(
  `${BARE_3078} ${EXTRA_3059} ${NEW_3094}`.split(' '),
);

const ALLOWLIST: Array<{ file: string; token: string; reason: string }> = [
  { file: 'src/app/layout.tsx', token: 'viet', reason: 'thương hiệu "Viet HIS", chờ parent quyết đổi đồng bộ' },
  { file: 'src/app/loading.tsx', token: 'viet', reason: 'thương hiệu "Viet HIS", chờ parent quyết đổi đồng bộ' },
  { file: 'src/app/login/loading.tsx', token: 'viet', reason: 'thương hiệu "Viet HIS", chờ parent quyết đổi đồng bộ' },
  { file: 'src/components/LoginForm.tsx', token: 'viet', reason: 'thương hiệu "Viet HIS", chờ parent quyết đổi đồng bộ' },
  { file: 'src/components/Shell.tsx', token: 'viet', reason: 'thương hiệu "Viet HIS", Shell do parent giữ' },
  { file: 'public/manifest.webmanifest', token: 'viet', reason: 'thương hiệu "Viet HIS" trong manifest, chờ parent quyết đổi đồng bộ' },
  { file: 'docs/demo-ready-audit-dot3055.md', token: 'viet', reason: 'docs nhắc thương hiệu "Viet HIS" như tồn đọng' },
  { file: 'src/components/ChargeItemSearch.tsx', token: 'so', reason: 'ví dụ từ khóa "So kham" là tên hạng mục thật, không sửa dữ liệu' },
  { file: 'src/components/ChargeItemSearch.tsx', token: 'kham', reason: 'ví dụ từ khóa "So kham" là tên hạng mục thật, không sửa dữ liệu' },
  { file: 'src/components/MedicineSearch.tsx', token: 'hong', reason: 'ví dụ từ khóa "Hong hoa" là tên thuốc thật, không sửa dữ liệu' },
  { file: 'src/app/to-chuc/to-hop/combination-config.ts', token: 'thuoc', reason: "id tab 'thuoc' là identifier, nhãn hiện có dấu" },
  { file: 'src/components/WardBedClient.tsx', token: 'giuong', reason: "mã tab 'giuong' là identifier, nhãn hiện là 'Sơ đồ giường'" },
];

const appRoot = join(__dirname, '..', '..');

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

function violationsIn(text: string): string[] {
  // "trơn tru" là cụm đúng không dấu ở "tru"; "ma trận" là cụm
  // đúng không dấu ở "ma" (dot-3109: docs demo go/no-go mới
  // dùng "ma trận 461/461 mục" bị bắt nhầm vì "ma" nằm trong
  // bộ cấm cho "mã"). Chỉ bỏ khi "trận" có dấu đúng, nên dạng
  // trần "ma tran" vẫn bị bắt.
  const t = text.replace(/trơn tru/gi, 'trơn').replace(/\bma trận\b/gi, 'trận');
  const words = clean(t).match(/[\p{L}]+/gu) ?? [];
  const out: string[] = [];
  for (const w of words) {
    if (/^[A-Za-z]+$/.test(w) && BARE.has(w.toLowerCase())) {
      out.push(w.toLowerCase());
    }
  }
  return [...new Set(out)];
}

interface Hit {
  file: string;
  line: number;
  tokens: string[];
  text: string;
}

let cached: {
  hits: Hit[];
  cjk: Hit[];
  srcFiles: number;
  strings: number;
  docFiles: number;
  docLines: number;
} | null = null;

function walk(dir: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== 'node_modules') walk(p, out);
    } else if (/\.(ts|tsx)$/.test(name)) {
      out.push(p);
    }
  }
}

function scan() {
  if (cached) return cached;
  const hits: Hit[] = [];
  const cjk: Hit[] = [];
  let strings = 0;

  const srcPaths: string[] = [];
  walk(join(appRoot, 'src/app'), srcPaths);
  walk(join(appRoot, 'src/components'), srcPaths);
  srcPaths.sort();

  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  const cjkRe = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

  for (const path of srcPaths) {
    const rel = relative(appRoot, path);
    const raw = readFileSync(path, 'utf8');
    // CJK kiểm trên toàn tệp thô, kể cả comment.
    raw.split('\n').forEach((line, i) => {
      if (cjkRe.test(line)) {
        cjk.push({ file: rel, line: i + 1, tokens: ['cjk'], text: line.trim().slice(0, 120) });
      }
    });
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    const check = (s: string, index: number) => {
      strings += 1;
      const tokens = violationsIn(s);
      if (tokens.length > 0) {
        hits.push({
          file: rel,
          line: code.slice(0, index).split('\n').length,
          tokens,
          text: s.trim().slice(0, 120),
        });
      }
    };
    for (const m of code.matchAll(stringRe)) {
      const s = m[0].slice(1, -1);
      if (s.length >= 2) check(s, m.index);
    }
    if (rel.endsWith('.tsx')) {
      for (const m of code.matchAll(jsxRe)) {
        const s = m[1].replace(/\s+/g, ' ').trim();
        if (s.length < 2 || /[=;]|const |useState|useRef|Promise/.test(s)) {
          continue;
        }
        check(s, m.index);
      }
    }
  }

  // Docs demo/kịch bản + manifest: prose theo dòng.
  const docNames = readdirSync(join(appRoot, 'docs'))
    .filter((n) => /^(demo|kich-ban)/.test(n) && n.endsWith('.md'))
    .sort();
  const proseFiles = [
    ...docNames.map((n) => `docs/${n}`),
    'public/manifest.webmanifest',
  ];
  let docLines = 0;
  for (const rel of proseFiles) {
    const raw = readFileSync(join(appRoot, rel), 'utf8');
    raw.split('\n').forEach((line, i) => {
      docLines += 1;
      if (cjkRe.test(line)) {
        cjk.push({ file: rel, line: i + 1, tokens: ['cjk'], text: line.trim().slice(0, 120) });
      }
      const tokens = violationsIn(line);
      if (tokens.length > 0) {
        hits.push({ file: rel, line: i + 1, tokens, text: line.trim().slice(0, 120) });
      }
    });
  }

  cached = {
    hits,
    cjk,
    srcFiles: srcPaths.length,
    strings,
    docFiles: docNames.length,
    docLines,
  };
  return cached;
}

describe('dot3094 audit cuối dấu/CJK bề mặt demo web-base-hosp', () => {
  it('scanner bắt lớp âm tiết mới dot-3094, bỏ qua từ hợp lệ không dấu', () => {
    expect(
      violationsIn('Tuoi cua benh nhan, dieu tri noi tru, hoc van, que quan'),
    ).toEqual(expect.arrayContaining(['tuoi', 'dieu', 'benh', 'nhan', 'tri']));
    expect(
      violationsIn('Phuong xa, duong pho, so dien thoai, buu chinh'),
    ).toEqual(expect.arrayContaining(['phuong', 'duong', 'pho', 'buu']));
    expect(
      violationsIn('Them moi, sua doi, xoa bo, gui thong bao truoc khi ket thuc'),
    ).toEqual(expect.arrayContaining(['them', 'moi', 'sua', 'gui', 'truoc']));
    expect(
      violationsIn(
        'Tuổi của bệnh nhân, điều trị nội trú, phường xã, đường phố, ' +
          'số điện thoại, thêm mới, sửa đổi, gửi thông báo trước khi kết thúc',
      ),
    ).toEqual([]);
    // Từ hợp lệ không dấu và cụm đúng "trơn tru"/"tang lễ".
    expect(
      violationsIn(
        'Khoa cha · Trang sau · danh sách · chung · quan hệ · ban đầu · ' +
          'bao gồm · nội dung · thanh toán · giá trị · hóa đơn · ' +
          'trình diễn trơn tru · nhà tang lễ',
      ),
    ).toEqual([]);
    expect(violationsIn('trình diễn trơn tru, nhà tang lễ')).toEqual([]);
    // dot-3109: "ma trận" đúng chính tả không bị bắt nhầm,
    // nhưng "ma tran" trần và "ma nhan vien" vẫn bị bắt.
    expect(violationsIn('Ma trận rà soát 461/461 mục')).toEqual([]);
    expect(violationsIn('ma tran ra soat')).toContain('ma');
    expect(violationsIn('nhập ma nhan vien')).toContain('ma');
  });

  it('quét đủ phạm vi: trên 180 tệp src, 14000 chuỗi, 6 docs demo/kịch bản', () => {
    const { srcFiles, strings, docFiles, docLines } = scan();
    expect(srcFiles).toBeGreaterThan(180);
    expect(strings).toBeGreaterThan(14000);
    expect(docFiles).toBeGreaterThanOrEqual(6);
    expect(docLines).toBeGreaterThan(1000);
  }, 60000);

  it('0 chuỗi thiếu dấu ngoài allowlist và 0 CJK trên bề mặt demo', () => {
    const { hits, cjk } = scan();
    const bad = hits.filter(
      (h) =>
        !h.tokens.every((t) =>
          ALLOWLIST.some((a) => a.file === h.file && a.token === t),
        ),
    );
    expect(
      bad.map((h) => `${h.file}:${h.line} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
    expect(cjk.map((h) => `${h.file}:${h.line} ${h.text}`)).toEqual([]);
  }, 60000);

  it('allowlist không stale: mọi mục còn hit thật', () => {
    const { hits } = scan();
    for (const a of ALLOWLIST) {
      expect(
        hits.some((h) => h.file === a.file && h.tokens.includes(a.token)),
        `${a.file} ${a.token}: ${a.reason}`,
      ).toBe(true);
    }
  }, 60000);
});
