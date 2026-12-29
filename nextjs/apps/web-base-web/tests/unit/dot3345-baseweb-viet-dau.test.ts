import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3345 slice 3/6 audit tiếng Việt có dấu + CJK 0 cho
 * web-base-web, base V2.2 2a59fdec6. Quy trình 6 bước:
 * Planning (quét toàn bộ string literal + JSX text trong
 * src bằng lexer riêng, gồm template literal, placeholder/
 * title/aria-label, thông báo lỗi lib/API route, metadata,
 * trang error/not-found/login; không đổi identifier/key/
 * route/API field/testid, không đụng globals.css/Shell.tsx)
 * -> Review (senior tự approve: dùng bộ âm tiết trần của
 * dot-3073 web-base-hosp, bổ sung xet/nghiem/ngoai; âm tiết
 * hợp lệ không dấu khoa/cha/theo/khu/trang/chung/xem/nhanh/
 * khung/sau/trong/danh/vai/vui/ngay/thang/gia/vi/chu/di/
 * thu/chi/tra/quan/kho/thanh/trung không nằm trong bộ cấm;
 * allowlist rõ ví dụ từ khóa là tên dữ liệu thật lưu không
 * dấu trong DB gốc "Phi xet nghiem"/"So kham ngoai tru" —
 * sửa thành có dấu thì từ khóa ví dụ không còn khớp dữ liệu
 * khi tìm, cùng quyết định dot-2059/dot-3073) ->
 * Development (sửa 4 chuỗi hiển thị viết tắt thiếu dấu
 * "VD:" -> "Ví dụ:" ở ChargeFeeBrowse x2 + danh-muc-thuoc
 * x2, cập nhật khóa dot-2059; còn lại audit sạch, 0 CJK) ->
 * Testing (targeted vitest dot3345 + dot2059, scanner tự
 * chứng minh bắt mẫu sai) -> Review (0 hit ngoài allowlist,
 * 0 CJK trong chuỗi hiển thị, placeholder ví dụ khóa danh
 * sách) -> Publishing (commit local cho parent; không
 * merge/push/build, HO71 không đụng).
 *
 * Residual đã biết, không bịa nghĩa: Email/Fax/WeChat/
 * ICD-10/BHYT là tên trường/thương hiệu/viết tắt chuẩn;
 * slug route, testid, mã action API là identifier, giữ
 * nguyên. Tên chẩn đoán tiếng Trung là dữ liệu gốc trả về
 * lúc chạy, không nằm trong chuỗi hiển thị của mã nguồn.
 */

// Âm tiết khi viết đúng gần như luôn mang dấu; dạng trần
// trong văn bản hiển thị = thiếu dấu.
const BARE = new Set(
  (
    'khong duoc thong benh thuoc vien phong tien luong muc loai nhom ' +
    'phi ten ma so co don cap tru the ho ky han cong dong tu den va la ' +
    'cac mot nhung neu de ve len xuong vao kham hong nhan nguoi thai ' +
    'hoat tiet dia loi canh ket hien buoc xac bai khoan khau xuat tro ' +
    'quyen hinh lieu tat gioi tich vuc lich phien truong thieu hoan ' +
    'doi quen khoi phieu tuyen cuu huyet nhip trieu luan huong thiet ' +
    'phai chac tiep tuc chep xep loc cuoi nhieu sach kiem nhat xoa ' +
    'luu huy chon nhap long xet nghiem ngoai'
  ).split(' '),
);

const ALLOWLIST: Array<{ file: string; token: string; reason: string }> = [
  {
    file: 'src/components/BaseDot160Tools.tsx',
    token: 'so',
    reason: '"đổi so với" — so sánh viết không dấu là đúng chính tả',
  },
  {
    file: 'src/components/ChargeFeeBrowse.tsx',
    token: 'phi',
    reason: 'ví dụ từ khóa "Phi xet nghiem" là tên nhóm dữ liệu thật (dlmc), không sửa dữ liệu',
  },
  {
    file: 'src/components/ChargeFeeBrowse.tsx',
    token: 'xet',
    reason: 'ví dụ từ khóa "Phi xet nghiem" là tên nhóm dữ liệu thật (dlmc), không sửa dữ liệu',
  },
  {
    file: 'src/components/ChargeFeeBrowse.tsx',
    token: 'nghiem',
    reason: 'ví dụ từ khóa "Phi xet nghiem" là tên nhóm dữ liệu thật (dlmc), không sửa dữ liệu',
  },
  {
    file: 'src/components/ChargeFeeBrowse.tsx',
    token: 'so',
    reason: 'ví dụ từ khóa "So kham ngoai tru" là tên hạng mục thật (sfxmmc), không sửa dữ liệu',
  },
  {
    file: 'src/components/ChargeFeeBrowse.tsx',
    token: 'kham',
    reason: 'ví dụ từ khóa "So kham ngoai tru" là tên hạng mục thật (sfxmmc), không sửa dữ liệu',
  },
  {
    file: 'src/components/ChargeFeeBrowse.tsx',
    token: 'ngoai',
    reason: 'ví dụ từ khóa "So kham ngoai tru" là tên hạng mục thật (sfxmmc), không sửa dữ liệu',
  },
  {
    file: 'src/components/ChargeFeeBrowse.tsx',
    token: 'tru',
    reason: 'ví dụ từ khóa "So kham ngoai tru" là tên hạng mục thật (sfxmmc), không sửa dữ liệu',
  },
];

// Placeholder ví dụ đã audit: khóa danh sách để ví dụ không
// dấu mới không lọt vào mà không qua review.
const EXAMPLE_PLACEHOLDERS = [
  'Ví dụ: 01 — để trống = tất cả',
  'Ví dụ: 04, Phi xet nghiem…',
  'Ví dụ: 20240613, So kham ngoai tru…',
  'Ví dụ: A00, hoặc tên chẩn đoán',
  'Ví dụ: Aspirin, 00001904-1…',
  'Ví dụ: Newtouch',
  'Ví dụ: cổng mới',
  // dot-3354: placeholder tìm cơ sở của dot-3347, có dấu đầy đủ.
  'Ví dụ: bệnh viện',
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

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

let cached: {
  hits: Hit[];
  cjk: Hit[];
  placeholders: string[];
  vdAbbreviations: string[];
  files: number;
  strings: number;
} | null = null;

function scan() {
  if (cached) return cached;
  const hits: Hit[] = [];
  const cjk: Hit[] = [];
  const placeholders: string[] = [];
  const vdAbbreviations: string[] = [];
  let strings = 0;
  const srcFiles = walk(join(appRoot, 'src')).filter((p) =>
    /\.(ts|tsx)$/.test(p),
  );
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  const placeholderRe = /placeholder(?::|=)\s*["'](Ví dụ[^"']*)["']/g;
  for (const p of srcFiles) {
    const rel = relative(appRoot, p);
    const raw = readFileSync(p, 'utf8');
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
      if (/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/.test(s)) {
        cjk.push({ file: rel, line, tokens: ['cjk'], text: s.trim().slice(0, 120) });
      }
      if (/\bVD:/.test(s)) {
        vdAbbreviations.push(`${rel}:${line} ${s.trim().slice(0, 120)}`);
      }
    };
    for (const m of code.matchAll(stringRe)) {
      const s = m[0].slice(1, -1);
      if (s.length >= 2) check(s, m.index);
    }
    if (p.endsWith('.tsx')) {
      for (const m of code.matchAll(jsxRe)) {
        const s = m[1].replace(/\s+/g, ' ').trim();
        if (s.length < 2 || /[()=;]|const |useState|useRef|Promise/.test(s)) {
          continue;
        }
        check(s, m.index);
      }
    }
    for (const m of code.matchAll(placeholderRe)) {
      placeholders.push(m[1]);
    }
  }
  cached = {
    hits,
    cjk,
    placeholders,
    vdAbbreviations,
    files: srcFiles.length,
    strings,
  };
  return cached;
}

describe('dot3345 audit tiếng Việt có dấu web-base-web (src UI/thông báo)', () => {
  it('scanner bắt âm tiết trần, bỏ qua âm tiết hợp lệ không dấu', () => {
    expect(violationsIn('Thong bao khong duoc de trong')).toContain('khong');
    expect(violationsIn('VD: Phi xet nghiem')).toContain('nghiem');
    expect(violationsIn('Vui lòng nhập ma nhan vien')).toContain('ma');
    expect(violationsIn('So kham ngoai tru')).toContain('ngoai');
    expect(
      violationsIn(
        'Khoa cha · Trang sau · Menu nhanh · Chung · Xem · Nam · ' +
          'Thuốc thang Đông y · quốc gia · phạm vi · chu kỳ · di chuyển · ' +
          'nhóm thu phí · chi tiết · kiểm tra · quan hệ · tồn kho · ' +
          'thanh toán · tiếng Trung · danh sách vai trò, vui lòng chờ',
      ),
    ).toEqual([]);
    expect(violationsIn('Thông báo mới, bệnh nhân đã được khám')).toEqual([]);
  });

  it('quét đủ phạm vi: trên 120 file src và trên 4500 chuỗi', () => {
    const { files, strings } = scan();
    expect(files).toBeGreaterThan(120);
    expect(strings).toBeGreaterThan(4500);
  }, 60000);

  it('0 chuỗi thiếu dấu ngoài allowlist tên dữ liệu thật, 0 CJK, 0 viết tắt VD:', () => {
    const { hits, cjk, vdAbbreviations } = scan();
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
    expect(vdAbbreviations).toEqual([]);
  }, 60000);

  it('allowlist không stale và placeholder ví dụ đúng danh sách đã audit', () => {
    const { hits, placeholders } = scan();
    for (const a of ALLOWLIST) {
      expect(
        hits.some((h) => h.file === a.file && h.tokens.includes(a.token)),
        `${a.file} ${a.token}: ${a.reason}`,
      ).toBe(true);
    }
    expect([...placeholders].sort()).toEqual(
      [...EXAMPLE_PLACEHOLDERS].sort(),
    );
  }, 60000);

  it('metadata/trang lỗi/đăng nhập có dấu đầy đủ', () => {
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(layout).toContain('Quản trị dữ liệu cơ sở');
    expect(layout).toContain('lang="vi"');
    const headings: Array<[string, string]> = [
      ['src/app/error.tsx', 'Đã xảy ra lỗi'],
      ['src/app/not-found.tsx', 'Không tìm thấy trang'],
      ['src/app/login/page.tsx', 'Đang tải trang đăng nhập…'],
      ['src/components/LoginForm.tsx', 'Đăng nhập thất bại'],
    ];
    for (const [file, heading] of headings) {
      expect(readFileSync(join(appRoot, file), 'utf8'), file).toContain(
        heading,
      );
    }
  });
});
