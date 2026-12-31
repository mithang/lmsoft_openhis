import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round77-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 77 nghiên cứu hộp thư công việc quản trị, SLA và leo thang web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-76', () => {
    expect(doc).toContain('`30a2c33b1`');
    expect(doc).toContain('`dot-r77-baseweb-research`');
    expect(doc).toContain('hộp thư công việc quản trị');
    expect(doc).toContain('leo thang quá hạn');
    expect(doc).toContain('vòng 54–76');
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
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
      'Thông tư 13/2025/TT-BYT',
      'Thông tư 54/2017/TT-BYT',
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'Thông tư 32/2023/TT-BYT',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố');
    expect(doc).toContain('không bịa');
  });

  it('pháp lý và quyết định tự chọn: ba loại đồng hồ tách bạch', () => {
    for (const term of [
      'quyết định tự chọn',
      'chậm nhất 72 giờ kể từ khi phát hiện',
      'biên bản xác nhận',
      '30 tháng 9 năm 2025',
      '31 tháng 12 năm 2026',
      'quản lý văn bản',
      'thư điện tử nội bộ',
      'không được tạm dừng',
      'không bao giờ tự phê duyệt',
      'không chứa tên người bệnh',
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
    expect(doc).toContain('bảng Kanban kéo thả');
    expect(doc).toContain('tự động phê duyệt khi quá hạn');
    expect(doc).toContain('xếp hạng cá nhân');
  });

  it('hiện trạng thật: chưa hộp thư, chưa đồng hồ SLA, chưa leo thang', () => {
    expect(doc).toContain('chưa có hộp thư công việc quản trị');
    expect(doc).toContain('chưa có đồng hồ SLA');
    expect(doc).toContain('chưa có leo thang quá hạn');
    expect(doc).toContain('không có cơ chế nhận việc từ hàng đợi nhóm');
    expect(doc).toContain('báo cáo tuổi việc');
  });

  it('thiết kế sinh việc, nhận việc, nhắc theo tầng, leo thang, ủy quyền', () => {
    for (const term of [
      'Sinh việc tự động từ sự kiện quản trị',
      'Nhận việc từ hàng đợi nhóm',
      'Nhắc việc theo tầng',
      'Leo thang quá hạn có kiểm soát',
      'Ủy quyền vắng mặt',
      'Mới',
      'Đang xử lý',
      'Chờ bên ngoài',
      'Sắp quá hạn',
      'Quá hạn',
      'Đã leo thang',
      'Hoàn thành',
      'ba ngày làm việc',
      '24, 48 và 60 giờ',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100%');
    expect(doc).toContain('trong 5 phút');
    expect(doc).toContain('tối thiểu 95%');
    expect(doc).toContain('tối thiểu 90%');
    expect(doc).toContain('dưới 5%');
    expect(doc).toContain('tối thiểu 30%');
  });

  it('nguồn phân hạng A B C và phê duyệt senior', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('oracle.com/health/products');
    expect(doc).toContain('intersystems.com');
    expect(doc).toContain('vnptit.vn');
    expect(doc).toContain('epicshare.org');
    expect(doc).toContain('cerecore.net');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('senior tự phê duyệt');
  });

  it('không có ký tự CJK và có dấu tiếng Việt', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});
