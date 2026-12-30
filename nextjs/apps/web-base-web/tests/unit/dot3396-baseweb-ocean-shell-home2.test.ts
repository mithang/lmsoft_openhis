import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3396 (slice 3/6 vòng 9 web-base-web): premium ocean cho
 * Shell + trang chủ + đăng nhập.
 * Planning: nghiên cứu mẫu admin console HIS/EMR — thanh bên có
 * huy hiệu số mục, thanh điều hướng dưới điện thoại có biểu tượng
 * kèm chữ, trang chủ có truy cập nhanh và thẻ chỉ số bấm được,
 * đăng nhập thẻ trắng nổi trên dải thương hiệu xanh biển.
 * Review (senior tự approve): xanh biển + trắng sạch nghiêm túc,
 * #1283C3/#7FC3E6 chỉ vạch trang trí, chữ nhỏ đạt AA, vùng chạm
 * tối thiểu 44px, điện thoại 390px không tràn ngang, tiếng Việt
 * hiển thị có dấu đầy đủ; không đổi menu/route/logic/API/bảng
 * CRUD/ma trận.
 * Development: chỉ Shell.tsx, trang chủ, trang đăng nhập,
 * LoginForm (trình bày) và khối .his-* của Shell/trang chủ/đăng
 * nhập trong globals.css.
 * Testing: kiểm tra targeted file này cùng các kiểm tra Shell/
 * trang chủ/đăng nhập vòng trước.
 * Publishing: commit local cho parent xét duyệt, không tự
 * merge/push.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const shell = read('src/components/Shell.tsx');
const home = read('src/app/page.tsx');
const login = read('src/app/login/page.tsx');
const loginForm = read('src/components/LoginForm.tsx');
const css = read('src/app/globals.css');
// dot-3417: globals.css nay có nhiều khối @media print/forced-colors
// xếp chồng theo vòng; trích mọi khối cân bằng ngoặc thay vì slice từ
// khối cuối (khối cuối là lớp dot-3410, không chứa rule của vòng này).
function mediaBlocks(source: string, query: string): string {
  const blocks: string[] = [];
  let from = 0;
  for (;;) {
    const start = source.indexOf(query, from);
    if (start < 0) break;
    const open = source.indexOf('{', start);
    let depth = 0;
    let end = open;
    for (; end < source.length; end += 1) {
      if (source[end] === '{') depth += 1;
      else if (source[end] === '}') {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    blocks.push(source.slice(start, end + 1));
    from = end + 1;
  }
  return blocks.join('\n');
}


function luminance(hex: string): number {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot-3396 tương phản AA mẫu 3 (cập nhật vòng 36 S1)', () => {
  it('chữ trên thanh trên #003087 và thẻ trắng đạt AA (≥4,5:1)', () => {
    for (const [fg, bg] of [
      ['#FFFFFF', '#003087'],
      ['#EAF4FA', '#003087'],
      ['#C2DCEC', '#003087'],
      ['#003087', '#FFFFFF'],
      ['#212B32', '#FFFFFF'],
      ['#4C6272', '#FFFFFF'],
      ['#4C6272', '#F0F4F5'],
    ] as const) {
      expect(contrast(fg, bg), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('mẫu 3: không màu ocean cũ, không gradient trong khung/trang chủ/đăng nhập', () => {
    for (const src of [shell, home, login, loginForm]) {
      expect(src).not.toMatch(/#(073B5C|0A4D73|0A5C8C|1283C3|7FC3E6|9CCFE8)/i);
      expect(src).not.toContain('bg-gradient');
    }
    expect(shell).not.toContain('his-sidebar');
  });
});

describe('dot-3396 Shell mẫu 3', () => {
  it('nhóm điều hướng ngang có số mục thật, mục đang xem ghi chữ', () => {
    expect(shell).toContain('{g.items.length} mục');
    expect(shell).toContain('his-nav-group');
    expect(shell).toContain('his-menubar sticky top-0 z-30 w-full bg-white');
    expect(shell).toContain('Đang xem');
    expect(shell).toContain('aria-current={active ? \'page\' : undefined}');
  });

  it('điện thoại: danh mục mở/đóng có tổng số mục, thanh dưới có biểu tượng kèm chữ', () => {
    expect(shell).toContain('his-nav-details');
    expect(shell).toContain('{flat.length} mục');
    expect(shell).toContain('his-nav-chevron');
    expect(shell).toContain('aria-label="Điều hướng nhanh"');
    expect(shell).toContain('viewBox="0 0 24 24"');
    expect(shell).toContain('stroke="currentColor"');
    expect(shell).toContain('min-h-[56px]');
    expect(shell.match(/paths: \[/g)).toHaveLength(5);
  });

  it('thanh trên hiện người dùng, giữ nguyên một nút đăng xuất', () => {
    expect(shell).toContain('Đã đăng nhập:');
    expect(shell).toContain('Phiên đăng nhập đang hoạt động');
    expect(shell.match(/<LogoutButton \/>/g)).toHaveLength(1);
    expect(shell).not.toMatch(/(^|[^a-zA-Z])fetch\(/);
  });
});

describe('dot-3396 trang chủ mẫu 3', () => {
  it('hero có truy cập nhanh bốn danh mục thật, vùng chạm 44px', () => {
    expect(home).toContain('aria-label="Truy cập nhanh"');
    for (const href of ['/tu-dien', '/co-so', '/quan-tri/nguoi-dung', '/cau-hinh-toan-cuc']) {
      expect(home).toContain(`href: '${href}'`);
    }
    expect(home).toContain('grid grid-cols-2 gap-2 sm:flex sm:flex-wrap');
  });

  it('thẻ chỉ số trắng viền xám, nhóm danh mục có số mục thật', () => {
    expect(home).not.toContain('his-kpi-card');
    expect(home).toContain('block h-full min-h-[44px] min-w-0 break-words rounded-sm border border-[#D0D7DE] border-t-2 border-t-[#003087] bg-white p-4 shadow-none');
    expect(home).toContain('{g.items.length} mục');
    expect(home).toContain('MENU_GROUPS.reduce((sum, g) => sum + g.items.length, 0)');
    expect(home).toContain('Chưa kết nối');
  });

  it('giữ nguyên lời gọi dữ liệu thật, không thêm lời gọi mới', () => {
    for (const call of [
      'getMediUsageList()',
      'getDrugFormulationUsageList()',
      'getOrgList(operator)',
      'getDepartList(operator)',
      'getSysUserPage(1, 1, undefined, operator)',
      'getMenuList(operator)',
      'getRegAppList(operator)',
      'fetchVisitNum(operator)',
    ]) {
      expect(home).toContain(call);
    }
    expect(home.match(/GetNewFieldUniqueValue/g)).toHaveLength(1);
  });
});

describe('dot-3396 đăng nhập mẫu 3', () => {
  it('thanh trên đăng nhập #003087 phẳng full màn hình, thẻ trắng vạch trên', () => {
    expect(login).not.toContain('his-login-hero');
    expect(login).toContain('w-full max-w-none bg-[#003087] px-4 py-3 shadow-none');
    expect(login).toContain('w-full max-w-none');
    expect(loginForm).toContain('his-login-card');
    expect(loginForm).toContain('border-t-4 border-t-[#003087] bg-white');
    expect(loginForm).not.toMatch(/\bslate-/);
    expect(loginForm).toContain('placeholder="Nhập tên đăng nhập"');
    expect(loginForm).toContain('placeholder="Nhập mật khẩu"');
    expect(loginForm).toContain('min-h-[48px]');
  });

  it('giữ nguyên logic đăng nhập và khóa gửi lặp', () => {
    expect(loginForm).toContain("fetch('/api/auth/login'");
    expect(loginForm).toContain('submittingRef');
    expect(loginForm).toContain('Vui lòng nhập tên đăng nhập');
    expect(loginForm).toContain('Vui lòng nhập mật khẩu');
    expect(loginForm).toContain('Mở trang đăng nhập chung');
  });
});

describe('dot-3396 globals phần Shell/trang chủ/đăng nhập', () => {
  it('có khối dot-3396 với vạch nhấn, dấu mở/đóng và tiêu đề mục', () => {
    expect(css).toContain('dot-3396 slice 3/6 vòng 9');
    expect(css).toContain('.his-brand::after');
    expect(css).toContain('.his-nav-details[open] .his-nav-chevron');
    expect(css).toContain('.his-home-section > h2::before');
    expect(css).toContain('.his-login-hero::after');
    expect(css).toContain('.his-login-shell .his-login-card');
  });

  it('điện thoại co trong khung, giảm chuyển động, forced-colors và in ấn', () => {
    const block = css.slice(css.indexOf('dot-3396 slice 3/6 vòng 9'));
    expect(block).toContain('@media (max-width: 639px)');
    expect(block).toContain('@media (prefers-reduced-motion: reduce)');
    expect(block).toContain('@media (forced-colors: active)');
    expect(block).toContain('.his-sidebar');
    expect(mediaBlocks(block, '@media print')).toContain('.his-bottom-nav');
    expect(mediaBlocks(block, '@media print')).toContain('.his-topbar');
    // Khối dot-3396 gốc không nhuộm bảng/biểu mẫu CRUD; các lớp
    // mẫu 3 vòng 35–37 phía sau có rule CRUD riêng nên chỉ xét
    // đoạn tới khối kế tiếp (vòng 38 S4).
    const ownBlock = block.slice(0, block.indexOf('Vòng 35 S1'));
    expect(ownBlock).not.toContain('.his-crud');
    expect(ownBlock).not.toContain('tbody');
  });

  it('không có chiều rộng cố định lớn gây tràn ngang 390px', () => {
    for (const src of [shell, home, login, loginForm]) {
      // (?<![-\w]) để không bắt nhầm max-w-[1600px] của khung chính.
      expect(src).not.toMatch(/className="[^"]*(?<![-\w])w-\[\d{3,}px\]/);
      expect(src).not.toMatch(/className="[^"]*(?<![-\w])min-w-\[\d{3,}px\]/);
    }
  });
});
