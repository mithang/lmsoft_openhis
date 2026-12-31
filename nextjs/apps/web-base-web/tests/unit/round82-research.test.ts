import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round82-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 82 nghiên cứu chất lượng dữ liệu danh mục nền và điểm sẵn sàng liên thông web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-81', () => {
    expect(doc).toContain('`6c4ab5a5d`');
    expect(doc).toContain('`dot-r82-baseweb-research`');
    expect(doc).toContain('chất lượng dữ liệu danh mục nền');
    expect(doc).toContain('điểm sẵn sàng liên thông');
    expect(doc).toContain('vòng 54–81');
    for (const topic of [
      'Ctrl+K',
      'quyền hiệu lực',
      'nhật ký kiểm toán',
      'nhập và xuất Excel',
      'tách nhiệm vụ',
      'sao lưu cấu hình',
      'ánh xạ mã chuẩn (ConceptMap)',
      'phê duyệt hai người (maker-checker)',
      'trùng bản ghi',
      'khóa API',
      'phân cấp danh mục đa cơ sở',
      'mật khẩu và xác thực đa yếu tố',
      'bàn hỗ trợ nội bộ HIS',
      'niêm phong pháp lý',
      'phá kính',
      'thông báo bảo trì',
      'phiên bản danh mục theo thời\ngian hiệu lực',
      'chứng chỉ hành nghề',
      'hộp thư công việc quản trị',
      'bàn giao ca điện tử',
      'ứng phó sự cố an ninh mạng',
      'quản lý nhà cung cấp và bên thứ ba',
      'sổ đăng ký hoạt động xử lý dữ liệu',
      'hồ sơ\nđánh giá tác động',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không tự gửi dữ liệu');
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
      'Thông tư 13/2025/TT-BYT',
      'Quyết định 130/QĐ-BYT',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
      'DQMI',
      'Cổng Giám định BHYT',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố');
    expect(doc).toContain('không bịa');
    expect(doc).toContain('chưa xác minh văn\nbản gốc');
  });

  it('pháp lý, chuẩn dữ liệu và quyết định tự chọn', () => {
    for (const term of [
      'quyết định tự chọn',
      'khoản\n3 Điều 3',
      'Điều 1',
      'Điều 2',
      'Điều 4',
      'UTF-8',
      'XML',
      '0 lỗi chặn',
      'điểm tối thiểu 95 trên 100',
      'lỗi chặn',
      'lỗi cảnh báo',
      'quyết định vượt cổng',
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
    expect(doc).toContain('Tự động gộp bản ghi trùng');
    expect(doc).toContain('Bảng xếp hạng khoa');
    expect(doc).toContain('Trí tuệ nhân tạo tự phê duyệt sửa dữ liệu');
  });

  it('hiện trạng thật: chưa chỉ số, chưa điểm, chưa hàng đợi, chưa cổng chặn', () => {
    expect(doc).toContain('chưa có chỉ\nsố chất lượng dữ liệu danh mục');
    expect(doc).toContain('chưa có điểm sẵn sàng liên thông');
    expect(doc).toContain('chưa có hàng đợi sửa dữ liệu có\nphê duyệt');
    expect(doc).toContain('chưa có cổng chặn xuất dữ liệu theo ngưỡng');
  });

  it('thiết kế bốn màn hình tổng quan, hàng đợi, chỉ số, cổng xuất', () => {
    for (const term of [
      'Tổng quan chất lượng',
      'Hàng đợi sửa dữ liệu',
      'Chỉ số theo khoa và cơ sở',
      'Cổng xuất\nliên thông',
      'độ bao phủ',
      'tính đầy đủ',
      'tính hợp lệ',
      'giá trị mặc định',
      'quét lại',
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
    expect(doc).toContain('tối thiểu 90%');
    expect(doc).toContain('tối thiểu 30%');
    expect(doc).toContain('sai lệch bằng 0');
  });

  it('nguồn phân hạng A B C và phê duyệt senior', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('digital.nhs.uk');
    expect(doc).toContain('docs.oracle.com');
    expect(doc).toContain('intersystems.com');
    expect(doc).toContain('soyte.hatinh.gov.vn');
    expect(doc).toContain('baohiemxahoi.gov.vn');
    expect(doc).toContain('myhospital.vn');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('Senior tự phê duyệt');
  });

  it('không có ký tự CJK và có dấu tiếng Việt', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});
