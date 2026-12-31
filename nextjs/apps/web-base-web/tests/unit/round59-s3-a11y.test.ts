import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 59 slice S3 web-base-web — a11y trong src/app/**: tên
 * truy cập khớp chữ nhìn thấy.
 *
 * Khuyết thật 1 (nhãn trong tên, WCAG 2.5.3): hai liên kết có
 * aria-label không chứa đủ chữ nhìn thấy theo thứ tự trên màn
 * hình — thẻ chỉ số trang chủ thiếu dòng trạng thái "Đang kết
 * nối"/"Chưa kết nối" trong tên truy cập, liên kết mã tài
 * khoản ở danh sách người dùng đặt mã nhìn thấy ở cuối tên
 * trong ngoặc. Người dùng điều khiển bằng giọng nói đọc đúng
 * chữ trên màn hình thì không khớp tên liên kết. Rà toàn bộ
 * aria-label của phần tử tương tác trong src/app: các nơi còn
 * lại (tìm kiếm, xóa từ khóa, chọn dòng, phân trang, sắp xếp,
 * thử lại khoa, xem chi tiết) đều mở đầu bằng chữ nhìn thấy
 * nên giữ nguyên.
 *
 * Khuyết thật 2: bốn vùng section trang chủ dùng aria-label
 * diễn giải khác chữ tiêu đề h2 bên trong (một vùng trùng hệt
 * tiêu đề), trong khi các trang khác của cổng đã lấy tên vùng
 * từ chính tiêu đề qua aria-labelledby (mẫu dot-3374). Người
 * dùng trình đọc màn hình duyệt theo mốc vùng nghe một tên,
 * duyệt theo tiêu đề nghe tên khác cho cùng một khối. Nay bốn
 * vùng lấy tên từ tiêu đề h2 của chúng.
 *
 * Khuyết thật 3: câu hướng dẫn bộ lọc người dùng bảo "chọn
 * khoa rồi bấm Tìm kiếm" nhưng ô chọn khoa áp dụng ngay khi
 * đổi (như sắp xếp/số dòng) — danh sách tải lại và tiêu điểm
 * được trả về ô chọn trước khi người dùng kịp bấm Tìm kiếm,
 * trái hẳn hướng dẫn. Nay câu chữ nói đúng hành vi thật,
 * không đổi nghiệp vụ lọc.
 *
 * Giao diện thường, đích chạm 44px, nhãn tiếng Việt có dấu,
 * data-testid và nghiệp vụ giữ nguyên. Guard quét tĩnh, không
 * thay kiểm chứng trình đọc màn hình thật (BLOCKED trong VM)
 * hay web-checker live của vòng.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const home = read('src/app/page.tsx');
const users = read('src/app/quan-tri/nguoi-dung/UsersClient.tsx');

describe('vòng 59 S3 — nhãn trong tên của liên kết (WCAG 2.5.3)', () => {
  it('thẻ chỉ số trang chủ: tên chứa nhãn, giá trị, trạng thái và ghi chú đúng thứ tự nhìn thấy', () => {
    expect(home).toContain(
      'aria-label={k.connected ? `${k.label}: ${k.value}. Đang kết nối. ${k.note}` : ' +
        '`${k.label}: ${k.value}. Chưa kết nối được dữ liệu thật, số liệu chưa tải được ' +
        'và không phải bằng 0. ${k.note}`}',
    );
    // Chữ trạng thái nhìn thấy trên thẻ vẫn giữ nguyên hai nhánh.
    expect(home).toContain("{k.connected ? 'Đang kết nối' : 'Chưa kết nối'}");
    expect(home).toContain('min-h-[44px]');
  });

  it('liên kết mã tài khoản: tên mở đầu bằng mã nhìn thấy rồi tới hành động và tên nhân viên', () => {
    expect(users).toContain(
      'aria-label={`${text(r.account)} — xem hồ sơ người dùng ${text(r.name)}`}',
    );
    expect(users).not.toContain('Xem hồ sơ người dùng ${text(r.name)} (${text(r.account)})');
    // Liên kết xem chi tiết kề bên vẫn mở đầu bằng chữ nhìn thấy.
    expect(users).toContain(
      'aria-label={`Xem chi tiết người dùng ${text(r.name)} (${text(r.account)})`}',
    );
  });
});

describe('vòng 59 S3 — vùng trang chủ lấy tên từ tiêu đề h2 nhìn thấy', () => {
  it('bốn vùng dùng aria-labelledby trỏ tới h2 của chính chúng', () => {
    for (const id of [
      'trang-chu-bieu-do-tieu-de',
      'trang-chu-nhom-danh-muc-tieu-de',
      'trang-thai-ket-noi-tieu-de',
      'trang-chu-du-lieu-tham-chieu-tieu-de',
    ]) {
      expect(home).toContain(`aria-labelledby="${id}"`);
      expect(home).toContain(`<h2 id="${id}"`);
    }
    // Không còn aria-label diễn giải riêng cho bốn vùng này;
    // mốc điều hướng/danh sách và biểu mẫu tìm kiếm giữ nguyên.
    expect(home).not.toContain('aria-label="Biểu đồ số lượng người khám"');
    expect(home).not.toContain('aria-label="Nhóm danh mục quản trị"');
    expect(home).not.toContain('aria-label="Trạng thái kết nối"');
    expect(home).not.toContain('aria-label="Dữ liệu tham chiếu thật"');
    expect(home).toContain('aria-label="Truy cập nhanh"');
    expect(home).toContain('data-testid="connection-status"');
  });
});

describe('vòng 59 S3 — hướng dẫn bộ lọc người dùng nói đúng hành vi thật', () => {
  it('chọn khoa áp dụng ngay như sắp xếp/số dòng, chỉ từ khóa chờ bấm Tìm kiếm', () => {
    expect(users).toContain(
      'Nhập từ khóa rồi bấm Tìm kiếm; chọn khoa, đổi sắp xếp và số dòng áp dụng ngay cho trang hiện tại.',
    );
    expect(users).not.toContain('chọn khoa rồi bấm Tìm kiếm');
    // Hành vi thật phía sau câu chữ giữ nguyên: đổi khoa đặt ý
    // định tiêu điểm và về trang 1 ngay trong onChange.
    expect(users).toContain("pendingFocusRef.current = 'dept';");
    expect(users).toContain('setDept(e.target.value);');
  });

  it('không tệp đã sửa nào chứa chữ Hán và nhãn tiếng Việt vẫn có dấu', () => {
    for (const src of [home, users]) {
      expect(src).not.toMatch(/[぀-ヿ㐀-鿿]/);
    }
    expect(home).toContain('Đang kết nối');
    expect(users).toContain('xem hồ sơ người dùng');
  });
});
