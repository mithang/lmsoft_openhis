import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round87-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 87 nghiên cứu môi trường đào tạo HIS web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-86', () => {
    expect(doc).toContain('`faf0c6cae`');
    expect(doc).toContain('`dot-r87-baseweb-research`');
    expect(doc).toContain('Môi trường đào tạo/thử nghiệm HIS tách khỏi môi trường vận hành thật');
    expect(doc).toContain('dữ liệu người bệnh giả lập an toàn');
    expect(doc).toContain('kịch bản đào tạo theo vai trò');
    expect(doc).toContain('vòng 54–86');
    for (const topic of [
      'Ctrl+K',
      'quyền hiệu lực',
      'nhật ký kiểm toán',
      'nhập và xuất Excel',
      'tách nhiệm vụ',
      'sao lưu và khôi phục cấu hình',
      'ánh xạ mã chuẩn',
      'phê duyệt hai người (maker-checker)',
      'khóa API',
      'phân cấp danh mục đa cơ sở',
      'bàn hỗ trợ nội bộ HIS',
      'niêm phong pháp lý',
      'phá kính',
      'thông báo bảo trì',
      'phiên bản danh mục theo thời gian hiệu lực',
      'giấy phép hành nghề',
      'hộp thư công việc quản trị',
      'bàn giao ca điện tử',
      'ứng phó sự cố an ninh mạng',
      'quản lý nhà cung cấp và bên thứ ba',
      'điểm sẵn sàng liên thông',
      'vòng đời chứng thư số và chữ ký số',
      'vòng đời chính sách, quy chế, quy trình nội bộ',
      'xác nhận đã đọc',
      'giám sát sức khỏe vận hành và cảnh báo sớm',
      'bật/tắt tính năng theo cơ sở và triển khai từng đợt',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không khởi động lại dịch vụ');
    expect(doc).toContain('không tạo môi trường đào tạo thật');
    expect(doc).toContain('không sao chép dữ liệu thật');
  });

  it('đối chiếu đủ Epic, Oracle Health, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic Playground',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS England',
      'VNPT HIS',
      'Viettel HIS',
      'FPT eHospital',
      'Synthea',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
      'Nghị định 356/2025/NĐ-CP',
      'Thông tư 13/2025/TT-BYT',
      'Thông tư 54/2017/TT-BYT',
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
      'không phải quy định pháp luật',
      'Điều 26',
      'khoản 1 Điều 19',
      'dữ liệu cá nhân nhạy cảm',
      'hết hiệu lực từ ngày 01/01/2026',
      'có hiệu lực từ ngày 21/7/2025',
      'chậm nhất ngày 30/9/2025',
      'chậm nhất ngày 31/12/2026',
      'tối đa 30 phút',
      'tối thiểu 60 phút',
      'tối đa 7 ngày',
      'tối thiểu 20%',
      'tối thiểu 80%',
      'tối thiểu 90%',
      'tối thiểu 6 tuần',
      'tối đa 5 ngày làm việc',
      'lệch quá 7 ngày',
      'tối thiểu 13 tháng',
      'phải bằng 0',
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
    expect(doc).toContain('Đào tạo ngay trên môi trường thật bằng hồ sơ thật');
    expect(doc).toContain('Sao chép cơ sở dữ liệu thật rồi che tên');
    expect(doc).toContain('Một tài khoản đào tạo dùng chung cho cả lớp');
    expect(doc).toContain('Một người bệnh giả lập cho cả lớp cùng sửa');
    expect(doc).toContain('Môi trường đào tạo nối tích hợp thật');
    expect(doc).toContain('Đánh giá đào tạo bằng điểm danh');
  });

  it('hiện trạng thật: chưa môi trường đào tạo, chưa kịch bản, chưa đặt lại dữ liệu', () => {
    expect(doc).toContain('chưa có màn hình quản trị môi trường đào tạo');
    expect(doc).toContain('chưa có sổ kịch bản đào tạo theo vai trò');
    expect(doc).toContain('chưa có cơ chế cấp tài khoản và người bệnh đào tạo');
    expect(doc).toContain('chưa có lịch làm mới và đặt lại dữ liệu');
    expect(doc).toContain('chưa có dải cảnh báo phân biệt môi trường đào tạo');
  });

  it('thiết kế bốn màn hình tổng quan, kịch bản, lớp học, đặt lại dữ liệu', () => {
    for (const term of [
      'Tổng quan môi trường đào tạo',
      'Kịch bản đào tạo theo vai trò',
      'Lớp học và học viên',
      'Đặt lại dữ liệu và nhật ký',
      'Đang mở lớp',
      'Đang đặt lại dữ liệu',
      'Đóng chờ kiểm chứng',
      'Lệch cấu hình',
      'Môi trường đào tạo —\n  dữ liệu giả lập, không dùng cho khám chữa bệnh',
      'ZZFAKE',
      'tám vai trò',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100%');
    expect(doc).toContain('giả lập 100%');
    expect(doc).toContain('dưới 10%');
    expect(doc).toContain('bằng 0');
  });

  it('nguồn phân hạng A B C và phê duyệt senior', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('digital.nhs.uk');
    expect(doc).toContain('ehr.meditech.com');
    expect(doc).toContain('medicine.uams.edu');
    expect(doc).toContain('cerneropstraining.phsa.ca');
    expect(doc).toContain('banhangvnpt.vn');
    expect(doc).toContain('fpt-is.com');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('Senior tự phê duyệt');
  });

  it('không có ký tự CJK và có dấu tiếng Việt', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});
