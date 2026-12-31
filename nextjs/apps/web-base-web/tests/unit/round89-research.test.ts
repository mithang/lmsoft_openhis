import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round89-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 89 nghiên cứu quản trị hệ thống AI web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-88', () => {
    expect(doc).toContain('`83cf8c774`');
    expect(doc).toContain('`dot-r89-baseweb-research`');
    expect(doc).toContain('Quản trị hệ thống trí tuệ nhân tạo (AI governance)');
    expect(doc).toContain('sổ đăng ký hệ thống AI (AI registry)');
    expect(doc).toContain('kiểm chứng tại chỗ trên dữ liệu và quy trình của chính bệnh viện (local validation)');
    expect(doc).toContain('vòng 54–88');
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
      'phân cấp danh mục đa\ncơ sở',
      'bàn hỗ trợ nội bộ HIS',
      'niêm phong pháp\nlý',
      'phá kính',
      'thông báo bảo trì',
      'phiên bản danh mục theo\nthời gian hiệu lực',
      'giấy phép hành nghề',
      'hộp thư công việc quản trị',
      'bàn giao ca điện tử',
      'ứng phó sự cố an ninh mạng',
      'quản lý nhà\ncung cấp và bên thứ ba',
      'điểm sẵn sàng liên thông',
      'vòng đời chứng thư số và chữ ký số',
      'vòng đời chính sách, quy chế, quy trình\nnội bộ',
      'xác nhận đã đọc',
      'giám sát sức khỏe vận hành và cảnh báo sớm',
      'bật/tắt tính\nnăng theo cơ sở và triển khai từng đợt',
      'môi trường đào tạo và thử nghiệm HIS với dữ liệu giả\nlập an toàn',
      'vận hành liên tục khi HIS gián đoạn',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không khởi động lại dịch vụ');
    expect(doc).toContain('không bật bất kỳ tính năng trí tuệ');
    expect(doc).toContain('không gửi dữ liệu người bệnh tới mô hình bên ngoài');
  });

  it('đối chiếu đủ Epic, Oracle Health, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'kiểm chứng tại chỗ',
      'thẻ mô hình (model card)',
      'Oracle Health',
      'Clinical AI Agent',
      'MEDITECH',
      'ambient listening',
      'TrakCare',
      'NHS',
      'DCB0160',
      'VNPT HIS',
      'Viettel Digital Hospital',
      'FPT eHospital',
      'Luật Trí tuệ nhân tạo số 134/2025/QH15',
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
      'Điều 9',
      'Điều 10',
      'Điều 35',
      'có hiệu lực từ\nngày 1/3/2026',
      'trước ngày 1/9/2027',
      'Quyết định 33/2026/QĐ-TTg',
      'Nghị định 142/2026/NĐ-CP',
      'tối thiểu 100 ca kiểm chứng',
      'tối thiểu 6 tháng một lần',
      'tối thiểu 12 tháng một lần',
      'tối đa 10 ngày làm việc',
      'tối đa 24 giờ',
      'tối đa 15 phút',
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
    expect(doc).toContain('Bật AI theo bản cập nhật nhà\ncung cấp không hồ sơ');
    expect(doc).toContain('Tin nhãn "AI hỗ\ntrợ" của hãng thay phân loại rủi ro');
    expect(doc).toContain('Gợi ý AI ghi thẳng vào bệnh án không bác sĩ duyệt');
    expect(doc).toContain('Chỉ đánh giá trước triển\nkhai, không giám sát trôi lệch');
    expect(doc).toContain('Dùng dữ liệu người bệnh thật huấn luyện không hồ sơ dữ liệu cá nhân');
    expect(doc).toContain('Một nút tắt chung toàn viện không theo hệ thống');
    expect(doc).toContain('Bảng\nđiều khiển AI nhiều màu biểu đồ trang trí');
  });

  it('hiện trạng thật: chưa sổ đăng ký AI, chưa phân loại, chưa giám sát', () => {
    expect(doc).toContain('chưa có màn hình sổ đăng ký hệ\nthống AI');
    expect(doc).toContain('chưa có phân loại rủi ro AI');
    expect(doc).toContain('chưa có hồ sơ phê duyệt và kiểm chứng tại chỗ');
    expect(doc).toContain('chưa có giám sát trôi lệch');
    expect(doc).toContain('chưa có sổ sự cố AI');
    expect(doc).toContain('chưa\ncó nút tắt khẩn cấp theo từng hệ thống AI');
  });

  it('thiết kế bốn màn hình tổng quan, sổ đăng ký, phê duyệt, giám sát', () => {
    for (const term of [
      'Tổng quan quản trị AI',
      'Sổ đăng ký hệ thống AI',
      'Hồ sơ phê duyệt và kiểm chứng',
      'Giám sát và sự cố AI',
      'Chưa phân loại',
      'Chờ phê duyệt',
      'Đang vận hành',
      'Tạm dừng\nkhẩn cấp',
      'Quá hạn rà soát',
      'Nội dung do\nAI tạo — cần bác sĩ kiểm tra trước khi ký',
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
    expect(doc).toContain('docs.oracle.com');
    expect(doc).toContain('ehr.meditech.com');
    expect(doc).toContain('miaa.nhs.uk');
    expect(doc).toContain('fpt-is.com');
    expect(doc).toContain('vnpt.vn');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('Senior tự phê duyệt');
  });

  it('không có ký tự CJK và có dấu tiếng Việt', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});
