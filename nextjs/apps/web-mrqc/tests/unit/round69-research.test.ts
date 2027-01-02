import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round69-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 69 nghiên cứu chất lượng hồ sơ dinh dưỡng lâm sàng web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`09a75b320`');
    expect(doc).toContain('`dot-mrqc-r69-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 69/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('chưa vòng nào lấy chuỗi dinh dưỡng lâm sàng làm đối tượng kiểm tra độc lập');
    expect(doc).toContain('không đo bằng số phiếu sàng lọc đã điền');
    expect(doc).toContain('albumin và prealbumin không phải tiêu chí chẩn đoán suy dinh dưỡng');
  });

  it('neo hiện trạng: sàng lọc, chẩn đoán, y lệnh ăn, lượng ăn vào, nuôi ăn lại, bàn giao', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ dinh dưỡng lâm sàng đối soát chéo sáu nguồn',
      'chưa có kiểm tra sàng lọc gồm công cụ đã chọn',
      'chưa có kiểm tra đánh giá và chẩn đoán suy dinh dưỡng gồm tiêu chí hình thể, tiêu chí nguyên nhân',
      'chưa có kiểm tra chỉ định gồm chế độ ăn bệnh lý, kết cấu thức ăn theo khả năng nuốt',
      'chưa có kiểm tra thực thi và lượng ăn vào gồm suất ăn thực cấp khớp y lệnh',
      'chưa có kiểm tra hội chứng nuôi ăn lại gồm phân tầng nguy cơ',
      'chưa có kiểm tra tái đánh giá và kết cục gồm cân nặng theo thời gian',
      'chưa có kiểm tra bàn giao và ra viện gồm chế độ ăn khi ra viện',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: sàng lọc nhúng, tự động hóa, hai lớp bếp, thiếu cân chiều cao', () => {
    for (const s of [
      'công cụ sàng lọc suy dinh dưỡng đã nhúng trong hồ sơ điện tử',
      'rút thời hạn hoàn thành đánh giá dinh dưỡng từ 24–48 giờ xuống 24 giờ',
      'MUST-Plus, công cụ học máy dùng dữ liệu hồ sơ điện tử gồm Epic',
      'MalnutritionCDS tích hợp với Epic và Oracle Health Millennium',
      'điền sẵn y lệnh hội chẩn dinh dưỡng để bác sĩ ký',
      'công cụ sàng lọc suy dinh dưỡng MST đã được đưa vào MEDITECH',
      'ghi chép dinh dưỡng lâm sàng trong Expanse và phần mềm quản lý suất ăn riêng như Computrition',
      'không tìm thấy ghi chép cân nặng hay chiều cao trong hệ thống',
      'không rõ bao nhiêu người đã được đánh giá lại',
    ]) expect(doc).toContain(s);
  });

  it('NICE, GLIM, ASPEN, chỉ số chuỗi: sàng lọc hằng tuần, hai bước, nuôi ăn lại đo được', () => {
    for (const s of [
      'lặp lại hằng tuần cho nội trú',
      'không quá 50 phần trăm nhu cầu trong 2 ngày đầu',
      'ba tiêu chí hình thể gồm sụt cân không chủ đích, chỉ số khối cơ thể thấp và giảm khối cơ',
      'chẩn đoán suy dinh dưỡng cần ít nhất một tiêu chí hình thể và một tiêu chí nguyên nhân',
      'mức giảm phospho, kali và hoặc magiê huyết thanh trong vòng 5 ngày',
      'Malnutrition Care Score, chỉ số chất lượng điện tử về suy dinh dưỡng',
      'luôn hiện mẫu số và tỷ lệ thiếu dữ liệu',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Thông tư 18/2020, hợp nhất 16/VBHN-BYT, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Thông tư 18/2020/TT-BYT ngày 12 tháng 11 năm 2020 quy định về hoạt động dinh dưỡng trong bệnh viện',
      'văn bản hợp nhất 16/VBHN-BYT năm 2025',
      'trong 36 giờ từ khi nhập viện nội trú và ghi vào hồ sơ bệnh án',
      'sàng lọc lại sau mỗi 7 ngày nằm viện',
      'chưa xác minh gốc từng điều của Thông tư 18/2020/TT-BYT',
      'chưa xác minh gốc từng điều của văn bản hợp nhất 16/VBHN-BYT',
      'Không trình bày thời hạn 36 giờ, chu kỳ sàng lọc lại 7 ngày',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: VNPT, HiTechCloud dinh dưỡng và suất ăn, khoảng trống công bố', () => {
    for (const s of [
      'VNPT công bố VNPT HIS cung cấp các tính năng nghiệp vụ',
      'chưa thấy mô đun dinh dưỡng lâm sàng riêng được mô tả',
      'HiTechCloud, công bố phần mềm quản lý khoa dinh dưỡng',
      'sàng lọc nguy cơ bằng công cụ cơ sở chọn kèm chấm điểm tự động',
      'đặt suất theo giường, tự cập nhật khi nhập viện, chuyển khoa, ra viện hoặc có y lệnh nhịn ăn',
      'chưa thấy hãng nào công bố lớp kiểm soát chất lượng hồ sơ dinh dưỡng đối soát chéo',
      'công bố tiếp thị của hãng, chưa phải bằng chứng độc lập',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: sáu nguồn, GLIM, lượng ăn vào, nuôi ăn lại, bàn giao xác nhận', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'senior tự phê duyệt 9 quyết định',
      'Chuỗi dinh dưỡng đối soát chéo sáu nguồn là đơn vị chấm, không phải phiếu sàng lọc',
      'Sàng lọc là nghĩa vụ toàn quần thể có hạn và lịch lặp lại',
      'Chẩn đoán suy dinh dưỡng chấm theo tiêu chí hình thể cộng tiêu chí nguyên nhân kiểu GLIM',
      'Lượng ăn vào thực tế là tiêu chí bắt buộc, không thay bằng suất ăn đã cấp',
      'Khởi đầu đầy đủ ngay ở người nguy cơ cao không có điện giải nền là lỗi an toàn',
      'Bàn giao dinh dưỡng chỉ khép kín khi người nhận xác nhận đã nhận chế độ ăn',
      'MRQC chỉ kiểm tra và đối soát hồ sơ dinh dưỡng, không chỉ định chế độ ăn thay bác sĩ',
      'không dùng chẩn đoán suy dinh dưỡng làm chỉ tiêu doanh thu',
    ]) expect(doc).toContain(s);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng đối soát chuỗi dinh dưỡng theo đợt điều trị',
      'Sàng lọc và chẩn đoán',
      'Y lệnh ăn và đường nuôi',
      'Lượng ăn vào thực tế',
      'Hội chứng nuôi ăn lại',
      'Bàn giao và ra viện',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[B1]','[B2]','[B3]','[B4]','[B5]','[B6]','[B7]','[B8]','[A9]','[A10]','[A11]','[A12]','[A13]','[C14]','[C15]','[C16]','[C17]','[C18]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ dinh dưỡng lâm sàng');
    expect(doc.length).toBeGreaterThan(12000);
  });
});
