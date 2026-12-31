import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round8-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 8 nghiên cứu quản trị chỉ số chất lượng hồ sơ cấp khoa và bệnh viện web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1 tới vòng 7', () => {
    expect(doc).toContain('`b3e140a4d`');
    expect(doc).toContain('`dot-mrqc-r8-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('Vòng 8 không lặp lại');
  });

  it('đặt vấn đề: từ điển chỉ số, xếp hạng thô, điểm tổng hợp, công bố không chủ sở hữu', () => {
    for (const s of [
      'chỉ số không có từ điển',
      'xếp hạng thô theo phần trăm',
      'một chỉ số tổng hợp duy nhất nuốt hết khác biệt',
      'công bố không có nhịp và không có chủ sở hữu',
      'không phạt oan khoa nhỏ hoặc khoa nhận ca khó',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đối chiếu NHS biểu đồ phễu và Model Hospital cảnh báo sai công thức', () => {
    for (const s of [
      'biểu đồ phễu',
      'giới hạn kiểm soát ở hai và ba độ lệch chuẩn',
      'Model Hospital',
      'tổng hợp theo cách toán học không hợp lệ',
      'chưa xác minh được đặc tả chỉ số hồ sơ bệnh án cụ thể',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Oracle Health và MEDITECH: không chấm được, ngưỡng mẫu, khoan xuống cấu thành', () => {
    for (const s of [
      'Oracle Health',
      'không chấm được là một trạng thái hợp lệ phải hiển thị',
      'dưới ngưỡng số người bệnh tối thiểu',
      'MEDITECH',
      'Quality Vantage',
      'khoan xuống danh sách người bệnh',
      'chưa xác minh gốc từ điển chỉ số',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('TrakCare, Epic và hãng Việt Nam ghi rõ giới hạn bằng chứng gốc', () => {
    for (const s of [
      'InterSystems TrakCare',
      'bảng điều hành nhúng',
      'Epic Cogito',
      'chưa xác minh gốc của Epic',
      'VNPT HIS',
      'Viettel HIS',
      'FPT.eHospital',
      'chưa thấy bằng chứng công khai kiểm chứng được ở VNPT HIS, Viettel HIS và FPT.eHospital',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Điều 57, 58, chỉ số Bộ Y tế, TCCS 2026, TT13, TT33, Luật 91/2025', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15, Điều 57 và Điều 58',
      'tự đánh giá chất lượng',
      'Quyết định 7051/QĐ-BYT năm 2016',
      'TCCS 01:2026/BYT',
      'Thông tư 13/2025/TT-BYT',
      'Thông tư 33/2025/TT-BYT',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
      'chưa xác minh văn bản gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 từ điển, chỉ số lõi, mẫu số tối thiểu, phễu, đóng băng, khoan xuống', () => {
    for (const s of [
      'Từ điển chỉ số chất lượng hồ sơ có chủ sở hữu và phiên bản',
      'Bộ chỉ số lõi cấp khoa và bệnh viện chọn ít mà đo thật',
      'Trạng thái không chấm được và mẫu số tối thiểu',
      'So sánh công bằng bằng biểu đồ phễu và khoảng biến thiên',
      'Chốt kỳ, đóng băng và tái lập số liệu đã công bố',
      'Khoan xuống hồ sơ cấu thành trong quyền truy cập',
      '0 bảng xếp hạng chứa khoa dưới ngưỡng mẫu số tối thiểu',
      '0 bản chụp đã công bố bị ghi đè không dấu vết',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 chỉ số cân bằng, mục tiêu, báo cáo hội đồng; P2 điều chỉnh cơ cấu ca bệnh', () => {
    for (const s of [
      'Chỉ số cân bằng chống chơi số',
      'Mục tiêu theo khoa có căn cứ và không đổi giữa kỳ',
      'Báo cáo hội đồng chất lượng và tự đánh giá hằng năm',
      'Cảnh báo xu hướng xấu có người chịu trách nhiệm',
      'Điều chỉnh cơ cấu ca bệnh cho so sánh khoa',
      'So sánh chuẩn với bệnh viện cùng nhóm khi có thỏa thuận dữ liệu',
      'không tự giao chỉ tiêu và không tự kết luận khoa sẽ không đạt',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P1');
    expect(doc).toContain('P2');
  });

  it('mẫu 3 một xanh #003087, senior tự phê duyệt, nguồn A/B/C, không CJK, có residual', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('nền trắng nghiêm túc');
    expect(doc).toContain('Quyết định senior tự phê duyệt');
    for (const s of ['[A1]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('chỉ số chất lượng hồ sơ');
    expect(doc.length).toBeGreaterThan(8000);
  });
});
