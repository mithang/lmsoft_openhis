import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round90-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 90 nghiên cứu vòng đời trang thiết bị y tế web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-89', () => {
    expect(doc).toContain('`ff4eeebd0`');
    expect(doc).toContain('`dot-r90-baseweb-research`');
    expect(doc).toContain('Quản lý vòng đời trang thiết bị y tế và tài sản (medical device asset lifecycle)');
    expect(doc).toContain('mã tài sản duy nhất không đổi');
    expect(doc).toContain('vòng 54–89');
    for (const topic of [
      'nhập và xuất Excel an toàn',
      'tách nhiệm vụ',
      'sao lưu và khôi phục cấu hình quản trị',
      'ánh xạ mã chuẩn',
      'phê duyệt hai người (maker-checker)',
      'khóa API',
      'phân cấp\ndanh mục đa cơ sở',
      'bàn hỗ trợ nội bộ HIS',
      'niêm\nphong pháp lý',
      'phá kính',
      'thông báo bảo trì',
      'phiên bản danh\nmục theo thời gian hiệu lực',
      'giấy phép hành nghề',
      'hộp thư công việc quản trị kèm SLA',
      'bàn giao ca điện tử',
      'ứng phó sự cố an ninh mạng',
      'quản lý nhà\ncung cấp và bên thứ ba',
      'điểm sẵn sàng liên thông BHYT',
      'vòng đời chứng thư số và chữ ký số',
      'xác nhận đã đọc',
      'giám sát sức khỏe vận hành',
      'bật/tắt tính năng theo cơ sở',
      'môi trường\nđào tạo giả lập',
      'vận hành liên tục khi HIS gián đoạn',
      'quản trị hệ thống trí tuệ nhân tạo',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không khởi động lại dịch vụ');
  });

  it('đối chiếu đủ Epic, Oracle Health, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle',
      'RFID for Replenishment',
      'MEDITECH',
      'TrakCare',
      'NHS',
      'MHRA',
      'Medical Device Safety Officer',
      'WHO',
      'Unique Device Identification, UDI',
      'VNPT HIS',
      'Viettel HIS',
      'FPT.eHospital 2.0+',
      'Fixed asset and equipment management',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố');
    expect(doc).toContain('không suy diễn');
    expect(doc).toContain('chưa xác minh văn bản gốc');
    expect(doc).toContain('không bịa thành khẳng định');
  });

  it('pháp lý Việt Nam và quyết định tự chọn đo được', () => {
    for (const term of [
      'Nghị định 98/2021/NĐ-CP',
      'Nghị định 07/2023/NĐ-CP',
      'Thông tư 05/2022/TT-BYT',
      'Điều 63',
      'Điều 65',
      'Điều 5',
      'máy thở, máy gây mê kèm thở, dao mổ điện, lồng ấp trẻ sơ\nsinh, máy phá rung tim và máy thận nhân tạo',
      'phân loại theo mức rủi ro A, B, C,\nD',
      'quyết định tự chọn',
      'không phải quy định pháp luật',
      'phải bằng 0',
      'trước tối thiểu 90 ngày',
      'mốc 30 ngày và 7 ngày',
      'tối đa 24 giờ',
      'tối thiểu 12 tháng một lần',
      'dưới 1%',
      'tối thiểu 13 tháng',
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
    expect(doc).toContain('Chỉ quản lý thiết bị theo tên và số lượng như tồn kho vật tư');
    expect(doc).toContain('Lịch bảo trì ghi trong bảng tính rời ngoài HIS');
    expect(doc).toContain('Ghi đè vị trí và tình trạng hiện tại không giữ lịch sử');
    expect(doc).toContain('Bảng điều khiển thiết bị nhiều màu biểu đồ trang trí');
    expect(doc).toContain('Tự động thanh lý hoặc xóa hồ sơ khi hết khấu hao');
  });

  it('hiện trạng thật: chưa sổ đăng ký, chưa lịch bảo trì, chưa truy vết thu hồi', () => {
    expect(doc).toContain('chưa có màn hình sổ đăng ký trang thiết bị y tế');
    expect(doc).toContain('chưa có hồ sơ từng thiết\nbị với mã tài sản và số sê-ri');
    expect(doc).toContain('chưa có lịch bảo trì phòng ngừa và cảnh báo đến hạn');
    expect(doc).toContain('chưa có cờ\nkiểm định bắt buộc');
    expect(doc).toContain('chưa có phiếu sửa\nchữa gắn với thiết bị');
    expect(doc).toContain('chưa có truy vết thu hồi theo số lô và\nsố sê-ri');
    expect(doc).toContain('chưa có phiếu điều chuyển và kiểm kê thiết bị theo khoa phòng');
  });

  it('thiết kế bốn màn hình tổng quan, sổ đăng ký, hồ sơ, lịch bảo trì và thu hồi', () => {
    for (const term of [
      'Tổng quan thiết bị',
      'Sổ đăng ký thiết bị',
      'Hồ sơ thiết bị và lịch sử vòng đời',
      'Lịch bảo trì, kiểm định và thu hồi',
      'Chưa đầy đủ',
      'Đang sử dụng',
      'Quá hạn kiểm định',
      'Cách ly thu hồi',
      'Đã thanh lý',
      'Thiết bị quá hạn kiểm định —\n  không sử dụng cho người bệnh cho tới khi có kết quả kiểm định đạt',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100% thiết bị tạo mới có mã tài\n  sản không trùng');
    expect(doc).toContain('bằng 0 trong dữ\n  liệu kiểm thử');
    expect(doc).toContain('tối thiểu 5 sự kiện');
    expect(doc).toContain('dưới 1% tổng số thiết bị trong đợt kiểm kê thử');
  });

  it('nguồn phân hạng A B C và phê duyệt senior', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('assets.publishing.service.gov.uk');
    expect(doc).toContain('who.int');
    expect(doc).toContain('oracle.com');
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
