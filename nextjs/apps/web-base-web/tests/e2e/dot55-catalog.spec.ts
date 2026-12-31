import { expect, request, test } from '@playwright/test';

/**
 * E2E dot-55 #60 — danh mục dùng chung chỉ-đọc (Base Web).
 * - Login ĐÚNG 1 lần duy nhất trong globalSetup (dot55.setup.ts), lưu
 *   storageState vào /tmp/dot55-auth.json, mọi test tái dùng phiên đó
 *   (không login lại từng test).
 * - Mật khẩu demo lấy lúc chạy qua env DOT55_E2E_PASSWORD (đọc bằng
 *   rs2-sql.sh, KHÔNG ghi vào file/test). Không có test sai mật khẩu.
 * - Mỗi trang: đúng số dòng thật (probe dot-55), tìm kiếm lọc đúng, phân trang,
 *   trạng thái rỗng trung thực (ma-loi), 401 khi chưa login (1 test).
 * - Số dòng thật (probe 2026-12-12, BaseAPI 7001; khoa qua BFF lọc theo org nên 17,
 *   probe thô 18): khoa 17, dân tộc 71,
 *   quốc tịch 262, tính chất BN 3, chức vụ 10, khu bệnh 3, khu theo khoa 4,
 *   nhóm thu phí 57, trả tiền mặt 3, Sys_Items 72, map mã lỗi 0.
 *
 * Vòng 53 S2 — khớp giao diện mẫu 3 hiện tại (thanh trên xanh biển đậm,
 * menu NGANG không thanh bên, nội dung full màn hình, nhãn tiếng Việt
 * có dấu): tiêu đề sys-items nay là "Từ điển dùng chung", ghi chú
 * readonly-note nay là "Phần ghi ở mục quản trị bên dưới.", trạng thái
 * rỗng mã lỗi/bác sĩ theo chức vụ đã bỏ chữ mẫu cũ và tên trường gốc.
 * Selector bền: ưu tiên role + tên truy cập tiếng Việt có dấu (heading
 * cấp 1, searchbox theo aria-label "Tìm kiếm … — Danh sách …", vùng
 * bảng theo aria-label, nút phân trang theo aria-label), data-testid
 * chỉ giữ cho khối đếm/phân trang vốn là khóa ổn định của CatalogClient.
 * Từ khóa tìm kiếm giữ nguyên không dấu như probe gốc: CatalogClient lọc
 * theo tên/mã/mã vần bằng includes() thường (không gấp dấu), nên đổi
 * sang từ có dấu có thể không khớp dữ liệu gốc — nhãn hiển thị có dấu,
 * từ khóa là dữ liệu tra cứu, không phải nhãn.
 */

const AUTH_FILE = '/tmp/dot55-auth.json';
// Khớp baseURL trong playwright.dot55.config.ts (staging vòng 3529).
const BASE_URL = 'http://127.0.0.1:3529';

test.beforeAll(async () => {
  test.skip(!process.env.DOT55_E2E_PASSWORD, 'Thiếu env DOT55_E2E_PASSWORD — bỏ qua suite cần login đúng');
});

test.use({ storageState: AUTH_FILE });

interface CatalogCase {
  href: string;
  testId: string;
  heading: RegExp;
  /** aria-label ô tìm kiếm: `${searchPlaceholder} — ${caption}` (CatalogClient). */
  searchLabel: string;
  /** caption bảng: aria-label vùng bảng `Bảng dữ liệu: ${caption}, …`. */
  caption: string;
  total: number;
  searchTerm: string;
  searchExpected: string;
}

const cases: CatalogCase[] = [
  { href: '/du-lieu-co-ban/khoa', testId: 'khoa', heading: /^Khoa$/, searchLabel: 'Tìm kiếm khoa (tên / mã / mã vần) — Danh sách khoa', caption: 'Danh sách khoa', total: 17, searchTerm: 'KS04', searchExpected: '1 / 17' },
  { href: '/du-lieu-co-ban/dan-toc', testId: 'dan-toc', heading: /^Dân tộc$/, searchLabel: 'Tìm kiếm dân tộc (tên / mã / mã vần) — Danh sách dân tộc', caption: 'Danh sách dân tộc', total: 71, searchTerm: 'Bo Y', searchExpected: '2 / 71' },
  { href: '/du-lieu-co-ban/quoc-tich', testId: 'quoc-tich', heading: /^Quốc tịch$/, searchLabel: 'Tìm kiếm quốc tịch (tên / mã / mã vần) — Danh sách quốc tịch', caption: 'Danh sách quốc tịch', total: 262, searchTerm: 'Trung Quoc', searchExpected: '2 / 262' },
  { href: '/du-lieu-co-ban/tinh-chat-benh-nhan', testId: 'tinh-chat-benh-nhan', heading: /^Tính chất bệnh nhân$/, searchLabel: 'Tìm kiếm tính chất bệnh nhân (tên / mã / mã vần) — Danh sách tính chất bệnh nhân', caption: 'Danh sách tính chất bệnh nhân', total: 3, searchTerm: 'Tu chi tra', searchExpected: '1 / 3' },
  { href: '/du-lieu-co-ban/khu-benh', testId: 'khu-benh', heading: /^Khu bệnh$/, searchLabel: 'Tìm kiếm khu bệnh (tên / mã / mã vần) — Danh sách khu bệnh', caption: 'Danh sách khu bệnh', total: 3, searchTerm: 'Khu 1 Khoa Noi', searchExpected: '1 / 3' },
  { href: '/du-lieu-co-ban/nhom-thu-phi', testId: 'nhom-thu-phi', heading: /^Nhóm thu phí$/, searchLabel: 'Tìm kiếm nhóm thu phí (tên / mã / mã vần) — Danh sách nhóm thu phí', caption: 'Danh sách nhóm thu phí', total: 57, searchTerm: 'Phi xet nghiem', searchExpected: '5 / 57' },
  { href: '/du-lieu-co-ban/phuong-thuc-tra-tien-mat', testId: 'tra-tien-mat', heading: /^Phương thức trả tiền mặt$/, searchLabel: 'Tìm kiếm phương thức (tên / mã) — Danh sách phương thức trả tiền mặt', caption: 'Danh sách phương thức trả tiền mặt', total: 3, searchTerm: 'Tien mat', searchExpected: '1 / 3' },
  { href: '/du-lieu-co-ban/sys-items', testId: 'sys-items', heading: /^Từ điển dùng chung$/, searchLabel: 'Tìm kiếm nhóm (loại) — Danh sách nhóm từ điển', caption: 'Danh sách nhóm từ điển', total: 72, searchTerm: 'OrganizeType', searchExpected: '1 / 72' },
];

test.describe('dot-55 — danh mục chỉ-đọc: số dòng thật + tìm kiếm', () => {
  test('khung mẫu 3: menu ngang điều hướng chính + đường dẫn phân cấp, không thanh bên', async ({ page }) => {
    await page.goto('/du-lieu-co-ban/khoa');
    // Menu NGANG máy tính (Desktop Firefox của config dot55): landmark
    // riêng, nhóm "Dữ liệu cơ bản" là mục ngang thả xuống.
    const mainNav = page.getByRole('navigation', { name: 'Điều hướng chính Base Web', exact: true });
    await expect(mainNav).toBeVisible();
    await expect(mainNav.getByText('Dữ liệu cơ bản', { exact: true })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Đường dẫn phân cấp' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: /^Khoa$/ })).toBeVisible();
  });

  for (const c of cases) {
    test(`${c.href} tải đúng ${c.total} dòng, tìm kiếm lọc đúng`, async ({ page }) => {
      await page.goto(c.href);
      await expect(page.getByRole('heading', { level: 1, name: c.heading })).toBeVisible();
      await expect(page.getByTestId('readonly-note')).toContainText('Phần ghi ở mục quản trị bên dưới.');
      await expect(page.getByTestId(`${c.testId}-count`)).toContainText(`Tổng số: ${c.total} / ${c.total} dòng`);
      await page.getByRole('searchbox', { name: c.searchLabel, exact: true }).fill(c.searchTerm);
      await expect(page.getByTestId(`${c.testId}-count`)).toContainText(`Tổng số: ${c.searchExpected} dòng`);
      const tableRegion = page.getByRole('region', {
        name: `Bảng dữ liệu: ${c.caption}, cuộn ngang để xem thêm cột`,
        exact: true,
      });
      await expect(tableRegion.getByRole('table')).toBeVisible();
    });
  }

  test('quốc tịch: phân trang hoạt động (262 dòng, 27 trang)', async ({ page }) => {
    await page.goto('/du-lieu-co-ban/quoc-tich');
    await expect(page.getByTestId('quoc-tich-count')).toContainText('Tổng số: 262 / 262 dòng');
    const pagination = page.getByRole('navigation', { name: 'Phân trang Danh sách quốc tịch', exact: true });
    await expect(pagination).toContainText('Trang 1 / 27 — 262 dòng.');
    await pagination.getByRole('button', { name: 'Trang sau, tới trang 2 — Danh sách quốc tịch', exact: true }).click();
    await expect(pagination).toContainText('Trang 2 / 27 — 262 dòng.');
    await pagination.getByRole('button', { name: 'Trang trước, tới trang 1 — Danh sách quốc tịch', exact: true }).click();
    await expect(pagination).toContainText('Trang 1 / 27 — 262 dòng.');
  });

  test('khu theo khoa: 4 dòng quan hệ khoa–khu', async ({ page }) => {
    await page.goto('/du-lieu-co-ban/khu-benh');
    await expect(page.getByTestId('khu-theo-khoa-count')).toContainText('Tổng số: 4 / 4 dòng');
    await page
      .getByRole('searchbox', { name: 'Tìm kiếm quan hệ (tên khoa / tên khu / mã) — Danh sách quan hệ khu theo khoa', exact: true })
      .fill('Khoa Noi');
    await expect(page.getByTestId('khu-theo-khoa-count')).toContainText('Tổng số: 2 / 4 dòng');
  });

  test('chức vụ: 10 dòng; bấm 1 chức vụ → bác sĩ trả rỗng trung thực (lỗi nhà cung cấp gốc)', async ({ page }) => {
    await page.goto('/du-lieu-co-ban/chuc-vu');
    await expect(page.getByRole('heading', { level: 1, name: /^Chức vụ$/ })).toBeVisible();
    await expect(page.getByTestId('chuc-vu-count')).toContainText('Tổng số: 10 / 10 dòng');
    // Tên truy cập nút dòng: "Xem bác sĩ Danh sách chức vụ <tên> — <mã>"
    // (CatalogClient ghép selectLabel + caption + định danh dòng).
    await page
      .getByTestId('chuc-vu-table')
      .getByRole('button', { name: /^Xem bác sĩ Danh sách chức vụ\b/ })
      .first()
      .click();
    await expect(page.getByTestId('duty-doctors-empty')).toContainText(
      'Chưa có bác sĩ ngoại trú nào cho chức vụ này — hệ thống gốc hiện trả rỗng (lỗi của nhà cung cấp gốc: không truyền mã chức vụ khi truy vấn).',
    );
  });

  test('ánh xạ mã lỗi: 0 dòng — trạng thái rỗng trung thực, không bịa dòng', async ({ page }) => {
    await page.goto('/du-lieu-co-ban/ma-loi');
    await expect(page.getByRole('heading', { level: 1, name: /^Đối chiếu mã lỗi$/ })).toBeVisible();
    await expect(page.getByTestId('ma-loi-count')).toContainText('Tổng số: 0 / 0 dòng');
    await expect(page.getByText('Chưa có bản ghi ánh xạ mã lỗi nào', { exact: true })).toBeVisible();
    await expect(
      page.getByText('Bảng ánh xạ mã lỗi hiện đang trống — đây là dữ liệu thật, không phải lỗi tải.', { exact: true }),
    ).toBeVisible();
  });
});

test.describe('dot-55 — 401 khi chưa login', () => {
  test('BFF /api/danh-muc/khoa trả 401 khi chưa đăng nhập', async () => {
    const ctx = await request.newContext({ baseURL: BASE_URL });
    const r = await ctx.get('/api/danh-muc/khoa');
    expect(r.status()).toBe(401);
    const body = (await r.json()) as { ok?: boolean };
    expect(body.ok).toBe(false);
    await ctx.dispose();
  });
});
