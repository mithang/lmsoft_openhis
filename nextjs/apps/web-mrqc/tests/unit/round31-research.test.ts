import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round31-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 31 nghiên cứu đóng vòng phản hồi lỗi chất lượng hồ sơ web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và khác biệt với ba mươi vòng trước', () => {
    expect(doc).toContain('`708745511`');
    expect(doc).toContain('`dot-mrqc-r31-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('chưa vòng nào lấy vòng phản hồi vận hành từng lỗi làm chủ đề');
    expect(doc).toContain(
      'phát hiện lỗi mà không có phiếu việc, người chịu trách nhiệm, hạn sửa và xác minh độc lập thì chưa phải kiểm soát chất lượng',
    );
  });

  it('neo hiện trạng: có chấm điểm và thông báo, chưa phiếu việc, xác minh, leo thang, tái phạm', () => {
    for (const s of [
      'Chưa có thực thể phiếu phản hồi lỗi',
      'Chưa có máy trạng thái đóng vòng',
      'Chưa có xác minh sửa độc lập',
      'Chưa có leo thang quá hạn theo bậc và chưa có chỉ số tái phạm',
      'chưa có vòng phản hồi vận hành khép kín tới khoa/phòng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('chuẩn thiếu sót: phân tích 24-72 giờ, giao đúng người, leo thang trưởng khoa, chống chơi số', () => {
    for (const s of [
      'thường trong 24–72 giờ sau ra viện',
      'leo thang lên trưởng khoa nếu người được giao không phản hồi',
      'tỷ lệ hồ sơ quá hạn phải dưới 50% số ra viện trung bình tháng',
      'phần mềm chỉ cung cấp số liệu và danh sách, không tự động khóa quyền hành nghề',
      'thu hẹp định nghĩa hồ sơ quá hạn chỉ để giữ tỷ lệ dưới chuẩn',
      'đóng và xác minh đợt điều trị khi tài liệu đã đủ và đã xác thực',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic: hộp thư việc, nhắc theo mốc ngày, sao chép lãnh đạo, báo giao sai việc', () => {
    for (const s of [
      'thư mục hoàn thành hồ sơ bệnh viện của hộp thư việc Epic',
      'thư nhắc tự động hàng tuần vào hộp thư việc từ ngày thứ 7 sau ra viện',
      'từ ngày thứ 23 thông báo hàng tuần sao chép cho trưởng phân khoa',
      'người được giao sai việc có nút từ chối để báo bộ phận hồ sơ',
      'quá hạn 14 ngày thì liên hệ điện thoại hoặc thư điện tử hàng tuần',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Oracle Health, MEDITECH, TrakCare: hàng đợi việc, chi tiết leo thang chưa xác minh', () => {
    for (const s of [
      'phân tích thiếu sót theo người bệnh, phân tích thiếu sót theo bác sĩ, hàng đợi việc',
      'ký xong thiếu sót tự đánh dấu hoàn thành và xóa khỏi danh sách ngay',
      'việc sắp đến hạn và việc quá hạn được chỉ rõ',
      'chưa cho thấy bậc leo thang quá hạn, xác minh sửa độc lập',
      'Không suy diễn tính năng chưa thấy',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS chu trình kiểm toán và hãng Việt Nam chưa công bố vòng phản hồi lỗi', () => {
    for (const s of [
      'phản hồi kết quả, thảo luận thay đổi, triển khai thay đổi đã thống nhất',
      'chia sẻ phát hiện với chính đội bị kiểm tra trước khi lên báo cáo cấp trên',
      'kế hoạch hành động có chủ sở hữu và ngày tháng',
      'cả ba hãng chưa công bố cơ chế phiếu phản hồi lỗi chất lượng hồ sơ',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: TT19/2013, luật 2023 chưa trích điều, chưa xác minh gốc, hạn là quản trị nội bộ', () => {
    for (const s of [
      'Thông tư số 19/2013/TT-BYT ngày 12/07/2013',
      'giám đốc bệnh viện chịu trách nhiệm về chất lượng bệnh viện',
      'hội đồng quản lý chất lượng là bậc leo thang cuối',
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'chưa xác minh gốc',
      'không trình bày như yêu cầu pháp luật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: một lỗi một phiếu, giao đúng người, máy trạng thái, hạn theo mức độ', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Một lỗi, một phiếu việc',
      'Giao đúng người, khoa chịu trách nhiệm',
      'Mới → Đã giao → Khoa xác nhận → Đang sửa → Chờ xác minh → Đóng đạt',
      'mức nghiêm trọng ảnh hưởng an toàn người bệnh, pháp lý hoặc thanh toán BHYT xác nhận trong 4 giờ làm việc và sửa trong 24 giờ',
      'Gia hạn chỉ một lần',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('bằng chứng sửa, xác minh độc lập, leo thang theo bậc, tái phạm 90/180 ngày, chống chơi số', () => {
    for (const s of [
      'Sửa bằng bổ sung có dấu vết, kèm bằng chứng',
      'Xác minh sửa độc lập trước đóng',
      'Tự đóng phiếu của mình bị cấm',
      'Leo thang quá hạn theo bậc có tên người',
      'cùng mã lỗi, cùng khoa/phòng phát sinh phiếu mới trong 90 ngày và 180 ngày',
      'Chống chơi số trong đóng vòng',
      'không đóng hàng loạt không xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Hàng đợi phiếu phản hồi lỗi',
      'Giao việc, xác nhận và báo giao sai',
      'Báo sửa kèm bằng chứng và xác minh độc lập',
      'Leo thang quá hạn và thông báo theo bậc',
      'Bảng chỉ số đóng vòng và tái phạm',
      'Chuyển tái phạm thành đề xuất cải tiến hệ thống',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
    expect(doc).toContain('P1');
    expect(doc).toContain('P2');
    expect(doc).toContain('#003087');
    expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]', '[A3]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('đóng vòng phản hồi lỗi chất lượng hồ sơ tới khoa/phòng');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
