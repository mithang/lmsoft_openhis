import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round84-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 84 nghiên cứu vòng đời chính sách, quy chế, quy trình nội bộ web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-83', () => {
    expect(doc).toContain('`8b645e79d`');
    expect(doc).toContain('`dot-r84-baseweb-research`');
    expect(doc).toContain('vòng đời chính sách, quy chế, quy trình nội bộ');
    expect(doc).toContain('xác nhận đã đọc');
    expect(doc).toContain('vòng 54–83');
    for (const topic of [
      'Ctrl+K',
      'quyền hiệu lực',
      'nhật ký kiểm toán',
      'nhập và xuất Excel',
      'tách nhiệm vụ',
      'sao lưu và khôi phục cấu hình',
      'ánh xạ mã chuẩn',
      'phê duyệt hai người (maker-checker)',
      'trùng bản ghi',
      'khóa API',
      'phân cấp danh mục đa cơ sở',
      'mật khẩu và xác\nthực đa yếu tố',
      'bàn hỗ trợ nội bộ HIS',
      'niêm phong pháp lý',
      'phá\nkính',
      'thông báo bảo trì',
      'phiên bản danh mục theo thời gian hiệu lực',
      'giấy phép hành nghề',
      'hộp thư công việc quản trị',
      'bàn giao ca điện tử',
      'ứng phó sự cố an ninh mạng',
      'quản lý nhà cung cấp và bên thứ ba',
      'sổ đăng ký\n',
      'điểm sẵn sàng liên thông',
      'vòng đời chứng thư số và chữ ký số',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không ghi xác nhận đã đọc thay');
  });

  it('đối chiếu đủ Epic, Oracle Health, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS',
      'VNPT HIS',
      'Viettel HIS',
      'FPT eHospital',
      'Luật Khám bệnh, chữa bệnh năm 2023',
      'Thông tư 19/2013/TT-BYT',
      'Quyết định 6858/QĐ-BYT',
      'Nghị định 13/2023/NĐ-CP',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố');
    expect(doc).toContain('không bịa');
    expect(doc).toContain('chưa xác minh văn bản gốc');
  });

  it('pháp lý và quyết định tự chọn đo được', () => {
    for (const term of [
      'quyết định tự chọn',
      'Điều 57',
      'Điều 58',
      'khoản 2 Điều 60',
      'Điều 6',
      '24 tháng',
      '36 tháng',
      '90, 30 và 7 ngày',
      'tối đa 1 lần, tối đa 90 ngày',
      '14 ngày',
      '72 giờ',
      '7 ngày đầu',
      'không chặn cấp cứu',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('mẫu 3 giữ nguyên và pattern không hợp bị loại bỏ', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('menu ngang');
    expect(doc).toContain('không thanh bên');
    expect(doc).toContain('toàn màn hình');
    expect(doc).toContain('trắng trong');
    expect(doc).toContain('bảng và chữ trước');
    expect(doc).toContain('không dựa\nriêng vào màu');
    expect(doc).toContain('tiếng Việt có dấu đầy đủ');
    expect(doc).toContain('bị loại bỏ');
    expect(doc).toContain('Ổ đĩa dùng chung');
    expect(doc).toContain('Bản in dán tại khoa');
    expect(doc).toContain('Sửa tại chỗ văn bản đang hiệu lực');
    expect(doc).toContain('Xác nhận đã đọc thay mặt');
    expect(doc).toContain('Đếm lượt mở tệp');
    expect(doc).toContain('Tự động gia hạn ngày rà soát');
  });

  it('hiện trạng thật: chưa sổ, chưa thư viện, chưa luồng, chưa xác nhận, chưa cảnh báo', () => {
    expect(doc).toContain('chưa có sổ\nđăng ký chính sách');
    expect(doc).toContain('chưa có thư viện văn bản đang hiệu lực');
    expect(doc).toContain('chưa có\nluồng phê duyệt và ban hành văn bản');
    expect(doc).toContain('chưa có xác nhận đã đọc theo phiên bản');
    expect(doc).toContain('chưa có cảnh báo quá\nhạn rà soát');
  });

  it('thiết kế bốn màn hình tổng quan, thư viện, hàng đợi, xác nhận', () => {
    for (const term of [
      'Tổng quan chính sách',
      'Thư viện chính sách',
      'Hàng đợi rà soát và phê duyệt',
      'Xác nhận đã đọc',
      'Bản nháp',
      'Đang lấy ý kiến',
      'Chờ phê duyệt',
      'Đang hiệu lực',
      'Sắp đến hạn rà soát',
      'Quá hạn rà soát',
      'Đã thay thế',
      'Đã bãi bỏ',
      'Chưa xác nhận',
      'Đã xác nhận',
      'Quá hạn xác nhận',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100%');
    expect(doc).toContain('tối thiểu 99%');
    expect(doc).toContain('tối thiểu 95%');
    expect(doc).toContain('tối thiểu 98%');
    expect(doc).toContain('tối thiểu 90%');
    expect(doc).toContain('bằng 0');
  });

  it('nguồn phân hạng A B C và phê duyệt senior', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('cpft.nhs.uk');
    expect(doc).toContain('staff.cumbria.nhs.uk');
    expect(doc).toContain('vnpt.vn');
    expect(doc).toContain('fpt-is.com');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('Senior tự phê duyệt');
  });

  it('không có ký tự CJK và có dấu tiếng Việt', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});
