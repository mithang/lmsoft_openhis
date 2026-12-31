import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round78-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 78 nghiên cứu kiểm soát truy cập theo ca trực và bàn giao ca web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-77', () => {
    expect(doc).toContain('`57a925cce`');
    expect(doc).toContain('`dot-r78-baseweb-research`');
    expect(doc).toContain('kiểm soát truy cập theo ca trực');
    expect(doc).toContain('bàn giao ca điện tử');
    expect(doc).toContain('vòng 54–77');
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
      'giấy phép hành nghề',
      'hộp thư công việc quản trị',
      'leo thang quá hạn',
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
      'Thông tư 32/2023/TT-BYT',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
      'Thông tư 13/2025/TT-BYT',
      'Thông tư 54/2017/TT-BYT',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố');
    expect(doc).toContain('không bịa');
  });

  it('pháp lý trực và quyết định tự chọn', () => {
    for (const term of [
      'quyết định tự chọn',
      'Điều 43',
      'Điều 44',
      '24/24 giờ',
      'ít nhất một tuần',
      'đổi trực ngang cấp',
      'không được rời bỏ vị trí trực',
      '30 phút trước và 60 phút sau',
      'không khóa cứng cấp cứu',
      'xác nhận hai phía',
      'không chứa tên người bệnh',
      'tài khoản máy chung',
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
    expect(doc).toContain('tự động phê duyệt đổi');
    expect(doc).toContain('xếp hạng cá nhân');
  });

  it('hiện trạng thật: chưa lịch trực, chưa quyền theo ca, chưa bàn giao điện tử', () => {
    expect(doc).toContain('chưa có lịch trực');
    expect(doc).toContain('chưa có quyền theo cửa sổ ca');
    expect(doc).toContain('chưa có bàn giao ca điện tử');
    expect(doc).toContain('ai đang trực');
  });

  it('thiết kế lịch trực, đổi trực, bàn giao, phiên dùng chung', () => {
    for (const term of [
      'Lịch trực theo khoa',
      'Ai đang trực',
      'Đổi trực',
      'Bàn giao ca',
      'trực lãnh đạo',
      'trưởng phiên trực',
      'Chờ phê duyệt',
      'Quá hạn bàn giao',
      'SBAR',
      '89,4%',
      'HealthRoster',
      'Imprivata',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100%');
    expect(doc).toContain('tối thiểu 95%');
    expect(doc).toContain('tối thiểu 90%');
    expect(doc).toContain('dưới 5%');
    expect(doc).toContain('tối thiểu 30%');
  });

  it('nguồn phân hạng A B C và phê duyệt senior', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('docs.imprivata.com');
    expect(doc).toContain('sath.nhs.uk');
    expect(doc).toContain('pmc.ncbi.nlm.nih.gov');
    expect(doc).toContain('vnpt.vn');
    expect(doc).toContain('fpt-is.com');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('senior tự phê duyệt');
  });

  it('không có ký tự CJK và có dấu tiếng Việt', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});
