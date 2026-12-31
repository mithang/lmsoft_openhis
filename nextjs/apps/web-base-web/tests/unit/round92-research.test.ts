import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round92-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 92 nghiên cứu quản trị vận hành tích hợp HIS web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-91', () => {
    expect(doc).toContain('`c4d35d064`');
    expect(doc).toContain('`dot-r92-baseweb-research`');
    expect(doc).toContain('Quản trị vận hành tích hợp liên hệ thống HIS');
    expect(doc).toContain('vòng 54–91');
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
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không khởi động lại dịch vụ');
    expect(doc).toContain('không gửi hay phát lại thông điệp thật');
  });

  it('phân biệt rõ vòng 68 khóa API, vòng 85 giám sát và vòng 82 chất lượng dữ liệu', () => {
    expect(doc).toContain('quản trị chính dòng thông');
    expect(doc).toContain('im lặng hoàn toàn trong khi mọi dịch vụ vẫn xanh');
    expect(doc).toContain('đo dữ liệu đang chảy có tới nơi hay không');
    expect(doc).toContain('giao diện im lặng là sự cố không ai báo');
  });

  it('đối chiếu đủ Epic, Oracle Health, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic Bridges',
      'Oracle Health',
      'OpenEngine',
      'MEDITECH Expanse',
      'TrakCare',
      'InterSystems Health Connect',
      'NHS England',
      'FHIR UK Core',
      'VNPT RIS/PACS',
      'Viettel Solutions',
      'FPT.eHospital',
      'VN Core FHIR',
      'transient-error',
      'fatal-error',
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
      'Thông tư 13/2025/TT-BYT',
      'hiệu lực từ 21/07/2025',
      'Điều 2 khoản 3',
      'Nghị định 47/2020/NĐ-CP',
      'Điều 7',
      'Quyết định 130/QĐ-BYT',
      'Quyết định 3176/QĐ-BYT',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15',
      'hiệu lực từ 01/01/2026',
      'dữ liệu cá nhân nhạy cảm',
      'quyết định tự chọn',
      'không phải quy định pháp',
      'im lặng quá 15 phút',
      'tối đa 5 lần',
      'giữ tối đa 90 ngày',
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
    expect(doc).toContain('Chỉ hiển thị đèn xanh đỏ theo kết nối mạng');
    expect(doc).toContain('Tự thử lại mọi lỗi vô hạn');
    expect(doc).toContain('Phát lại không khóa chống trùng lặp');
    expect(doc).toContain('Truyền mã chưa ánh xạ qua dạng trống');
    expect(doc).toContain('Hiện nội dung thông điệp thô cho mọi quản trị viên');
  });

  it('hiện trạng thật: chưa sổ giao diện, chưa hàng đợi lỗi, chưa đối soát', () => {
    expect(doc).toContain('chưa có màn hình sổ đăng ký giao');
    expect(doc).toContain('chưa có danh mục giao diện kèm chủ trách nhiệm hai phía');
    expect(doc).toContain('có hàng đợi thông điệp lỗi phân loại lỗi tạm thời');
    expect(doc).toContain('chưa có chức năng phát lại');
    expect(doc).toContain('chưa có đối soát số lượng gửi và xác nhận hằng ngày');
    expect(doc).toContain('chưa có cảnh báo khi một giao diện im lặng bất thường');
  });

  it('thiết kế bốn màn hình tổng quan, hàng đợi lỗi, phát lại đối soát và sổ đăng ký', () => {
    for (const term of [
      'Tổng quan giao diện tích hợp',
      'Hàng đợi thông điệp lỗi',
      'Phát lại và đối soát',
      'Sổ đăng ký giao diện và hợp đồng thông điệp',
      'Im lặng bất thường',
      'Hàng đợi tồn đọng',
      'Lỗi nội dung chờ xử lý',
      'Chưa có chủ trách nhiệm',
      'vượt ngưỡng 15 phút',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100% giao diện đang vận hành');
    expect(doc).toContain('phải bằng 0');
    expect(doc).toContain('100% trường hợp kiểm thử');
    expect(doc).toContain('tối thiểu 95%');
    expect(doc).toContain('tối thiểu 90% thông điệp được nạp tự động');
  });

  it('nguồn phân hạng A B C, phê duyệt senior và không CJK', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('digital.nhs.uk');
    expect(doc).toContain('docs.intersystems.com');
    expect(doc).toContain('hl7.org');
    expect(doc).toContain('vnptit.vn');
    expect(doc).toContain('solutions.viettel.vn');
    expect(doc).toContain('fpt.com');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('Senior tự phê duyệt');
    expect(doc).toContain('Residual trung thực còn lại');
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});
