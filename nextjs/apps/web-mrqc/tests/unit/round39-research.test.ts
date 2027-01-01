import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round39-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 39 nghiên cứu hồ sơ truyền máu web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-38', () => {
    expect(doc).toContain('`cfe607f64`');
    expect(doc).toContain('`dot-mrqc-r39-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ truyền máu như một đối tượng chất lượng độc lập',
    );
  });

  it('neo hiện trạng: chưa truy xuất hai chiều, chưa số phận cuối, chưa chỉ số', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chuỗi truy xuất chế phẩm máu hai chiều',
      'chưa có đối soát số phận cuối của đơn vị máu đã cấp phát',
      'chưa có kiểm tra ghi nhận phản ứng truyền máu và khép kín điều tra phản ứng',
      'chưa có chỉ số chất lượng hồ sơ truyền máu',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('SHOT và NHS: truy xuất hai chiều, máu nhầm ống bắt đầu từ lấy mẫu', () => {
    for (const s of [
      'truy xuất đầy đủ từ người hiến tới người nhận và ngược lại',
      'một đơn vị máu đã cấp phát mà không có kết cục cuối là khoảng trống truy xuất',
      'lỗi máu nhầm ống',
      'dán nhãn xa người bệnh',
      'công nghệ không thay thế xác định đúng người bệnh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quản lý máu người bệnh: chỉ định, đồng thuận, đánh giá lại sau từng đơn vị', () => {
    for (const s of [
      'năm mươi tám phẩy ba phần trăm',
      'đồng thuận truyền máu, chỉ định truyền hồng cầu, huyết tương, tiểu cầu',
      'tỷ lệ truyền một đơn vị kèm đánh giá lại trước đơn vị tiếp theo',
      'MRQC chỉ đo tuân thủ chính sách đã phê duyệt, không tự đặt ngưỡng điều trị',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: mã đơn vị, số phận cuối, kiểm tra tại giường', () => {
    for (const s of [
      'Epic có mô-đun thực hiện chế phẩm máu',
      'Oracle Health có phần mềm ngân hàng máu theo dõi điện tử máu và chế phẩm máu từ tiếp nhận tới số phận cuối',
      'MEDITECH Expanse có giải pháp ngân hàng máu',
      'TrakCare tại một bệnh viện Úc hỗ trợ chuẩn nhãn máu ISBT 128',
      'mã đơn vị máu là khóa xuyên suốt',
      'Chỉ kết luận phần công khai cho thấy hướng sản phẩm',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Thông tư 26/2013/TT-BYT, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Thông tư số 26/2013/TT-BYT ngày 16 tháng 9 năm 2013',
      'mã số duy nhất cho phép truy nguyên thông tin người hiến',
      'chưa xác minh gốc từng điều',
      'Không trình bày thời hạn lưu trữ, ngưỡng hemoglobin hay biểu mẫu nào như quy định pháp luật đã xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT chưa công bố chi tiết kiểm tra truyền máu', () => {
    for (const s of [
      'VNPT EMR',
      'Viettel Digital Hospital công bố quản lý tổng thể',
      'quản lý dược, vật tư, máu',
      'chưa xác minh từ công bố chính thức của FPT',
      'Cả ba hãng chưa công bố chi tiết kiểm soát chất lượng hồ sơ truyền máu',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: số phận cuối chặn đóng, mẫu xét nghiệm, bảo mật người hiến', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'đơn vị đã cấp phát mà không có số phận cuối là thiếu sót mức cao nhất và chặn đóng kiểm tra hồ sơ',
      'Kiểm tra tại giường là sự kiện có hai người hoặc quét mã đối chiếu vòng đeo tay với túi máu',
      'Thông tin người hiến không hiển thị trong màn hình kiểm tra hồ sơ người nhận',
      'Không đặt chỉ tiêu một trăm phần trăm ô tích',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chuỗi truy xuất chế phẩm máu hai chiều',
      'Sổ phản ứng truyền máu và khép kín điều tra',
      'Đối soát cấp phát, trả lại và hủy',
      'Kiểm toán truy xuất hai chiều định kỳ',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
    expect(doc).toContain('P1');
    expect(doc).toContain('P2');
    expect(doc).toContain('#003087');
    expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]', '[A3]', '[B5]', '[C9]', '[A10]', '[C13]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ truyền máu và truy xuất chế phẩm máu hai chiều');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
