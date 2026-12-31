import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round94-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 94 nghiên cứu quản trị định danh người bệnh web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-93', () => {
    expect(doc).toContain('`af8878aa0`');
    expect(doc).toContain('`dot-r94-baseweb-research`');
    expect(doc).toContain('Quản trị định danh người bệnh và hợp nhất hồ sơ trùng');
    expect(doc).toContain('vòng 54–93');
    for (const topic of [
      'nhập và xuất Excel an toàn',
      'khóa API',
      'bàn hỗ trợ nội bộ HIS',
      'phá kính',
      'giấy phép hành nghề',
      'bàn giao ca điện tử',
      'ứng phó sự cố an ninh mạng',
      'điểm sẵn sàng liên thông BHYT',
      'xác nhận đã đọc',
      'giám sát sức khỏe vận hành',
      'vận hành liên tục khi HIS gián đoạn',
      'quản trị hệ thống trí tuệ nhân tạo',
      'diễn tập RPO/RTO',
      'hàng đợi thông điệp lỗi',
      'quản trị sự cố y khoa và học tập an toàn người bệnh',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không khởi động lại dịch vụ');
    expect(doc).toContain('không hợp nhất hay tách hồ sơ người bệnh');
  });

  it('phân biệt rõ vòng 82 chất lượng dữ liệu, vòng 92 tích hợp và vòng 93 sự cố y khoa', () => {
    expect(doc).toContain('đưa dị ứng và y lệnh của người này vào hồ sơ của người khác');
    expect(doc).toContain('kết quả cũ sẽ treo dưới mã đã bị hợp nhất');
    expect(doc).toContain('hàng rào phòng ngừa đứng trước');
    expect(doc).toContain('trùng hồ sơ là lỗi thường, nhầm người là lỗi nguy hiểm');
  });

  it('đối chiếu đủ Epic, Oracle Health, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle',
      'MEDITECH',
      'TrakCare',
      'HealthShare Patient Index',
      'NHS England',
      'Personal Demographics Service',
      'số NHS bị thay thế',
      'VNPT HIS',
      'Viettel HIS',
      'FPT.eHospital',
      'known not duplicate',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố công khai');
    expect(doc).toContain('không suy diễn');
    expect(doc).toContain('chưa xác minh văn bản gốc');
    expect(doc).toContain('không bịa thành khẳng định');
    expect(doc).toContain('sản phẩm anh em cùng nhà InterSystems với TrakCare');
    expect(doc).toContain('không phải tài liệu lõi hồ sơ điện tử Oracle Health');
  });

  it('pháp lý Việt Nam và quyết định tự chọn đo được', () => {
    for (const term of [
      'Thông tư 13/2025/TT-BYT',
      'ngày 06/06/2025',
      'hiệu lực từ 21/07/2025',
      'kết nối thông tin hồ sơ bệnh án điện tử với số định danh cá nhân',
      'Luật Căn cước năm 2023',
      '26/2023/QH15',
      'không lặp lại ở người khác',
      'Quyết định 2153/QĐ-BYT',
      'mã định danh y tế duy nhất và tồn tại suốt đời',
      'Quyết định 06/QĐ-TTg',
      'Đề án 06',
      'Luật Khám bệnh, chữa bệnh năm 2023',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15',
      'dữ liệu cá nhân nhạy cảm',
      'quyết định tự chọn',
      'không phải quy định pháp luật',
      'tối đa 1 ngày làm việc',
      'tối đa 72 giờ',
      'tối đa 5 ngày làm việc',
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
    expect(doc).toContain('bảng và chữ');
    expect(doc).toContain('không dựa riêng vào màu');
    expect(doc).toContain('tiếng Việt có dấu đầy đủ');
    expect(doc).toContain('bị loại bỏ');
    expect(doc).toContain('Tự động hợp nhất theo điểm số không người duyệt');
    expect(doc).toContain('Xóa hẳn mã hồ sơ trùng sau hợp nhất');
    expect(doc).toContain('Dùng số điện thoại làm khóa duy nhất của người bệnh');
    expect(doc).toContain('Hợp nhất một cú nhấp không xem hậu quả');
    expect(doc).toContain('Chỉ hiện điểm khớp phần trăm không lý do');
  });

  it('hiện trạng thật: chưa chỉ mục người bệnh, chưa hàng đợi nghi trùng, chưa hợp nhất tách hồ sơ', () => {
    expect(doc).toContain('chưa có màn hình tổng quan định');
    expect(doc).toContain('chưa có hàng đợi nghi trùng');
    expect(doc).toContain('chưa có đối chiếu hai hồ sơ cạnh nhau');
    expect(doc).toContain('chưa có hợp');
    expect(doc).toContain('chưa có tách hồ sơ');
    expect(doc).toContain('chưa có mã đã thay thế chuyển hướng');
    expect(doc).toContain('chưa có chỉ');
  });

  it('thiết kế bốn màn hình tổng quan, hàng đợi, đối chiếu hợp nhất tách và lịch sử mã đã thay thế', () => {
    for (const term of [
      'Tổng quan định danh người bệnh',
      'Hàng đợi nghi trùng',
      'Đối chiếu và hợp nhất, tách hồ sơ',
      'Lịch sử hợp nhất và mã đã thay thế',
      'đã thay thế',
      'tỷ lệ hồ sơ trùng',
      'đang chờ tách hồ sơ, hạn xử lý hôm nay',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100% trường hợp kiểm thử');
    expect(doc).toContain('phải bằng 0');
    expect(doc).toContain('tối thiểu 95%');
    expect(doc).toContain('tối đa một phần trăm');
    expect(doc).toContain('bằng 0 chấp nhận');
    expect(doc).toContain('HL7 ADT A40');
  });

  it('nguồn phân hạng A B C, phê duyệt senior và không CJK', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('england.nhs.uk');
    expect(doc).toContain('digital.nhs.uk');
    expect(doc).toContain('intersystems.com');
    expect(doc).toContain('docs.oracle.com');
    expect(doc).toContain('legacy-one.lluh.org');
    expect(doc).toContain('fpt-is.com');
    expect(doc).toContain('myhospital.vn');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('Senior tự phê duyệt');
    expect(doc).toContain('Residual trung thực còn lại');
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});
