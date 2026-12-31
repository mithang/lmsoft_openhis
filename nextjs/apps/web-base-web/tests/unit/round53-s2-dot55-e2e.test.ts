import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 53 S2 web-base-web — guard tĩnh cho e2e dot55 khớp giao diện
 * mẫu 3 hiện tại (menu ngang, nhãn tiếng Việt có dấu, selector bền).
 *
 * Planning: rà dot55-catalog.spec.ts + dot55.setup.ts đối chiếu
 * CatalogPageShell/CatalogClient/Shell và từng trang danh mục.
 * Review: 4 nhãn kỳ vọng đã cũ thật — tiêu đề sys-items, ghi chú
 * readonly-note, trạng thái rỗng mã lỗi, trạng thái rỗng bác sĩ theo
 * chức vụ; selector cũ dựa testid cho ô tìm/nút phân trang trong khi
 * tên truy cập tiếng Việt đã ổn định. Development: sửa tối thiểu 2
 * file e2e, giữ nguyên số dòng/từ khóa probe gốc (lọc includes()
 * không gấp dấu nên từ khóa không dấu là dữ liệu tra cứu, không đổi).
 * Testing: guard này (không chạy e2e thật/login/build theo phạm vi).
 * Review/Publishing: commit nhánh riêng, không merge/push.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const spec = read('tests/e2e/dot55-catalog.spec.ts');
const setup = read('tests/e2e/dot55.setup.ts');
const config = read('playwright.dot55.config.ts');
const shell = read('src/components/Shell.tsx');
const catalogShell = read('src/app/du-lieu-co-ban/CatalogPageShell.tsx');
const catalogClient = read('src/app/du-lieu-co-ban/CatalogClient.tsx');
const dutyDoctors = read('src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx');

/** Trang danh mục -> tiêu đề h1 thật trong page.tsx. */
const pageTitles: Record<string, string> = {
  khoa: 'Khoa',
  'dan-toc': 'Dân tộc',
  'quoc-tich': 'Quốc tịch',
  'tinh-chat-benh-nhan': 'Tính chất bệnh nhân',
  'khu-benh': 'Khu bệnh',
  'nhom-thu-phi': 'Nhóm thu phí',
  'phuong-thuc-tra-tien-mat': 'Phương thức trả tiền mặt',
  'sys-items': 'Từ điển dùng chung',
  'chuc-vu': 'Chức vụ',
  'ma-loi': 'Đối chiếu mã lỗi',
};

describe('vòng 53 S2 — e2e dot55 khớp mẫu 3', () => {
  it('tiêu đề kỳ vọng trong spec khớp title thật của từng trang', () => {
    for (const [slug, title] of Object.entries(pageTitles)) {
      const page = read(`src/app/du-lieu-co-ban/${slug}/page.tsx`);
      expect(page, slug).toContain(`title="${title}"`);
      expect(spec, slug).toContain(`/^${title}$/`);
    }
    // Nhãn cũ trước mẫu 3 không được quay lại làm kỳ vọng.
    expect(spec).not.toContain('heading: /^Sys_Items/');
  });

  it('ghi chú readonly-note khớp CatalogPageShell hiện tại', () => {
    expect(catalogShell).toContain('note="Phần ghi ở mục quản trị bên dưới."');
    expect(catalogShell).toContain('noteTestId="readonly-note"');
    expect(spec).toContain("toContainText('Phần ghi ở mục quản trị bên dưới.')");
    expect(spec).not.toContain("toContainText('Chỉ đọc')");
  });

  it('menu ngang mẫu 3: landmark + nhóm Dữ liệu cơ bản + breadcrumb', () => {
    expect(shell).toContain('aria-label="Điều hướng chính Base Web"');
    expect(shell).toContain('aria-label="Đường dẫn phân cấp"');
    expect(shell).toContain("group: 'Dữ liệu cơ bản'");
    expect(spec).toContain("name: 'Điều hướng chính Base Web', exact: true");
    expect(spec).toContain("name: 'Đường dẫn phân cấp'");
    expect(spec).toContain("getByText('Dữ liệu cơ bản', { exact: true })");
  });

  it('selector bền: searchbox/vùng bảng/phân trang theo tên truy cập có dấu', () => {
    // CatalogClient ghép aria-label từ searchPlaceholder + caption.
    expect(catalogClient).toContain('aria-label={`${searchPlaceholder} — ${caption}`}');
    expect(catalogClient).toContain('aria-label={`Bảng dữ liệu: ${caption}, cuộn ngang để xem thêm cột`}');
    expect(catalogClient).toContain('aria-label={`Phân trang ${caption}`}');
    for (const label of [
      'Tìm kiếm khoa (tên / mã / mã vần) — Danh sách khoa',
      'Tìm kiếm dân tộc (tên / mã / mã vần) — Danh sách dân tộc',
      'Tìm kiếm quốc tịch (tên / mã / mã vần) — Danh sách quốc tịch',
      'Tìm kiếm tính chất bệnh nhân (tên / mã / mã vần) — Danh sách tính chất bệnh nhân',
      'Tìm kiếm khu bệnh (tên / mã / mã vần) — Danh sách khu bệnh',
      'Tìm kiếm nhóm thu phí (tên / mã / mã vần) — Danh sách nhóm thu phí',
      'Tìm kiếm phương thức (tên / mã) — Danh sách phương thức trả tiền mặt',
      'Tìm kiếm nhóm (loại) — Danh sách nhóm từ điển',
      'Tìm kiếm quan hệ (tên khoa / tên khu / mã) — Danh sách quan hệ khu theo khoa',
      'Phân trang Danh sách quốc tịch',
      'Trang sau, tới trang 2 — Danh sách quốc tịch',
      'Trang trước, tới trang 1 — Danh sách quốc tịch',
    ]) {
      expect(spec, label).toContain(label);
    }
    expect(spec).toContain("getByRole('searchbox'");
    expect(spec).toContain("getByRole('region'");
    // Không quay lại bấm phân trang/tìm kiếm chỉ bằng testid.
    expect(spec).not.toContain("getByTestId('quoc-tich-next')");
    expect(spec).not.toContain("getByTestId('quoc-tich-prev')");
    expect(spec).not.toContain('-search`).fill');
  });

  it('câu tổng số/phân trang khớp CatalogClient (có hậu tố dòng)', () => {
    expect(catalogClient).toContain('Tổng số: {filtered.length} / {rows.length} dòng');
    expect(catalogClient).toContain('Trang {safePage} / {totalPages} — {filtered.length} dòng.');
    expect(spec).toContain('Tổng số: ${c.total} / ${c.total} dòng');
    expect(spec).toContain('Trang 1 / 27 — 262 dòng.');
  });

  it('trạng thái rỗng mã lỗi + bác sĩ theo chức vụ khớp chữ hiện tại', () => {
    const maLoi = read('src/app/du-lieu-co-ban/ma-loi/page.tsx');
    expect(maLoi).toContain('emptyTitle="Chưa có bản ghi ánh xạ mã lỗi nào"');
    expect(maLoi).toContain(
      'emptyDescription="Bảng ánh xạ mã lỗi hiện đang trống — đây là dữ liệu thật, không phải lỗi tải."',
    );
    expect(spec).toContain("getByText('Chưa có bản ghi ánh xạ mã lỗi nào', { exact: true })");
    expect(spec).not.toContain('trên hệ mẫu');

    expect(dutyDoctors).toContain('hệ thống gốc hiện trả rỗng (lỗi của nhà cung cấp gốc:');
    expect(dutyDoctors).toContain('không truyền mã chức vụ khi truy vấn)');
    expect(spec).toContain('không truyền mã chức vụ khi truy vấn).');
    expect(spec).not.toContain('không truyền DutyCode');
    // Nút dòng ghép selectLabel + caption + định danh.
    expect(spec).toContain('name: /^Xem bác sĩ Danh sách chức vụ\\b/');
  });

  it('setup/spec/config cùng cổng staging 3529, login đúng 1 lần qua env', () => {
    for (const src of [spec, setup, config]) {
      expect(src).toContain('http://127.0.0.1:3529');
    }
    expect(setup).toContain("ctx.post('/api/auth/login'");
    expect(setup).toContain('process.env.DOT55_E2E_PASSWORD');
    expect(setup).toContain('headers: { Origin: BASE_URL }');
    expect(spec).toContain('process.env.DOT55_E2E_PASSWORD');
    // Không ghi mật khẩu thật vào file e2e.
    expect(setup).not.toMatch(/password:\s*['"][^'"]+['"]/);
  });
});
