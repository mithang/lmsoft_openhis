import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round85-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 85 nghiên cứu giám sát sức khỏe vận hành web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-84', () => {
    expect(doc).toContain('`905ab8600`');
    expect(doc).toContain('`dot-r85-baseweb-research`');
    expect(doc).toContain('giám sát sức khỏe vận hành và cảnh báo sớm');
    expect(doc).toContain('hàng đợi tích hợp HL7/FHIR');
    expect(doc).toContain('vòng 54–84');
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
      'sổ đăng ký\nhoạt động xử lý dữ liệu',
      'điểm sẵn sàng liên thông',
      'vòng đời chứng thư số và chữ ký số',
      'vòng đời chính sách, quy chế, quy trình nội bộ',
      'xác nhận đã đọc',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không khởi động lại dịch vụ');
    expect(doc).toContain('không gửi lại hàng đợi tích hợp');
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
      'Thông tư 54/2017/TT-BYT',
      'Luật An toàn thông tin mạng năm 2015',
      'Nghị định 85/2016/NĐ-CP',
      'Thông tư 12/2022/TT-BTTTT',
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
      'Điều 24',
      'Điều 4',
      '60 giây',
      '5 phút',
      '3 lần kiểm tra liên tiếp',
      '15 phút',
      '60 phút',
      'trên 2%',
      'chết lặng',
      'dưới 20%',
      'dưới 10%',
      'trên 80%',
      'p95 trên 2 giây',
      'tối đa 4 giờ',
      'tối thiểu 99,5%',
      'tối thiểu 99%',
      '90 ngày',
      '13 tháng',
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
    expect(doc).toContain('Chỉ một đèn xanh đỏ tổng');
    expect(doc).toContain('Cảnh báo mọi lần lỗi đơn lẻ');
    expect(doc).toContain('Tắt cảnh báo vô hạn');
    expect(doc).toContain('Tự động khởi động lại dịch vụ');
    expect(doc).toContain('dữ liệu người bệnh vào nội dung cảnh báo');
    expect(doc).toContain('Chặn khám chữa bệnh khi bảng giám sát mất dữ liệu');
  });

  it('hiện trạng thật: chỉ health hằng số, chưa sổ, chưa bảng, chưa cảnh báo', () => {
    expect(doc).toContain('điểm kiểm tra sống hằng số tại `/api/health`');
    expect(doc).toContain('Chưa có sổ đăng ký dịch vụ và\nphụ thuộc');
    expect(doc).toContain('chưa có bảng tổng quan vận hành');
    expect(doc).toContain('chưa có giám sát hàng đợi tích hợp');
    expect(doc).toContain('chưa có cảnh báo\ntheo ngưỡng');
    expect(doc).toContain('chưa có báo cáo độ sẵn sàng');
  });

  it('thiết kế bốn màn hình tổng quan, dịch vụ, hàng đợi, cảnh báo', () => {
    for (const term of [
      'Tổng quan vận hành',
      'Dịch vụ và phụ thuộc',
      'Hàng đợi tích hợp',
      'Cảnh báo và ngưỡng',
      'Bình thường',
      'Suy giảm',
      'Mất kết nối',
      'Bảo trì có kế\nhoạch',
      'Chưa có dữ liệu',
      'Đã tiếp nhận',
      'Đang xử lý',
      'Đã im\nlặng có hạn',
      'Đã đóng',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100%');
    expect(doc).toContain('tối đa 3 phút');
    expect(doc).toContain('tối thiểu 99,5%');
    expect(doc).toContain('tối thiểu 99%');
    expect(doc).toContain('tối thiểu 90%');
    expect(doc).toContain('bằng 0');
  });

  it('nguồn phân hạng A B C và phê duyệt senior', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('digital.nhs.uk');
    expect(doc).toContain('service-manual.nhs.uk');
    expect(doc).toContain('docs.intersystems.com');
    expect(doc).toContain('solutions.viettel.vn');
    expect(doc).toContain('fpt-is.com');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('Senior tự phê duyệt');
  });

  it('không có ký tự CJK và có dấu tiếng Việt', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});
