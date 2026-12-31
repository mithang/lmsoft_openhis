import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round83-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 83 nghiên cứu vòng đời chứng thư số và chữ ký số web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-82', () => {
    expect(doc).toContain('`199cbc496`');
    expect(doc).toContain('`dot-r83-baseweb-research`');
    expect(doc).toContain('vòng đời chứng thư số');
    expect(doc).toContain('chữ ký số của nhân viên y tế');
    expect(doc).toContain('vòng 54–82');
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
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('khóa bí mật, mã PIN hay thiết bị lưu khóa');
  });

  it('đối chiếu đủ Epic, Oracle Health, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS',
      'Care Identity Service',
      'VNPT HIS',
      'Viettel HIS',
      'FPT eHospital',
      'Luật Giao dịch điện tử số 20/2023/QH15',
      'Nghị định 23/2025/NĐ-CP',
      'Nghị định 68/2024/NĐ-CP',
      'Thông tư 13/2025/TT-BYT',
      'Thông tư 26/2025/TT-BYT',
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
      'Điều 22',
      'Điều 23',
      'Điều 3',
      'Điều 7',
      'khoản 2 Điều\n  16',
      'Điều 17',
      'Điều 32',
      'tối đa 03\n  năm',
      'tối đa 5 năm',
      'còn ít nhất 30 ngày',
      '1 ngày làm việc',
      '24 giờ',
      '90, 60, 30, 14 và 7 ngày',
      'tại thời điểm ký',
      'dấu thời gian',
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
    expect(doc).toContain('không dựa riêng vào màu');
    expect(doc).toContain('tiếng Việt có dấu đầy đủ');
    expect(doc).toContain('bị loại bỏ');
    expect(doc).toContain('Lưu khóa bí mật hoặc mã PIN');
    expect(doc).toContain('Một chứng thư dùng chung');
    expect(doc).toContain('Tự động ký khi lưu hồ sơ');
    expect(doc).toContain('Ảnh chữ ký quét');
    expect(doc).toContain('Chỉ so ngày hết hạn');
  });

  it('hiện trạng thật: chưa sổ, chưa cảnh báo, chưa hàng đợi, chưa kiểm tra trạng thái', () => {
    expect(doc).toContain('chưa có sổ\nđăng ký chứng thư số');
    expect(doc).toContain('chưa có cảnh báo hết hạn chứng thư');
    expect(doc).toContain('chưa có hàng đợi gia hạn và thu hồi');
    expect(doc).toContain('chưa có kiểm tra trạng thái chứng thư tại thời điểm ký');
  });

  it('thiết kế bốn màn hình tổng quan, sổ đăng ký, hàng đợi, kiểm chứng', () => {
    for (const term of [
      'Tổng quan chứng thư',
      'Sổ đăng ký chứng thư',
      'Hàng đợi vòng đời',
      'Kiểm chứng chữ ký',
      'Còn hiệu lực',
      'Sắp hết hạn',
      'Đã thu hồi',
      'Chờ xác minh trạng thái',
      'Hợp lệ tại thời điểm ký',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100%');
    expect(doc).toContain('tối thiểu 98%');
    expect(doc).toContain('tối thiểu 95%');
    expect(doc).toContain('tối thiểu 99%');
    expect(doc).toContain('tối thiểu 90%');
    expect(doc).toContain('bằng 0');
  });

  it('nguồn phân hạng A B C và phê duyệt senior', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('digital.nhs.uk');
    expect(doc).toContain('laocai.gov.vn');
    expect(doc).toContain('vnpt.vn');
    expect(doc).toContain('myhospital.vn');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('Senior tự phê duyệt');
  });

  it('không có ký tự CJK và có dấu tiếng Việt', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});
