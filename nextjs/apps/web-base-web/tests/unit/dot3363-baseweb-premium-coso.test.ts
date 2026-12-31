import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * dot-3363 slice 2/6 vòng 4 web-base-web: premium ocean xanh biển
 * (#073B5C/#0A5C8C + trắng sạch, token Shell/globals vòng 3) cho
 * co-so/**, ung-dung/**, quan-tri/**. Khóa: hero gradient xanh biển
 * đậm chữ trắng + thẻ phạm vi tiếng Việt có dấu, KPI người dùng suy
 * từ dữ liệu thật đã tải (không số bịa), nút/link/ô nhập >=44px,
 * focus ring ocean, mobile bọc min-w-0/max-w-full + bảng cuộn trong
 * khung (không tràn ngang trang), không còn teal, và logic/API/
 * route/testid giữ nguyên (chỉ trình bày).
 */
const pages: Record<string, string> = {
  'co-so': readFileSync('src/app/co-so/page.tsx', 'utf8'),
  'co-so/chi-tiet': readFileSync('src/app/co-so/chi-tiet/page.tsx', 'utf8'),
  'co-so/ung-dung': readFileSync('src/app/co-so/ung-dung/page.tsx', 'utf8'),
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

describe('dot-3363 đầu trang mẫu 3 7 trang co-so/ung-dung/quan-tri (cập nhật vòng 38 S4)', () => {
  it('mọi trang: đầu trắng full màn hình một xanh #003087, tiêu đề tối/xanh, phạm vi có dấu', () => {
    for (const [name, src] of Object.entries(pages)) {
      expect(src, name).not.toContain('gradient');
      expect(src, name).not.toContain('var(--his-ocean-');
      expect(src, name).not.toContain('#073B5C');
      expect(src, name).not.toContain('#0A4D73');
      expect(src, name).toContain('bg-white');
      expect(src, name).toContain('text-[#003087]');
      expect(src, name).toContain('aria-label="Phạm vi trang"');
      expect(src, name).toContain('Dữ liệu thật');
      // Mobile/full màn hình: bọc w-full max-w-none, tiêu đề xuống dòng.
      expect(src, name).toContain('w-full');
      expect(src, name).toContain('max-w-none');
      expect(src, name).not.toContain('teal-');
      expect(src, name).not.toContain('text-2xl font-bold text-slate-900');
    }
  });

  it('tiêu đề/mô tả tiếng Việt có dấu giữ nguyên nội dung gốc', () => {
    expect(pages['co-so']).toContain('>Quản lý cơ sở</h1>');
    expect(pages['co-so']).toContain('Tổ chức / cơ sở khám chữa bệnh trong hệ thống');
    expect(pages['co-so/chi-tiet']).toContain('>Chi tiết cơ sở</h1>');
    expect(pages['co-so/ung-dung']).toContain('>Ứng dụng của cơ sở</h1>');
    expect(pages['ung-dung']).toContain('>Ứng dụng hệ thống</h1>');
    expect(pages['ung-dung']).toContain('className="his-alert"');
    expect(pages['ung-dung/co-so']).toContain('>Cơ sở của ứng dụng</h1>');
    expect(pages['quan-tri/nguoi-dung']).toContain('>Quản trị người dùng</h1>');
    expect(pages['quan-tri/nguoi-dung/[account]']).toContain('Người dùng:');
    expect(pages['quan-tri/nguoi-dung/[account]']).toContain('break-all font-mono');
  });

  it('logic/API/route giữ nguyên: client, action CRUD, testid, ghi chú chỉ-đọc', () => {
    expect(pages['co-so']).toContain('<TopOrgsClient />');
    expect(pages['co-so']).toContain("listAction: 'Organize_GetTreeGridJson'");
    expect(pages['co-so/ung-dung']).toContain("action: 'Application_AuthAllOrganize'");
    expect(pages['ung-dung']).toContain('<SystemAppsClient />');
    expect(pages['ung-dung/co-so']).toContain('<AppOrgAuthClient />');
    expect(pages['quan-tri/nguoi-dung']).toContain('<UsersClient />');
    expect(pages['quan-tri/nguoi-dung']).toContain('<StaffExportForm />');
    expect(pages['quan-tri/nguoi-dung']).toContain('data-testid="readonly-note"');
    expect(pages['quan-tri/nguoi-dung/[account]']).toContain(
      '<UserDetailClient account={decoded} />',
    );
    expect(pages['quan-tri/nguoi-dung/[account]']).toContain('data-testid="readonly-note"');
    for (const src of Object.values(pages)) {
      expect(src).toContain('requireOperator()');
      expect(src).toContain("export const dynamic = 'force-dynamic';");
    }
  });
});

describe('dot-3363 UsersClient mẫu 3', () => {
  it('thanh công cụ thẻ trắng, ô nhập/nút >=44px, focus ring #003087, không teal/gradient', () => {
    expect(users).not.toContain('teal-');
    expect(users).not.toContain('min-h-[40px]');
    expect(users).toContain('flex flex-wrap items-end gap-3 rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none');
    expect(users).toContain('bg-[#003087]');
    expect(users).toContain('hover:bg-[#00215C]');
    expect(users).not.toContain('gradient');
    expect(users).not.toContain('var(--his-ocean-');
    expect(users).toContain('focus-visible:ring-2 focus-visible:ring-[#003087]');
    expect(users).toContain('focus:border-[#003087]');
    // Link tài khoản trong bảng cũng đạt đích chạm 44px.
    expect(users).toContain(
      'inline-flex min-h-[44px] min-w-[44px] items-center break-all rounded-sm px-1 font-mono',
    );
    expect(users).toContain('text-[#003087]');
  });

  it('KPI suy từ dữ liệu thật đã tải, nhãn tiếng Việt có dấu, không số bịa', () => {
    expect(users).toContain('aria-label="Tổng quan người dùng"');
    expect(users).toContain('Tổng người dùng');
    expect(users).toContain('Đang hiển thị');
    expect(users).toContain('Đã khóa trên trang này');
    expect(users).toContain('Chỉ tính các dòng đang hiển thị');
    expect(users).toContain(
      'const lockedOnPage = (rows ?? []).filter((r) => r.locked === true).length;',
    );
    expect(users).toContain('grid grid-cols-1 gap-3 sm:grid-cols-3');
  });

  it('bảng cuộn trong khung, nhãn trạng thái trắng/đỏ chữ, phân trang thẻ, testid giữ nguyên', () => {
    expect(users).toContain(
      // Vòng 46 S3: lớp trong bỏ overflow-x-auto (chỉ vùng ngoài
      // role region tabIndex 0 cuộn ngang bằng bàn phím được).
      'data-testid="nguoi-dung-table" className={`his-crud-table w-full min-w-0 max-w-none rounded-sm ${mau3EmptyTableCls}`}',
    );
    expect(users).toContain("${r.locked === true ? 'bg-[#B91C1C]' : 'bg-[#003087]'}");
    expect(users).toContain('border border-[#D0D7DE] bg-white px-3.5 py-1.5');
    for (const id of [
      'nguoi-dung-search',
      'nguoi-dung-dept',
      'nguoi-dung-search-btn',
      'nguoi-dung-sort',
      'nguoi-dung-pagesize',
      'nguoi-dung-count',
      'nguoi-dung-pagination',
      'nguoi-dung-prev',
      'nguoi-dung-next',
    ]) {
      expect(users).toContain(`data-testid="${id}"`);
    }
    // Đường dữ liệu giữ nguyên.
    expect(users).toContain('fetch(`/api/nguoi-dung?${params.toString()}`');
    expect(users).toContain('href={`/quan-tri/nguoi-dung/${encodeURIComponent(');
  });
});

describe('dot-3363 UserDetailClient mẫu 3', () => {
  it('hồ sơ thẻ trắng viền xám, mục vai trò/phiên thẻ trắng, không teal/gradient', () => {
    expect(detail).not.toContain('teal-');
    expect(detail).toContain(
      '<dl aria-label="Thông tin hồ sơ người dùng" className="grid grid-cols-1 gap-3 rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:grid-cols-2 sm:p-5">',
    );
    expect(detail).toContain('text-[#003087]');
    expect(detail).toContain('[overflow-wrap:anywhere]');
    expect(detail).not.toContain('gradient');
    expect(detail).not.toContain('var(--his-ocean-');
    expect(detail).toContain('data-testid="nguoi-dung-roles"');
    expect(detail).toContain('data-testid="nguoi-dung-sessions"');
    expect(detail).toContain('Vai trò đang giữ');
    expect(detail).toContain('Phiên đang mở');
  });

  it('nút quay lại >=44px + focus ring ở cả trạng thái lỗi và hồ sơ', () => {
    const backLinks = detail.match(/Quay lại danh sách người dùng/g) ?? [];
    expect(backLinks).toHaveLength(2);
    expect(detail).not.toContain('text-teal-800 underline');
    expect(detail).toContain('min-h-[44px] min-w-[44px]');
    expect(detail).toContain('focus-visible:ring-2 focus-visible:ring-[#003087]');
    // Đường dữ liệu giữ nguyên.
    expect(detail).toContain('fetch(`/api/nguoi-dung/${encodeURIComponent(account)}`');
    expect(detail).toContain('action=Role_GetRoleList');
  });
});
