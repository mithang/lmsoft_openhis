import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round76-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 76 nghiên cứu đào tạo, năng lực và giấy phép hành nghề web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-75', () => {
    expect(doc).toContain('`7d97421b2`');
    expect(doc).toContain('`dot-r76-baseweb-research`');
    expect(doc).toContain('đào tạo, năng lực và giấy phép hành nghề');
    expect(doc).toContain('vòng 54–75');
    for (const topic of [
      'Ctrl+K',
      'quyền hiệu lực',
      'nhật ký kiểm toán',
      'nhập và xuất Excel',
      'tách nhiệm vụ',
      'sao lưu cấu hình',
      'ánh xạ mã chuẩn',
      'phê duyệt hai người',
      'trùng bản ghi',
      'khóa API',
      'phân cấp danh mục đa cơ sở',
      'mật khẩu và xác thực đa yếu tố',
      'bàn hỗ trợ nội bộ HIS',
      'niêm phong pháp lý',
      'phá kính',
      'thông báo bảo trì',
      'phiên bản danh mục theo thời gian hiệu lực',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
  });

  it('đối chiếu đủ Epic, Oracle Health, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS',
      'VNPT',
      'Viettel',
      'FPT',
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'Nghị định 96/2023/NĐ-CP',
      'Thông tư 32/2023/TT-BYT',
      'Thông tư 54/2017/TT-BYT',
      'Thông tư 13/2025/TT-BYT',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố');
    expect(doc).toContain('không bịa');
  });

  it('pháp lý và quyết định tự chọn: ba lớp điều kiện tách bạch', () => {
    for (const term of [
      'quyết định tự chọn',
      '120 giờ tín chỉ trong 05 năm',
      'thời hạn 05 năm',
      'ít nhất 60 ngày trước ngày hết hạn',
      'phạm vi hành nghề',
      'không tự khóa tài khoản',
      'hạ quyền ghi',
      'chỉ đọc',
      'không lưu bệnh án',
      'quản lý đào tạo',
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
    expect(doc).toContain('không dựa riêng vào màu');
    expect(doc).toContain('tiếng Việt có dấu đầy đủ');
    expect(doc).toContain('bị loại bỏ');
    expect(doc).toContain('huy hiệu trò chơi hóa');
    expect(doc).toContain('bảng xếp hạng cá nhân');
    expect(doc).toContain('tự khai giờ đào tạo không kiểm chứng');
  });

  it('hiện trạng thật: mới quản trị tài khoản, chưa hồ sơ năng lực', () => {
    expect(doc).toContain('chưa có hồ sơ năng lực người dùng');
    expect(doc).toContain('trạng thái đã khóa hay không khóa');
    expect(doc).toContain('cổng điều kiện trước khi cấp');
    expect(doc).toContain('cảnh báo hết hạn giấy phép');
  });

  it('thiết kế cổng điều kiện, thi vượt, cảnh báo theo tầng, kiểm chứng minh chứng', () => {
    for (const term of [
      'Cổng điều kiện cấp quyền',
      'Thi vượt có điểm sàn',
      '80%',
      '90, 60 và 30',
      '45 và 30 ngày',
      'người nộp không tự công nhận',
      'Đang hiệu lực',
      'Sắp hết hạn',
      'Đã nộp hồ sơ gia hạn',
      'Đã hết hạn',
      'Chưa đạt đào tạo',
      'tỷ lệ bao phủ',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100%');
    expect(doc).toContain('tối thiểu 90%');
    expect(doc).toContain('một ngày làm việc');
    expect(doc).toContain('năm ngày làm việc');
    expect(doc).toContain('dưới 2%');
  });

  it('nguồn phân hạng A B C và phê duyệt senior', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('oracle.com');
    expect(doc).toContain('blog.meditech.com');
    expect(doc).toContain('intersystems.com');
    expect(doc).toContain('vnptit.vn');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('senior tự phê duyệt');
  });

  it('không có ký tự CJK và có dấu tiếng Việt', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});
