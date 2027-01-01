import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1538 (residual thong-bao-chua-doc, stacked dot-1517): giao diện từng
 * khẳng định tĩnh hàng đợi mẫu có 0 dòng / 0 tin là dữ liệu thật và nói chỉ
 * quản trị viên xem thêm mục chờ xử lý, trong khi NoticeTabs hiện cả hai tab
 * vô điều kiện sau đăng nhập và ManageBrowse phân biệt empty với error
 * (ErrorState kèm thử lại). Điều kiện gốc: chưa đọc = NoticeStu=Send quá
 * 1 giờ (NoticeUnReadProc), chờ xử lý = NoticeImmediatelyWaitProc (xử lý ngay).
 * Chỉ khóa wording/empty-error; không đổi apiPath/payload/value, không đụng
 * Sfzh/HealthCardNo hay TinNhan (phụ thuộc dot-1137 + dot-1242).
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const page = read('src/app/thong-bao-chua-doc/page.tsx');
const tabs = read('src/components/NoticeTabs.tsx');
const browse = read('src/components/ManageBrowse.tsx');

describe('dot-1538 MRQC residual thong-bao-chua-doc', () => {
  it('không khẳng định tĩnh 0 dòng/0 tin hay chờ mở khóa bằng dữ liệu mẫu', () => {
    for (const src of [page, tabs]) {
      expect(src).not.toContain('Hàng đợi thông báo trên bản mẫu đang có 0 dòng');
      expect(src).not.toContain('0 tin chưa đọc / 0 tin chờ xử lý là dữ liệu thật');
      expect(src).not.toContain('Bổ sung dữ liệu mẫu thật sẽ mở khóa trang này');
    }
    expect(page).toContain('Danh sách trống không đồng nghĩa lỗi tải.');
  });

  it('empty đúng điều kiện gốc và phân biệt lỗi tải kèm thử lại', () => {
    expect(tabs).toContain(
      'emptyDescription="Hiện không có tin đã gửi quá 1 giờ mà chưa đọc. Nếu tải lỗi, trang hiện lỗi kèm nút thử lại thay vì danh sách trống."',
    );
    expect(tabs).toContain(
      'emptyDescription="Hiện không có tin đang chờ xử lý ngay. Nếu tải lỗi, trang hiện lỗi kèm nút thử lại thay vì danh sách trống."',
    );
    expect(page).toContain('chưa đọc là tin đã gửi');
    expect(page).toContain('quá 1 giờ mà chưa đọc, chờ xử lý là tin đang chờ xử lý ngay');
    // Đối chiếu code: ManageBrowse thật sự có khối lỗi + Thử lại riêng với empty
    // (vòng 33 S3: khối lỗi tự vẽ thay ErrorState dùng chung để giữ focus).
    expect(browse).toContain('<span role="alert"');
    expect(browse).toContain('void fetchRows(requestedParams ?? params)');
    expect(browse).toContain('emptyDescription={emptyDescription}');
  });

  it('wording quyền xem khớp code: cả hai tab hiện sau đăng nhập, không gate quản trị viên', () => {
    expect(page).not.toContain('quản trị viên xem thêm mục chờ xử lý');
    expect(page).toContain(
      'Sau khi đăng nhập, cả hai mục chưa đọc và chờ xử lý đều xem được tại trang này.',
    );
    expect(tabs).toContain('data-testid="notice-tab-chua-doc"');
    expect(tabs).toContain('data-testid="notice-tab-cho-xu-ly"');
  });

  it('giữ apiPath hai tab và nhãn Ưu tiên không kèm mã thô px', () => {
    expect(tabs).toContain('apiPath="/api/qc/thong-bao/chua-doc"');
    expect(tabs).toContain('apiPath="/api/qc/thong-bao/cho-xu-ly"');
    expect(tabs).toContain("label: 'Ưu tiên', field: 'px'");
    expect(tabs).not.toContain('Ưu tiên (px)');
    expect(page).toContain('<NoticeTabs />');
  });
});
