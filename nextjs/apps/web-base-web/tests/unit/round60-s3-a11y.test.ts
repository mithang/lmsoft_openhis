import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 60 slice S3 web-base-web — a11y trong src/components/**:
 * tên truy cập khớp chữ nhìn thấy cả khi nút đang bận
 * (nhãn trong tên, WCAG 2.5.3), nối tiếp vòng 59 ở src/app.
 *
 * Khuyết thật 1: năm nút trong components đổi chữ nhìn thấy khi
 * bận ("Đang tải lại…", "Đang tìm…", "Đang lưu…", "Đang tải…")
 * nhưng aria-label tĩnh không chứa chữ đang hiện — người điều
 * khiển bằng giọng nói đọc đúng chữ trên màn hình thì không
 * khớp tên nút, trình đọc màn hình nghe tên cũ trong khi mắt
 * thấy trạng thái bận (aria-busy không thay được chữ nhìn
 * thấy). Nay aria-label đổi theo cùng điều kiện với chữ nhìn
 * thấy và mở đầu bằng chính chữ đó, phần ngữ cảnh phía sau giữ
 * nguyên. Các nút bận khác (Đăng nhập, Đăng xuất, Đổi mật
 * khẩu, Xuất Excel) không có aria-label nên tên tự theo chữ
 * nhìn thấy — rà soát giữ nguyên.
 *
 * Khuyết thật 2: nút xóa điều kiện ở ServerPagedBrowse hiện
 * chữ "Xóa điều kiện tìm và tải lại" nhưng aria-label chèn tên
 * danh mục vào giữa ("Xóa điều kiện tìm {caption} và tải
 * lại") nên chữ nhìn thấy không còn nguyên vẹn trong tên. Nay
 * tên mở đầu bằng nguyên chữ nhìn thấy rồi tới danh mục.
 *
 * Rà soát cùng vòng không thấy khuyết khác trong phạm vi:
 * chữ/nền đang dùng đạt AA (thấp nhất #5A6B76 trên #F0F4F5 là
 * 4,99:1), viền tiêu điểm 2px #003087, đích chạm 44px, không
 * tabIndex dương. Giao diện, data-testid và nghiệp vụ giữ
 * nguyên. Guard quét tĩnh, không thay kiểm chứng trình đọc
 * màn hình thật (BLOCKED trong VM) hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const crud = read('src/components/BaseCrudClient.tsx');
const clients = read('src/components/ClientsDataPanel.tsx');
const serverPaged = read('src/components/ServerPagedBrowse.tsx');

describe('vòng 60 S3 — tên nút bận chứa chữ đang hiện (WCAG 2.5.3)', () => {
  it('BaseCrudClient: tải lại ở hộp lỗi và tìm kiếm đổi tên theo chữ bận', () => {
    expect(crud).toContain(
      "aria-label={loading ? `Đang tải lại… — ${config.title}` : `Tải lại danh sách ${config.title}`}",
    );
    expect(crud).toContain("{loading ? 'Đang tải lại…' : 'Tải lại danh sách'}");
    expect(crud).toContain(
      "aria-label={loading ? `Đang tìm… trong ${config.title}` : `Tìm kiếm trong ${config.title}`}",
    );
    expect(crud).toContain("{loading ? 'Đang tìm…' : 'Tìm kiếm'}");
  });

  it('BaseCrudClient: lưu liên hệ và lưu biểu mẫu đổi tên theo chữ bận', () => {
    expect(crud).toContain(
      'aria-label={checkSaving ? `Đang lưu… — liên hệ ${checkSelectorLabel.toLowerCase()}` : ' +
        '`Lưu liên hệ ${checkSelectorLabel.toLowerCase()}${checkPanel.title ? ` — ${checkPanel.title}` : \'\'}`}',
    );
    expect(crud).toContain("{checkSaving ? 'Đang lưu…' : 'Lưu liên hệ'}");
    expect(crud).toContain(
      "aria-label={saving ? `Đang lưu… — ${config.title}` : editLoading ? `Đang tải… — ${config.title}` : `Lưu ${config.title}`}",
    );
    expect(crud).toContain("{saving ? 'Đang lưu…' : editLoading ? 'Đang tải…' : 'Lưu'}");
  });

  it('ClientsDataPanel: nút tải lại đổi tên theo chữ bận, đích chạm vẫn 44px', () => {
    expect(clients).toContain(
      "aria-label={loading ? 'Đang tải… — dữ liệu khởi tạo phía máy khách' : 'Tải lại dữ liệu khởi tạo phía máy khách'}",
    );
    expect(clients).toContain("{loading ? 'Đang tải…' : 'Tải lại'}");
    expect(clients).toContain('min-h-[44px] min-w-[44px]');
    expect(clients).toContain('aria-busy={loading || undefined}');
  });
});

describe('vòng 60 S3 — chữ nhìn thấy nguyên vẹn trong tên nút xóa điều kiện', () => {
  it('ServerPagedBrowse: tên mở đầu bằng nguyên chữ trên nút rồi tới danh mục', () => {
    expect(serverPaged).toContain(
      'aria-label={`Xóa điều kiện tìm và tải lại — ${caption}`}',
    );
    expect(serverPaged).not.toContain('Xóa điều kiện tìm ${caption} và tải lại');
    expect(serverPaged).toContain('Xóa điều kiện tìm và tải lại');
    expect(serverPaged).toContain('min-h-[44px] min-w-[44px]');
  });

  it('không tệp đã sửa nào chứa chữ Hán và nhãn tiếng Việt vẫn có dấu', () => {
    for (const src of [crud, clients, serverPaged]) {
      expect(src).not.toMatch(/[぀-ヿ㐀-鿿]/);
    }
    expect(crud).toContain('Đang tải lại…');
    expect(serverPaged).toContain('Xóa điều kiện tìm và tải lại');
  });
});
