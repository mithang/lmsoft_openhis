import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2867 (review155 slice4, X-21 registry 136): đối chiếu evidence
 * live ĐÃ CÓ của web-checker r154 (results.json + shots, BUILD_ID
 * VZ31vwlTRUXf-H1pyTw_U, 2026-12-27) vào registry
 * docs/x21-live-coverage.md — không bịa PASS chưa chạy:
 * - 34 route sau login (36 họ driver, 2 route trùng /to-chuc +
 *   /thanh-toan/co-so-bao-hiem-y-te) + /login trước login, mỗi route
 *   desktop+mobile đều có http 200, title khớp, overflow 0, ảnh vỡ
 *   0, console 0, h1 có, screenshot tồn tại = 35 route × 2 = 70 lượt
 *   PASS-evidence r154.
 * - /forbidden r154 chỉ thăm trước login và render trang đăng nhập
 *   (title "Đăng nhập") nên KHÔNG tính; cùng 32 route còn lại =
 *   33 route × 2 = 66 lượt "chờ web-checker r155".
 * - Tổng ô đo được 70 + 66 = 136/136 ô có trạng thái rõ; KHÔNG phải
 *   136/136 PASS. X-21 giữ PARTIAL tới khi 66 lượt còn lại PASS thật
 *   + Shell aside (parent) + screen-reader thật.
 * dot-2879 (review156 slice2c): route mới /doi-mat-khau (dot-2865
 * must-change) vào registry — mẫu số 69 route × 2 = 138 ô =
 * 70 PASS-evidence r154 (giữ nguyên) + 68 chờ web-checker r157 (dot-2883 khóa tiêu chí)
 * (34 route), không bịa PASS cho route mới; khóa tĩnh a11y
 * /doi-mat-khau ở describe cuối.
 * Defect a11y hẹp còn lại (audit tĩnh ngoài Shell): 2/2 link
 * target="_blank" không cảnh báo tab mới; link "Mở bản in mẫu" lặp
 * nhãn giống hệt cho mọi biểu mẫu (WCAG 2.4.4 link purpose) và vùng
 * bấm ~36px. Nay sr-only kèm tên/MS biểu mẫu + "(mở tab mới)",
 * login sr-only "(mở tab mới)", 2 link in/XML min-h-[44px]
 * (mẫu GOV.UK opens-in-new-tab, tiền lệ aria-label ngữ cảnh
 * dot-2643, label-in-name giữ nguyên chữ nhìn thấy đứng đầu).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

function walk(dir: string, suffix: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, suffix));
    else if (e.name.endsWith(suffix)) out.push(relative(appRoot, p));
  }
  return out.sort();
}

const PASS_ROUTES = [
  '/',
  '/chon-co-so',
  '/du-lieu-co-ban/chan-doan',
  '/du-lieu-co-ban/chung-hau-dong-y',
  '/du-lieu-co-ban/dan-toc',
  '/du-lieu-co-ban/danh-muc-thu-phi',
  '/du-lieu-co-ban/danh-muc-thuoc',
  '/du-lieu-co-ban/loai-khang-sinh',
  '/du-lieu-co-ban/nha-cung-cap-thuoc',
  '/du-lieu-co-ban/quoc-tich',
  '/du-lieu-co-ban/vat-tu',
  '/he-thong/bao-cao',
  '/he-thong/tu-van',
  '/login',
  '/phuc-hoi/doi-chieu-hang-muc',
  '/phuc-hoi/hang-muc-phi',
  '/phuc-hoi/phan-loai-phi',
  '/san-pham/don-vi-san-pham',
  '/thanh-toan/co-so-bao-hiem-y-te',
  '/thanh-toan/giuong-benh',
  '/thanh-toan/khu-phong',
  '/thanh-toan/phan-loai-bao-hiem-nong-nghiep',
  '/thong-bao',
  '/to-chuc',
  '/to-chuc/chuc-vu',
  '/to-chuc/du-an',
  '/to-chuc/khoa-phong',
  '/to-chuc/nguoi-dung',
  '/to-chuc/nhan-vien',
  '/to-chuc/nut-chuc-nang',
  '/to-chuc/phan-quyen',
  '/to-chuc/to-hop',
  '/to-chuc/ung-dung',
  '/to-chuc/vai-tro',
  '/tu-dien',
];

const WAITING_ROUTES = [
  '/doi-mat-khau',
  '/du-lieu-co-ban/cach-dung-thuoc',
  '/du-lieu-co-ban/cua-so-phat-thuoc',
  '/du-lieu-co-ban/dang-bao-che',
  '/du-lieu-co-ban/danh-muc-thu-phi/[sfxmCode]',
  '/du-lieu-co-ban/danh-muc-thuoc/[ypCode]',
  '/du-lieu-co-ban/don-thuoc-dien-tu',
  '/du-lieu-co-ban/don-vi-thuoc',
  '/du-lieu-co-ban/khoa-duoc',
  '/du-lieu-co-ban/khoa-duoc/danh-sach-mo',
  '/du-lieu-co-ban/nha-cung-cap-thuoc/[gysCode]',
  '/du-lieu-co-ban/phan-loai-thuoc',
  '/du-lieu-co-ban/phuong-thuc-nhap-xuat',
  '/du-lieu-co-ban/thuoc',
  '/forbidden',
  '/gioi-thieu',
  '/he-thong/cau-hinh-toan-cuc',
  '/he-thong/dang-ky-truy-cap',
  '/he-thong/thu-vien-chung',
  '/san-pham/loai-san-pham',
  '/san-pham/phuong-thuc-nhap-xuat',
  '/thanh-toan/danh-muc-phan-loai-phi',
  '/thanh-toan/du-lieu-bao-hiem-y-te',
  '/thanh-toan/hang-muc-phi',
  '/thanh-toan/phan-loai-phi',
  '/thanh-toan/phan-loai-phi-benh-an',
  '/thanh-toan/phong-benh',
  '/thanh-toan/quan-he-phan-loai-phi',
  '/thanh-toan/quan-he-uy-quyen-thuoc',
  '/thanh-toan/tan-suat-y-lenh',
  '/thanh-toan/uy-quyen-thuoc',
  '/to-chuc/menu',
  '/to-chuc/nguoi-dung/[account]',
  '/tu-dien/loai-tu-dien',
];

describe('dot-2867/dot-2879 X-21 registry đếm 138/138 ô (70 PASS-evidence r154 + 68 chờ)', () => {
  const doc = read('docs/x21-live-coverage.md');
  // dot-2883: bảng tiêu chí 68 lượt đứng trước registry, chỉ đếm
  // dòng trong mục Registry để không đếm trùng route chờ.
  const rows = doc
    .slice(doc.indexOf('## Registry 69 route'))
    .split('\n')
    .filter((l) => l.startsWith('| /'))
    .map((l) => l.split('|').map((c) => c.trim()));

  it('69 route khớp page.tsx; 35 PASS + 34 chờ, không route nào ngoài hai tập', () => {
    const routes = walk(join(appRoot, 'src/app'), 'page.tsx')
      .filter((p) => p.endsWith('/page.tsx') || p === 'src/app/page.tsx')
      .map((p) => {
        const dir = p.replace(/^src\/app/, '').replace(/\/page\.tsx$/, '');
        return dir === '' ? '/' : dir;
      })
      .sort();
    expect(routes).toHaveLength(69);
    expect(rows.map((r) => r[1]).sort()).toEqual(routes);
    expect(PASS_ROUTES).toHaveLength(35);
    expect(WAITING_ROUTES).toHaveLength(34);
    expect([...PASS_ROUTES, ...WAITING_ROUTES].sort()).toEqual(routes);
  });

  it('138/138 ô có trạng thái: 70 ô PASS r154 kèm BUILD_ID+screenshot, 68 ô chờ r157', () => {
    let pass = 0;
    let waiting = 0;
    for (const r of rows) {
      expect(r).toHaveLength(9);
      for (const cell of [r[5], r[6]]) {
        if (PASS_ROUTES.includes(r[1])) {
          expect(cell, `${r[1]} phải PASS-evidence r154`).toContain('PASS r154');
          expect(cell).toContain('VZ31vwlTRUXf-H1pyTw_U');
          expect(cell).toMatch(/next-[\w-]+\.png/);
          pass += 1;
        } else {
          expect(cell, `${r[1]} phải chờ web-checker r157`).toContain('chờ web-checker r157');
          expect(cell).not.toContain('PASS');
          waiting += 1;
        }
      }
    }
    expect(pass).toBe(70);
    expect(waiting).toBe(68);
    expect(pass + waiting).toBe(138);
  });

  it('tổng kết trung thực 70/138, không khai 138/138 PASS; forbidden/login/doi-mat-khau ghi rõ', () => {
    expect(doc).toContain('70/138');
    expect(doc).toContain('68/138');
    expect(doc).not.toContain('138/138 PASS');
    expect(doc).toContain('dot-2879');
    const doiMatKhau = rows.find((r) => r[1] === '/doi-mat-khau');
    expect(doiMatKhau?.[5]).toContain('chờ web-checker r157');
    expect(doiMatKhau?.[6]).toContain('chờ web-checker r157');
    expect(doiMatKhau?.[5]).not.toContain('PASS');
    expect(doiMatKhau?.[7]).toContain('must-change');
    expect(doiMatKhau?.[7]).toContain('0 POST');
    expect(doc).toContain('dot-2867');
    const forbidden = rows.find((r) => r[1] === '/forbidden');
    expect(forbidden?.[7]).toContain('403');
    expect(forbidden?.[7]).toContain('đăng nhập');
    const login = rows.find((r) => r[1] === '/login');
    expect(login?.[5]).toContain('next-login-pre-desktop.png');
    expect(login?.[6]).toContain('next-login-pre-mobile.png');
    for (const dyn of ['[sfxmCode]', '[ypCode]', '[gysCode]', '[account]']) {
      const row = rows.find((r) => r[1].includes(dyn));
      expect(row?.[5]).toContain('chờ web-checker r157');
      expect(row?.[7]).toContain('động');
    }
  });
});

describe('dot-2867 X-21 link tab mới + nhãn ngữ cảnh + vùng bấm 44px', () => {
  it('2/2 target=_blank có cảnh báo sr-only "(mở tab mới)"', () => {
    const tsx = walk(join(appRoot, 'src'), '.tsx');
    let blank = 0;
    for (const f of tsx) {
      const src = read(f);
      blank += (src.match(/target="_blank"/g) ?? []).length;
    }
    expect(blank).toBe(2);
    expect(read('src/app/he-thong/bao-cao/page.tsx')).toContain('(mở tab mới)');
    expect(read('src/components/LoginForm.tsx')).toContain('(mở tab mới)');
  });

  it('link in mẫu kèm tên/MS biểu mẫu trong tên truy cập, vùng bấm 44px', () => {
    const page = read('src/app/he-thong/bao-cao/page.tsx');
    expect(page).toContain('sr-only');
    expect(page).toContain('{form.title} (MS: {form.code}) (mở tab mới)');
    expect((page.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(2);
    const login = read('src/components/LoginForm.tsx');
    expect(login).toContain('<span className="sr-only"> (mở tab mới)</span>');
  });
});

describe('dot-2879 X-21 khóa tĩnh a11y /doi-mat-khau (chưa tính lượt live)', () => {
  const page = read('src/app/doi-mat-khau/page.tsx');
  const client = read('src/app/to-chuc/nguoi-dung/ChangePasswordClient.tsx');

  it('page: title riêng, main + h1 trực tiếp, không Shell/menu phiên hạn chế', () => {
    expect(page).toContain("title: 'Đổi mật khẩu | Base HOSP'");
    expect(page).toContain('<main');
    expect(page).toContain('<h1');
    expect(page).toContain('Đổi mật khẩu');
    expect(page).not.toMatch(/import[^;]*Shell/);
    expect(page).toContain('ChangePasswordClient');
    expect(page).toContain('mustChangePassword={mustChangePassword}');
  });

  it('panel có tên + h2, banner must-change role=alert, alert/status phân biệt', () => {
    expect(client).toContain('id="change-password-panel"');
    expect(client).toContain('aria-label="Đổi mật khẩu cá nhân"');
    expect(client).toContain('<h2');
    expect(client).toContain('aria-busy={busy}');
    expect(client).toContain('role="alert"');
    expect(client).toContain('role="status"');
    expect(client).toContain('mustChangePassword ? (');
  });

  it('2 ô mật khẩu: nhãn bọc, required, autocomplete, aria-invalid/describedby + focus ô sai', () => {
    for (const name of ['newpwd', 'renewpwd']) {
      expect(client).toContain(`id="change-password-${name}"`);
      expect(client).toContain(
        `aria-invalid={fieldError?.name === '${name}' ? true : undefined}`,
      );
      expect(client).toContain(`'change-password-${name}-error'`);
    }
    expect((client.match(/type="password"/g) ?? []).length).toBe(2);
    expect((client.match(/autoComplete="new-password"/g) ?? []).length).toBe(2);
    expect((client.match(/aria-required="true"/g) ?? []).length).toBe(2);
    expect(client).toContain('Mật khẩu mới *');
    expect(client).toContain('Xác nhận mật khẩu mới *');
    expect(client).toContain('document.getElementById(`change-password-${name}`)?.focus()');
    expect(client).toContain('aria-readonly="true"');
  });

  it('nút xác nhận 44px + aria-controls panel, ô nhập 44px + focus ring', () => {
    expect(client).toContain('id="change-password-submit-btn"');
    expect(client).toContain('aria-controls="change-password-panel"');
    expect((client.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(client).toContain('focus:ring-2');
    expect(client).not.toMatch(/tabIndex=\{[1-9]/);
  });
});
