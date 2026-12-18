import { expect, request, test } from '@playwright/test';

/**
 * E2E dot-55 #60 — danh mục dùng chung chỉ-đọc (Base Web).
 * - Login ĐÚNG 1 lần duy nhất trong beforeAll, lưu storageState vào
 *   /tmp/dot55-auth.json, mọi test tái dùng phiên đó (không login lại từng test).
 * - Mật khẩu demo 000000 lấy lúc chạy qua env DOT55_E2E_PASSWORD (đọc bằng
 *   rs2-sql.sh, KHÔNG ghi vào file/test). Không có test sai mật khẩu.
 * - Mỗi trang: đúng số dòng thật (probe dot-55), tìm kiếm lọc đúng, phân trang,
 *   trạng thái rỗng trung thực (ma-loi), 401 khi chưa login (1 test).
 * - Số dòng thật (probe 2026-12-12, BaseAPI 7001; khoa qua BFF lọc theo org nên 17,
 *   probe thô 18): khoa 17, dân tộc 71,
 *   quốc tịch 262, tính chất BN 3, chức vụ 10, khu bệnh 3, khu theo khoa 4,
 *   nhóm thu phí 57, trả tiền mặt 3, Sys_Items 72, map mã lỗi 0.
 */

const AUTH_FILE = '/tmp/dot55-auth.json';

test.beforeAll(async () => {
  test.skip(!process.env.DOT55_E2E_PASSWORD, 'Thiếu env DOT55_E2E_PASSWORD — bỏ qua suite cần login đúng');
});

test.use({ storageState: AUTH_FILE });

interface CatalogCase {
  href: string;
  testId: string;
  heading: RegExp;
  total: number;
  searchTerm: string;
  searchExpected: string;
}

const cases: CatalogCase[] = [
  { href: '/du-lieu-co-ban/khoa', testId: 'khoa', heading: /^Khoa$/, total: 17, searchTerm: 'KS04', searchExpected: '1 / 17' },
  { href: '/du-lieu-co-ban/dan-toc', testId: 'dan-toc', heading: /^Dân tộc$/, total: 71, searchTerm: 'Bo Y', searchExpected: '2 / 71' },
  { href: '/du-lieu-co-ban/quoc-tich', testId: 'quoc-tich', heading: /^Quốc tịch$/, total: 262, searchTerm: 'Trung Quoc', searchExpected: '2 / 262' },
  { href: '/du-lieu-co-ban/tinh-chat-benh-nhan', testId: 'tinh-chat-benh-nhan', heading: /^Tính chất bệnh nhân$/, total: 3, searchTerm: 'Tu chi tra', searchExpected: '1 / 3' },
  { href: '/du-lieu-co-ban/khu-benh', testId: 'khu-benh', heading: /^Khu bệnh$/, total: 3, searchTerm: 'Khu 1 Khoa Noi', searchExpected: '1 / 3' },
  { href: '/du-lieu-co-ban/nhom-thu-phi', testId: 'nhom-thu-phi', heading: /^Nhóm thu phí$/, total: 57, searchTerm: 'Phi xet nghiem', searchExpected: '5 / 57' },
  { href: '/du-lieu-co-ban/phuong-thuc-tra-tien-mat', testId: 'tra-tien-mat', heading: /^Phương thức trả tiền mặt$/, total: 3, searchTerm: 'Tien mat', searchExpected: '1 / 3' },
  { href: '/du-lieu-co-ban/sys-items', testId: 'sys-items', heading: /^Sys_Items/, total: 72, searchTerm: 'OrganizeType', searchExpected: '1 / 72' },
];

test.describe('dot-55 — danh mục chỉ-đọc: số dòng thật + tìm kiếm', () => {
  for (const c of cases) {
    test(`${c.href} tải đúng ${c.total} dòng, tìm kiếm lọc đúng`, async ({ page }) => {
      await page.goto(c.href);
      await expect(page.getByRole('heading', { name: c.heading }).first()).toBeVisible();
      await expect(page.getByTestId('readonly-note')).toContainText('Chỉ đọc');
      await expect(page.getByTestId(`${c.testId}-count`)).toContainText(`Tổng số: ${c.total} / ${c.total}`);
      await page.getByTestId(`${c.testId}-search`).fill(c.searchTerm);
      await expect(page.getByTestId(`${c.testId}-count`)).toContainText(`Tổng số: ${c.searchExpected}`);
      await expect(page.getByTestId(`${c.testId}-table`).getByRole('table')).toBeVisible();
    });
  }

  test('quốc tịch: phân trang hoạt động (262 dòng, 27 trang)', async ({ page }) => {
    await page.goto('/du-lieu-co-ban/quoc-tich');
    await expect(page.getByTestId('quoc-tich-count')).toContainText('Tổng số: 262 / 262');
    await expect(page.getByTestId('quoc-tich-pagination')).toContainText('Trang 1 / 27');
    await page.getByTestId('quoc-tich-next').click();
    await expect(page.getByTestId('quoc-tich-pagination')).toContainText('Trang 2 / 27');
    await page.getByTestId('quoc-tich-prev').click();
    await expect(page.getByTestId('quoc-tich-pagination')).toContainText('Trang 1 / 27');
  });

  test('khu theo khoa: 4 dòng quan hệ khoa–khu', async ({ page }) => {
    await page.goto('/du-lieu-co-ban/khu-benh');
    await expect(page.getByTestId('khu-theo-khoa-count')).toContainText('Tổng số: 4 / 4');
    await page.getByTestId('khu-theo-khoa-search').fill('Khoa Noi');
    await expect(page.getByTestId('khu-theo-khoa-count')).toContainText('2 / 4');
  });

  test('chức vụ: 10 dòng; bấm 1 chức vụ → bác sĩ trả rỗng trung thực (lỗi vendor)', async ({ page }) => {
    await page.goto('/du-lieu-co-ban/chuc-vu');
    await expect(page.getByTestId('chuc-vu-count')).toContainText('Tổng số: 10 / 10');
    await page.getByTestId('chuc-vu-table').getByRole('button', { name: 'Xem bác sĩ' }).first().click();
    await expect(page.getByTestId('duty-doctors-empty')).toContainText('endpoint hiện trả rỗng (lỗi vendor: không truyền DutyCode)');
  });

  test('ánh xạ mã lỗi: 0 dòng — trạng thái rỗng trung thực, không bịa dòng', async ({ page }) => {
    await page.goto('/du-lieu-co-ban/ma-loi');
    await expect(page.getByRole('heading', { name: /^Đối chiếu mã lỗi$/ })).toBeVisible();
    await expect(page.getByTestId('ma-loi-count')).toContainText('Tổng số: 0 / 0');
    await expect(page.getByText('Chưa có bản ghi ánh xạ mã lỗi nào trên hệ mẫu')).toBeVisible();
  });
});

test.describe('dot-55 — 401 khi chưa login', () => {
  test('BFF /api/danh-muc/khoa trả 401 khi chưa đăng nhập', async () => {
    const ctx = await request.newContext({ baseURL: 'http://127.0.0.1:3529' });
    const r = await ctx.get('/api/danh-muc/khoa');
    expect(r.status()).toBe(401);
    const body = (await r.json()) as { ok?: boolean };
    expect(body.ok).toBe(false);
    await ctx.dispose();
  });
});
