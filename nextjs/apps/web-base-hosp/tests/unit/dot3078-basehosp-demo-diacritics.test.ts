import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3078 slice5 demo-ready dữ liệu/dấu web-base-hosp, base
 * V2.2 73200339b, tiếp dot-3067 (kịch bản demo 6 chặng) và
 * dot-3073 (audit dấu toàn src). Quy trình 6 bước: Planning
 * (quét đúng phạm vi trình diễn: 16 màn của 6 chặng + trang
 * chính + thành phần dùng chung của các màn đó + thư viện nhãn
 * menu/phân trang; đối chiếu quy ước ZZFAKE ở trang chính và
 * trang giới thiệu chặng 1) -> Review (senior tự approve: mở
 * rộng bộ âm tiết trần của dot-3073 thêm dang/chuc/giuong/
 * chan/doan/tri/he/viet — các âm tiết khi viết đúng gần như
 * luôn mang dấu mà scanner cũ chưa bắt; âm tiết hợp lệ không
 * dấu khoa/vai/trang/menu/thanh/quan/ban/bao/dung không nằm
 * trong bộ cấm; thương hiệu "Viet HIS" dot-3039 và mã tab
 * 'giuong' là identifier/tên riêng, allowlist tường minh chờ
 * parent quyết đổi thương hiệu đồng bộ Shell/manifest/gói
 * dùng chung, slice không tự đổi lẻ) -> Development (thêm ghi
 * chú ZZFAKE ngay tại thẻ số trang chính và mục lưu ý dữ liệu
 * trang giới thiệu: số lượng môi trường trình diễn có thể gồm
 * dòng giả ZZFAKE, không phải số liệu thật của bệnh viện, dọn
 * sạch đếm về không trước sử dụng thật; 0 chuỗi thiếu dấu/CJK
 * phải sửa trong phạm vi demo) -> Testing (khóa này FAIL trên
 * base ở 2 ghi chú ZZFAKE, targeted + eslint) -> Review (0 hit
 * ngoài allowlist, 0 CJK hiển thị trong phạm vi demo) ->
 * Publishing (commit cục bộ cho parent; không merge/push/
 * login/build, HO71 không đụng).
 */

// Âm tiết khi viết đúng gần như luôn mang dấu; dạng trần trong
// văn bản hiển thị = thiếu dấu (bộ dot-3073 + mở rộng dot-3078).
const BARE = new Set(
  (
    'khong duoc thong benh thuoc vien phong tien luong muc loai nhom ' +
    'phi ten ma so co don cap tru the ho ky han cong dong tu den va la ' +
    'cac mot nhung neu de ve len xuong vao kham hong nhan nguoi thai ' +
    'hoat tiet dia loi canh ket hien buoc xac bai khoan khau xuat tro ' +
    'quyen hinh lieu tat gioi tich vuc lich phien truong thieu hoan ' +
    'doi quen khoi phieu tuyen cuu huyet nhip trieu luan huong thiet ' +
    'phai chac tiep tuc chep xep loc cuoi nhieu sach kiem nhat xoa ' +
    'luu huy chon nhap long dang chuc giuong chan doan tri he viet'
  ).split(' '),
);

const ALLOWLIST: Array<{ file: string; token: string; reason: string }> = [
  {
    file: 'src/components/ChargeItemSearch.tsx',
    token: 'so',
    reason: 'ví dụ từ khóa "So kham" là tên hạng mục thật (sfxmmc), không sửa dữ liệu',
  },
  {
    file: 'src/components/ChargeItemSearch.tsx',
    token: 'kham',
    reason: 'ví dụ từ khóa "So kham" là tên hạng mục thật (sfxmmc), không sửa dữ liệu',
  },
  {
    file: 'src/components/MedicineSearch.tsx',
    token: 'hong',
    reason: 'ví dụ từ khóa "Hong hoa" là tên thuốc thật (ypmc), không sửa dữ liệu',
  },
  {
    file: 'src/components/WardBedClient.tsx',
    token: 'giuong',
    reason: "mã tab 'giuong' là identifier, nhãn hiện là 'Sơ đồ giường'",
  },
  {
    file: 'src/app/layout.tsx',
    token: 'viet',
    reason: 'thương hiệu "Viet HIS" dot-3039, chờ parent quyết đổi đồng bộ',
  },
  {
    file: 'src/components/Shell.tsx',
    token: 'viet',
    reason: 'thương hiệu "Viet HIS" dot-3039, Shell do parent giữ',
  },
  {
    file: 'src/components/LoginForm.tsx',
    token: 'viet',
    reason: 'thương hiệu "Viet HIS" dot-3039, chờ parent quyết đổi đồng bộ',
  },
  {
    file: 'src/app/login/loading.tsx',
    token: 'viet',
    reason: 'thương hiệu "Viet HIS" dot-3039, chờ parent quyết đổi đồng bộ',
  },
];

// 16 màn của kịch bản demo 6 chặng dot-3067 (thư mục route,
// chỉ tệp ngay trong thư mục, không gồm route con ngoài demo).
const DEMO_ROUTE_DIRS = [
  'src/app/login',
  'src/app/gioi-thieu',
  'src/app/to-chuc',
  'src/app/to-chuc/khoa-phong',
  'src/app/to-chuc/nhan-vien',
  'src/app/to-chuc/nguoi-dung',
  'src/app/to-chuc/vai-tro',
  'src/app/to-chuc/phan-quyen',
  'src/app/to-chuc/menu',
  'src/app/du-lieu-co-ban/thuoc',
  'src/app/du-lieu-co-ban/chan-doan',
  'src/app/thanh-toan/hang-muc-phi',
  'src/app/thanh-toan/giuong-benh',
  'src/app/thong-bao',
  'src/app/he-thong/tu-van',
];

const DEMO_SHARED_FILES = [
  'src/app/page.tsx',
  'src/app/layout.tsx',
  'src/components/Shell.tsx',
  'src/components/LoginForm.tsx',
  'src/components/DynamicMenuNav.tsx',
  'src/components/BaseCrudClient.tsx',
  'src/components/CatalogClient.tsx',
  'src/components/BaseDot160Tools.tsx',
  'src/components/DiagnoseLookup.tsx',
  'src/components/WardBedClient.tsx',
  'src/components/NoticeCenter.tsx',
  'src/components/NoticeRealtime.tsx',
  'src/components/NoticeSendForm.tsx',
  'src/components/VisitNumChart.tsx',
  'src/components/DataStates.tsx',
  'src/components/LogoutButton.tsx',
  'src/components/ChargeItemSearch.tsx',
  'src/components/MedicineSearch.tsx',
  'src/lib/pagination.ts',
  'src/lib/dynamic-menu.ts',
  'src/lib/identity-text.ts',
  'src/lib/audit-display.ts',
  'src/lib/culture.ts',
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
  const words = clean(text).match(/[\p{L}]+/gu) ?? [];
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
  files: number;
  strings: number;
} | null = null;

function demoFiles(): string[] {
  const out = new Set<string>();
  for (const rel of DEMO_SHARED_FILES) {
    if (existsSync(join(appRoot, rel))) out.add(rel);
  }
  for (const dir of DEMO_ROUTE_DIRS) {
    for (const name of readdirSync(join(appRoot, dir))) {
      if (/\.(ts|tsx)$/.test(name)) out.add(`${dir}/${name}`);
    }
  }
  return [...out].sort();
}

function scan() {
  if (cached) return cached;
  const hits: Hit[] = [];
  const cjk: Hit[] = [];
  let strings = 0;
  const files = demoFiles();
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  for (const rel of files) {
    const raw = readFileSync(join(appRoot, rel), 'utf8');
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    const check = (s: string, index: number) => {
      strings += 1;
      const line = code.slice(0, index).split('\n').length;
      const tokens = violationsIn(s);
      if (tokens.length > 0) {
        hits.push({ file: rel, line, tokens, text: s.trim().slice(0, 120) });
      }
      if (/[\u4e00-\u9fff]/.test(s)) {
        cjk.push({ file: rel, line, tokens: ['cjk'], text: s.trim().slice(0, 120) });
      }
    };
    for (const m of code.matchAll(stringRe)) {
      const s = m[0].slice(1, -1);
      if (s.length >= 2) check(s, m.index);
    }
    if (rel.endsWith('.tsx')) {
      for (const m of code.matchAll(jsxRe)) {
        const s = m[1].replace(/\s+/g, ' ').trim();
        // dot-3078: ngoặc đơn trong chữ hiển thị ("(Base HOSP)")
        // không còn làm scanner bỏ qua cả đoạn JSX như dot-3073.
        if (s.length < 2 || /[=;]|const |useState|useRef|Promise/.test(s)) {
          continue;
        }
        check(s, m.index);
      }
    }
  }
  cached = { hits, cjk, files: files.length, strings };
  return cached;
}

describe('dot3078 demo 6 chặng + trang chính: dấu, CJK, ZZFAKE', () => {
  it('scanner bắt âm tiết trần mở rộng, bỏ qua âm tiết hợp lệ không dấu', () => {
    expect(violationsIn('Dang nhap he thong quan tri')).toEqual(
      expect.arrayContaining(['dang', 'nhap', 'he', 'thong', 'tri']),
    );
    expect(violationsIn('To chuc khoa phong, chan doan giuong benh')).toEqual(
      expect.arrayContaining(['chuc', 'chan', 'doan', 'giuong', 'benh']),
    );
    expect(
      violationsIn(
        'Khoa / Phòng · Vai trò · Trang sau · Menu nhanh · Thanh toán · ' +
          'Tổng quan · quan hệ · ban đầu · bao gồm · nội dung · khoa cha',
      ),
    ).toEqual([]);
    expect(
      violationsIn('Đăng nhập hệ thống quản trị, tổ chức khoa/phòng, chẩn đoán giường bệnh'),
    ).toEqual([]);
  });

  it('quét đủ phạm vi demo: trên 50 tệp và trên 5000 chuỗi', () => {
    const { files, strings } = scan();
    expect(files).toBeGreaterThan(50);
    expect(strings).toBeGreaterThan(5000);
  }, 60000);

  it('0 chuỗi thiếu dấu ngoài allowlist, 0 CJK hiển thị trong phạm vi demo', () => {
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

  it('allowlist không stale', () => {
    const { hits } = scan();
    for (const a of ALLOWLIST) {
      expect(
        hits.some((h) => h.file === a.file && h.tokens.includes(a.token)),
        `${a.file} ${a.token}: ${a.reason}`,
      ).toBe(true);
    }
  }, 60000);

  it('trang chính ghi rõ số lượng có thể gồm dòng giả ZZFAKE', () => {
    const home = readFileSync(join(appRoot, 'src/app/page.tsx'), 'utf8');
    expect(home).toContain('data-testid="home-zzfake-note"');
    expect(home).toContain('có thể gồm các dòng dữ liệu giả mang dấu');
    expect(home).toContain('không phải số liệu thật của bệnh viện');
    expect(home).toContain('đếm về không trước khi đưa vào sử dụng thật');
  });

  it('trang giới thiệu chặng 1 nói rõ quy ước ZZFAKE', () => {
    const about = readFileSync(
      join(appRoot, 'src/app/gioi-thieu/page.tsx'),
      'utf8',
    );
    // dot-3094: dot-3079 viết lại trang giới thiệu, ghi chú ZZFAKE
    // còn nguyên ý với wording mới (không còn testid cũ).
    expect(about).toContain('là dữ liệu giả có đánh dấu');
    expect(about).toContain('để trình diễn và kiểm thử, không phải dữ liệu thật của bệnh viện');
    expect(about).toContain('toàn bộ ZZFAKE được dọn sạch đếm về không trước khi triển khai thật');
    expect(about).toContain('dữ liệu thật chỉ nhập khi triển khai tại bệnh viện');
  });

  it('kịch bản demo 6 chặng giữ đủ chặng và mục ZZFAKE từng chặng', () => {
    const script = readFileSync(
      join(appRoot, 'docs/kich-ban-demo-6-chang-dot3067.md'),
      'utf8',
    );
    for (const stage of [
      'Chặng 1 — Đăng nhập và trang chủ',
      'Chặng 2 — Tổ chức, con người và phân quyền',
      'Chặng 3 — Dữ liệu cơ bản dùng chung',
      'Chặng 4 — Thanh toán: hạng mục phí và giường bệnh',
      'Chặng 5 — Thông báo và hội chẩn',
      'Chặng 6 — Kết, khung điện thoại và bước tiếp theo',
    ]) {
      expect(script, stage).toContain(stage);
    }
    expect(script.match(/ZZFAKE/g)?.length ?? 0).toBeGreaterThan(10);
    expect(relative(appRoot, join(appRoot, 'docs'))).toBe('docs');
  });
});
