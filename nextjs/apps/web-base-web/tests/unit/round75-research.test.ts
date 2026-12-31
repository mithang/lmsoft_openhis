import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round75-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 75 nghiên cứu phiên bản danh mục theo thời gian hiệu lực web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-74', () => {
    expect(doc).toContain('`08737e568`');
    expect(doc).toContain('`dot-r75-baseweb-research`');
    expect(doc).toContain('phiên bản danh mục theo thời gian hiệu lực');
    expect(doc).toContain('vòng 54–74');
    for (const topic of [
      'Ctrl+K',
      'quyền hiệu lực',
      'nhật ký kiểm toán',
      'nhập và xuất',
      'tách nhiệm vụ',
      'sao lưu cấu hình',
      'ánh xạ mã chuẩn',
      'phê duyệt hai người',
      'trùng bản ghi',
      'khóa API',
      'phân cấp đa cơ sở',
      'mật khẩu và xác thực đa yếu tố',
      'bàn hỗ trợ nội bộ HIS',
      'niêm phong pháp lý',
      'phá kính',
      'thông báo bảo trì',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
  });

  it('đối chiếu đủ Epic, Oracle, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS England',
      'VNPT',
      'Viettel',
      'FPT',
      'Thông tư 13/2025/TT-BYT',
      'Nghị định 85/2016/NĐ-CP',
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
      'Quyết định 130/QĐ-BYT',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố');
    expect(doc).toContain('không bịa');
  });

  it('pháp lý và quyết định tự chọn: khoảng nửa mở, cấm sửa hồi tố mặc định', () => {
    for (const term of [
      'quyết định tự chọn',
      'khoảng nửa mở',
      'sửa hồi tố',
      'không chứa dữ liệu người bệnh',
      'đúng, đủ, sạch, sống, thống nhất, dùng chung',
      'an toàn hệ thống thông tin theo cấp độ',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('mẫu 3 giữ nguyên: một xanh, menu ngang, không thanh bên, toàn màn hình', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('menu ngang');
    expect(doc).toContain('không thanh bên');
    expect(doc).toContain('toàn màn hình');
    expect(doc).toContain('trắng trong');
    expect(doc).toContain('không dựa riêng vào màu');
    expect(doc).toContain('tiếng Việt có dấu đầy đủ');
  });

  it('hiện trạng thật: chỉ cờ trạng thái, giá ghi đè, chưa phiên bản tương lai', () => {
    expect(doc).toContain('chưa có phiên bản danh mục theo thời gian hiệu lực');
    expect(doc).toContain('ghi đè giá cũ');
    expect(doc).toContain('phiên bản tương lai');
    expect(doc).toContain('tra cứu tại thời điểm');
    expect(doc).toContain('so sánh chênh lệch');
  });

  it('thiết kế khoảng hiệu lực không chồng lấn, kích hoạt đúng mốc, cảnh báo hết hạn', () => {
    for (const term of [
      'không chồng lấn',
      'không khoảng trống',
      'Chờ hiệu lực',
      'Đang có hiệu lực',
      'Đã hết hiệu lực',
      'người tạo không tự phê duyệt',
      'tự kích hoạt',
      'sắp hết hiệu lực trong',
      '30 ngày',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100%');
    expect(doc).toContain('ba ngày làm việc');
    expect(doc).toContain('dưới 10%');
    expect(doc).toContain('một ngày làm việc');
  });

  it('nguồn phân hạng A B C và phê duyệt senior', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('digital.nhs.uk');
    expect(doc).toContain('docs.oracle.com');
    expect(doc).toContain('vnptit.vn');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('senior tự phê duyệt');
  });

  it('không có ký tự CJK và có dấu tiếng Việt', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});
