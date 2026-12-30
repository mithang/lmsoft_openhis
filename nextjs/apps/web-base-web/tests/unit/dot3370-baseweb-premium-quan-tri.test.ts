import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * dot-3370 slice 2/6 vòng 5 web-base-web: nâng premium ocean xanh
 * biển + trắng nghiêm túc cho quan-tri/** và ung-dung/** trên nền
 * hero/KPI vòng 4 (dot-3363). Khóa: thẻ hướng dẫn 3 mục + mục đánh
 * số 01/02 (tra cứu trước, quản trị sau) trên 4 trang, thẻ trắng bọc
 * phần quản trị/xuất nhân viên, KPI người dùng có thanh nhấn ocean,
 * avatar chữ cái đầu suy từ tên thật trong bảng + thẻ định danh hồ
 * sơ + đếm vai trò thật, tiếng Việt có dấu, không teal, và logic/
 * API/route/testid giữ nguyên (chỉ trình bày, không số bịa).
 */
const pages: Record<string, string> = {
  'ung-dung': readFileSync('src/app/ung-dung/page.tsx', 'utf8'),
  'ung-dung/co-so': readFileSync('src/app/ung-dung/co-so/page.tsx', 'utf8'),
  'quan-tri/nguoi-dung': readFileSync('src/app/quan-tri/nguoi-dung/page.tsx', 'utf8'),
  'quan-tri/nguoi-dung/[account]': readFileSync(
    'src/app/quan-tri/nguoi-dung/[account]/page.tsx',
    'utf8',
  ),
};
const users = readFileSync('src/app/quan-tri/nguoi-dung/UsersClient.tsx', 'utf8');
const detail = readFileSync(
  'src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx',
  'utf8',
);

describe('dot-3370 thẻ hướng dẫn + mục đánh số 4 trang quan-tri/ung-dung', () => {
  it('mọi trang: thẻ hướng dẫn ocean, mục 01, không teal', () => {
    for (const [name, src] of Object.entries(pages)) {
      expect(src, name).toContain('aria-label="Hướng dẫn sử dụng trang"');
      expect(src, name).toContain('grid grid-cols-1 gap-3 sm:grid-cols-3');
      expect(src, name).toContain('bg-[image:var(--his-gradient-primary)]');
      expect(src, name).toContain('>01</span>');
      expect(src, name).not.toContain('teal-');
    }
  });

  it('trang có phần quản trị: mục 02 + thẻ trắng bọc BaseCrudClient', () => {
    for (const name of ['ung-dung', 'ung-dung/co-so', 'quan-tri/nguoi-dung']) {
      expect(pages[name], name).toContain('>02</span>');
      // Vòng 36 S1: các trang này CHƯA mẫu 3 (còn hero gradient/rounded-2xl — defect ghi báo cáo);
      // khóa cấu trúc thẻ trắng hiện tại, không khóa gradient thêm.
      expect(pages[name], name).toContain(
        'rounded-2xl border border-[var(--his-ocean-border)] bg-white p-4',
      );
      expect(pages[name], name).toContain('shadow-[var(--his-shadow-sm)] sm:p-5');
    }
    expect(pages['ung-dung']).toContain('Tra cứu ứng dụng đã đăng ký');
    expect(pages['ung-dung']).toContain('Quản trị ứng dụng');
    expect(pages['ung-dung/co-so']).toContain('Ủy quyền cơ sở theo ứng dụng');
    expect(pages['ung-dung/co-so']).toContain('Bước 2 · Tích cơ sở');
    expect(pages['quan-tri/nguoi-dung']).toContain('Danh sách người dùng');
    expect(pages['quan-tri/nguoi-dung']).toContain('Quản trị tài khoản');
    expect(pages['quan-tri/nguoi-dung/[account]']).toContain(
      'Hồ sơ và quyền của người dùng',
    );
  });

  it('xuất nhân viên thành mục thẻ riêng, logic giữ nguyên', () => {
    const src = pages['quan-tri/nguoi-dung'];
    expect(src).toContain('aria-labelledby="staff-export-heading"');
    expect(src).toContain('Xuất danh sách nhân viên');
    expect(src).toContain('<StaffExportForm />');
    expect(src).toContain("listAction: 'User_GetGridJson'");
    expect(pages['ung-dung']).toContain('<SystemAppsClient />');
    expect(pages['ung-dung/co-so']).toContain('<AppOrgAuthClient />');
    expect(pages['quan-tri/nguoi-dung/[account]']).toContain(
      '<UserDetailClient account={decoded} />',
    );
    for (const src2 of Object.values(pages)) {
      expect(src2).toContain('requireOperator()');
      expect(src2).toContain("export const dynamic = 'force-dynamic';");
    }
  });
});

describe('dot-3370 UsersClient premium vòng 5', () => {
  it('tiêu đề bộ lọc + aria-label form, testid/logic giữ nguyên', () => {
    expect(users).toContain('aria-label="Bộ lọc danh sách người dùng"');
    expect(users).toContain('Bộ lọc danh sách');
    expect(users).toContain('data-testid="nguoi-dung-search"');
    expect(users).toContain('fetch(`/api/nguoi-dung?${params.toString()}`');
    expect(users).not.toContain('teal-');
  });

  it('3 thẻ KPI có thanh nhấn ocean, số vẫn suy từ dữ liệu thật', () => {
    const bars = users.match(/absolute inset-x-0 top-0 h-1/g) ?? [];
    expect(bars).toHaveLength(4); // vòng 30 S2: + vạch thẻ đang tải
    expect(users).toContain(
      'const lockedOnPage = (rows ?? []).filter((r) => r.locked === true).length;',
    );
    expect(users).toContain('aria-label="Tổng quan người dùng"');
  });

  it('avatar chữ cái đầu từ tên thật trong cột tên nhân viên', () => {
    expect(users).toContain(
      "(r.name ?? '').trim().charAt(0).toUpperCase() || '?'",
    );
    expect(users).toContain('rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint-strong)]'); // vòng 30 S2: avatar 44px viền ocean
    expect(users).toContain('Tên nhân viên');
  });
});

describe('dot-3370 UserDetailClient thẻ định danh vòng 5', () => {
  it('thẻ định danh: avatar, tên, tài khoản, khoa/tổ chức, huy hiệu khóa', () => {
    expect(detail).toContain('aria-label="Định danh người dùng"');
    expect(detail).toContain(
      "(row.name ?? '').trim().charAt(0).toUpperCase() || '?'",
    );
    expect(detail).toContain('{lockText(row.locked)}{ztText(row.zt)}');
    expect(detail).toContain('Chưa rõ khoa');
    expect(detail).not.toContain('teal-');
  });

  it('đếm vai trò thật cạnh tiêu đề, đường dữ liệu giữ nguyên', () => {
    expect(detail).toContain("{roles.length.toLocaleString('vi-VN')} vai trò");
    expect(detail).toContain('data-testid="nguoi-dung-roles"');
    expect(detail).toContain('data-testid="nguoi-dung-sessions"');
    expect(detail).toContain('action=Role_GetRoleList');
  });
});
