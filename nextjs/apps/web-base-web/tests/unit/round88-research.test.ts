import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round88-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 88 nghiên cứu vận hành liên tục khi HIS gián đoạn web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-87', () => {
    expect(doc).toContain('`d5e22d68d`');
    expect(doc).toContain('`dot-r88-baseweb-research`');
    expect(doc).toContain('Vận hành liên tục khi HIS gián đoạn (downtime continuity)');
    expect(doc).toContain('chế độ chỉ đọc dự phòng (read-only viewer)');
    expect(doc).toContain('nhập bù (back-entry) và đối soát sau khôi phục');
    expect(doc).toContain('vòng 54–87');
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
      'môi trường đào tạo và thử nghiệm HIS với dữ liệu giả lập an toàn',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không khởi động lại dịch vụ');
    expect(doc).toContain('không tạo chế độ chỉ đọc thật');
    expect(doc).toContain('không in biểu mẫu giấy thật');
  });

  it('đối chiếu đủ Epic, Oracle Health, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Business Continuity Access (BCA)',
      'Oracle Health',
      '724Access Downtime Viewer',
      'MEDITECH',
      'High Availability SnapShot',
      'TrakCare',
      'mirroring',
      'NHS',
      'VNPT',
      'Viettel IDC',
      'FPT eHospital',
      'Thông tư 13/2025/TT-BYT',
      'Thông tư 54/2017/TT-BYT',
      'Nghị định 85/2016/NĐ-CP',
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
      'Điều 2 khoản 1',
      'Điều 2 khoản 4',
      'lưu trữ dự phòng',
      'có hiệu lực từ ngày\n21/7/2025',
      'chậm nhất ngày\n30/9/2025',
      'chậm nhất ngày\n31/12/2026',
      'tối đa 15 phút',
      'tối thiểu 72 giờ',
      'tối đa 5 ngày làm việc',
      'tối đa 1 ngày làm việc',
      'tối đa 24 giờ',
      'tối thiểu 2 lần mỗi năm',
      'tối thiểu 90%',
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
    expect(doc).toContain('không dựa\nriêng vào màu');
    expect(doc).toContain('tiếng Việt có dấu đầy đủ');
    expect(doc).toContain('bị loại bỏ');
    expect(doc).toContain('Chỉ sao lưu rồi coi như đã có phương án gián đoạn');
    expect(doc).toContain('Bản sao chỉ đọc không ghi mốc dữ liệu');
    expect(doc).toContain('Một tài khoản dự phòng dùng chung không niêm phong');
    expect(doc).toContain('Biểu mẫu giấy tự in tự chế theo từng khoa');
    expect(doc).toContain('Quay lại hệ thống điện tử ngay khi máy chủ trả lời, bỏ qua nhập bù');
    expect(doc).toContain('Nhập bù ghi thời điểm nhập thay cho thời điểm sự kiện');
    expect(doc).toContain('Diễn tập bằng cách tắt hệ thống thật giữa giờ khám');
  });

  it('hiện trạng thật: chưa sổ sự kiện, chưa chỉ đọc dự phòng, chưa nhập bù', () => {
    expect(doc).toContain('chưa có màn\nhình quản trị sẵn sàng gián đoạn');
    expect(doc).toContain('chưa có sổ sự kiện gián đoạn');
    expect(doc).toContain('chưa có danh mục biểu mẫu giấy dự phòng theo khoa');
    expect(doc).toContain('chưa có hàng đợi nhập bù và đối soát sau\nkhôi phục');
    expect(doc).toContain('chưa có lịch diễn tập gián đoạn');
  });

  it('thiết kế bốn màn hình tổng quan, sự kiện, biểu mẫu nhập bù, diễn tập', () => {
    for (const term of [
      'Tổng quan sẵn sàng gián đoạn',
      'Sự kiện gián đoạn',
      'Biểu mẫu giấy và nhập bù',
      'Diễn tập và khắc phục',
      'Đang chỉ đọc dự phòng',
      'Đang nhập bù',
      'Chờ nhập bù',
      'Quá hạn diễn tập',
      'Chế độ chỉ đọc dự phòng —\ndữ liệu tính đến [thời gian], không ghi nhận tại đây',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100%');
    expect(doc).toContain('dưới 10%');
    expect(doc).toContain('bằng 0');
  });

  it('nguồn phân hạng A B C và phê duyệt senior', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('oracle.com/health/security');
    expect(doc).toContain('home.meditech.com');
    expect(doc).toContain('intersystems.com');
    expect(doc).toContain('gloshospitals.nhs.uk');
    expect(doc).toContain('vnpt.vn');
    expect(doc).toContain('viettelidc.com.vn');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('Senior tự phê duyệt');
  });

  it('không có ký tự CJK và có dấu tiếng Việt', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});
