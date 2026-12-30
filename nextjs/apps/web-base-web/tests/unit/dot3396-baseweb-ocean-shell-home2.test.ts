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

describe('dot-3396 tương phản AA xanh biển + trắng', () => {
  it('chữ trên thanh bên, hero và thẻ trắng đạt AA (≥4,5:1)', () => {
    for (const [fg, bg] of [
      ['#FFFFFF', '#073B5C'],
      ['#FFFFFF', '#0A4D73'],
      ['#FFFFFF', '#0A5C8C'],
      ['#EAF4FA', '#073B5C'],
      ['#9CCFE8', '#073B5C'],
      ['#073B5C', '#FFFFFF'],
      ['#0A5C8C', '#FFFFFF'],
      ['#476274', '#FFFFFF'],
      ['#476274', '#F4F9FC'],
      ['#073B5C', '#DCEEF7'],
    ] as const) {
      expect(contrast(fg, bg), `${fg} trên ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('màu nhấn sáng chỉ làm vạch trang trí, không làm nền/chữ nhỏ', () => {
    for (const src of [shell, home, login, loginForm]) {
      expect(src).not.toContain('bg-[#1283C3]');
      expect(src).not.toContain('text-[#1283C3]');
      expect(src).not.toContain('text-[#7FC3E6]');
      // bg-[#7FC3E6] chỉ xuất hiện trên chấm/vạch aria-hidden.
      for (const line of src.split('\n').filter((l) => l.includes('bg-[#7FC3E6]'))) {
        expect(line).toMatch(/aria-hidden|h-1|h-1\.5/);
      }
    }
  });
});

describe('dot-3396 Shell premium ocean', () => {
  it('nhóm điều hướng có huy hiệu số mục thật, mục có chấm và dấu ›', () => {
    expect(shell).toContain('{g.items.length} mục');
    expect(shell).toContain('his-nav-group');
    expect(shell).toContain("active ? 'bg-white' : 'bg-[#7FC3E6]'");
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

  it('thẻ phiên và thẻ người dùng có vòng chữ cái đầu, giữ nguyên nút đăng xuất', () => {
    expect(shell.match(/userCode\.trim\(\)\.slice\(0, 2\)/g)).toHaveLength(2);
    expect(shell).toContain('Phiên đăng nhập đang hoạt động');
    expect(shell.match(/<LogoutButton \/>/g)).toHaveLength(2);
    expect(shell).not.toMatch(/(^|[^a-zA-Z])fetch\(/);
  });
});

describe('dot-3396 trang chủ premium ocean', () => {
  it('hero có truy cập nhanh bốn danh mục thật, vùng chạm 44px', () => {
    expect(home).toContain('aria-label="Truy cập nhanh"');
    for (const href of ['/tu-dien', '/co-so', '/quan-tri/nguoi-dung', '/cau-hinh-toan-cuc']) {
      expect(home).toContain(`href: '${href}'`);
    }
    expect(home).toContain('grid grid-cols-2 gap-2 sm:flex sm:flex-wrap');
  });

  it('thẻ chỉ số có vòng mũi tên, nhóm danh mục có huy hiệu số mục thật', () => {
    expect(home).toContain('his-kpi-card');
    expect(home).toContain('rounded-full bg-[#EDF5FA]');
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

describe('dot-3396 đăng nhập premium ocean', () => {
  it('hero xanh biển có vạch nhấn, biểu mẫu bỏ hẳn slate sang ocean', () => {
    expect(login).toContain('his-login-hero');
    expect(login).toContain('bg-[#7FC3E6]');
    expect(loginForm).toContain('his-login-card');
    expect(loginForm).toContain('from-[#073B5C] via-[#0A5C8C] to-[#1283C3]');
    expect(loginForm).not.toContain('slate');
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
    // Khối mới không nhuộm bảng/biểu mẫu CRUD.
    expect(block).not.toContain('.his-crud');
    expect(block).not.toContain('tbody');
  });

  it('không có chiều rộng cố định lớn gây tràn ngang 390px', () => {
    for (const src of [shell, home, login, loginForm]) {
      // (?<![-\w]) để không bắt nhầm max-w-[1600px] của khung chính.
      expect(src).not.toMatch(/className="[^"]*(?<![-\w])w-\[\d{3,}px\]/);
      expect(src).not.toMatch(/className="[^"]*(?<![-\w])min-w-\[\d{3,}px\]/);
    }
  });
});
