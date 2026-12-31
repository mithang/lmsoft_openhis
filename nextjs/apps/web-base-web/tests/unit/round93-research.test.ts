import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round93-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 93 nghiên cứu quản trị sự cố y khoa web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-92', () => {
    expect(doc).toContain('`38f3c0799`');
    expect(doc).toContain('`dot-r93-baseweb-research`');
    expect(doc).toContain('Quản trị sự cố y khoa và học tập an toàn người bệnh');
    expect(doc).toContain('vòng 54–92');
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
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không khởi động lại dịch vụ');
    expect(doc).toContain('không tạo báo cáo sự cố thật');
  });

  it('phân biệt rõ vòng 71 bàn hỗ trợ, vòng 79 an ninh mạng và vòng 84 chính sách', () => {
    expect(doc).toContain('đối tượng bị tác động là sức khỏe và tính mạng');
    expect(doc).toContain('một sự cố y khoa có thể không liên quan gì tới công');
    expect(doc).toContain('không phải hệ thống kỷ luật song song');
    expect(doc).toContain('báo cáo để học, không phải để xếp hạng và trừng phạt');
  });

  it('đối chiếu đủ Epic, Oracle Health, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle Health',
      'PowerChart',
      'MEDITECH',
      'TrakCare',
      'Clinical Quality Monitoring',
      'NHS England',
      'LFPSE',
      'PSIRF',
      'RLDatix',
      'VNPT HIS',
      'Viettel HIS',
      'FPT.eHospital',
      'near miss',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố công khai màn');
    expect(doc).toContain('không suy diễn');
    expect(doc).toContain('chưa xác minh văn bản gốc');
    expect(doc).toContain('không bịa thành khẳng định');
  });

  it('pháp lý Việt Nam và quyết định tự chọn đo được', () => {
    for (const term of [
      'Thông tư 43/2018/TT-BYT',
      'ngày 26/12/2018',
      'báo cáo tự nguyện',
      'báo cáo bắt buộc',
      'NC0–NC3',
      'trong thời hạn 01 giờ',
      'định kỳ 6 tháng',
      'Luật Khám bệnh, chữa bệnh năm 2023',
      'hiệu lực từ 01/01/2024',
      'Hội đồng chuyên môn',
      'Thông tư 19/2013/TT-BYT',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15',
      'dữ liệu cá nhân nhạy cảm',
      'quyết định tự chọn',
      'không phải quy định pháp',
      'tối đa 5 phút',
      'tối đa 1 ngày làm việc',
      'sau tối đa 90 ngày',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('mẫu 3 giữ nguyên và pattern không hợp bị loại bỏ', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('menu ngang');
    expect(doc).toContain('không thanh');
    expect(doc).toContain('toàn màn hình');
    expect(doc).toContain('trắng trong');
    expect(doc).toContain('bảng và chữ');
    expect(doc).toContain('không dựa riêng vào màu');
    expect(doc).toContain('tiếng Việt có dấu đầy đủ');
    expect(doc).toContain('bị loại bỏ');
    expect(doc).toContain('Bảng xếp hạng khoa phòng theo số sự cố');
    expect(doc).toContain('Biểu mẫu báo cáo dài bắt điền đủ phân loại');
    expect(doc).toContain('Dùng sổ sự cố để kết luận sai sót chuyên môn và kỷ luật');
    expect(doc).toContain('Đóng hành động khắc phục khi mới ban hành văn bản');
    expect(doc).toContain('Hiện tên người bệnh và nhân viên trong bản tin học tập');
  });

  it('hiện trạng thật: chưa sổ sự cố, chưa phân loại NC, chưa CAPA, chưa tổng hợp sáu tháng', () => {
    expect(doc).toContain('chưa có màn hình tiếp nhận báo cáo');
    expect(doc).toContain('chưa có danh mục phân loại NC0–NC3');
    expect(doc).toContain('chưa có hồ');
    expect(doc).toContain('chưa có hành động khắc phục phòng ngừa kèm kiểm chứng hiệu quả');
    expect(doc).toContain('chưa có phản hồi cho người báo cáo');
    expect(doc).toContain('chưa có báo cáo tổng hợp sáu tháng');
  });

  it('thiết kế bốn màn hình tổng quan, tiếp nhận, phân tích CAPA và học tập tổng hợp', () => {
    for (const term of [
      'Tổng quan an toàn người bệnh',
      'Tiếp nhận và phân loại sự cố',
      'Phân tích và hành động khắc phục phòng ngừa',
      'Học tập và báo cáo tổng hợp sáu tháng',
      'Đã chuyển đầu mối',
      'tỷ lệ near miss',
      'trên 1.000',
      'chưa ghi thời điểm báo cáo điện thoại trong 01 giờ',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100% báo cáo NC3');
    expect(doc).toContain('phải bằng 0');
    expect(doc).toContain('100% trường hợp kiểm thử');
    expect(doc).toContain('tối thiểu 95%');
    expect(doc).toContain('tối thiểu 90% hành động đúng hạn');
    expect(doc).toContain('chênh lệch phải bằng 0');
  });

  it('nguồn phân hạng A B C, phê duyệt senior và không CJK', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('england.nhs.uk');
    expect(doc).toContain('intersystems.com');
    expect(doc).toContain('marketplace.oracle.com');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('Senior tự phê duyệt');
    expect(doc).toContain('Residual trung thực còn lại');
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});
