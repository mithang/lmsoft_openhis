import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round47-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 47 nghiên cứu chất lượng hồ sơ ung thư hóa trị web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-46', () => {
    expect(doc).toContain('`f87773c5d`');
    expect(doc).toContain('`dot-mrqc-r47-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ điều trị ung thư và hóa trị toàn thân như một đối tượng chất lượng độc lập',
    );
    expect(doc).toContain('không đo bằng số chu kỳ đã thanh toán');
  });

  it('neo hiện trạng: chưa phác đồ, chưa tính liều, chưa mở chu kỳ, chưa đáp ứng', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ điều trị ung thư và hóa trị toàn thân',
      'chưa có kiểm tra phác đồ theo chu kỳ',
      'chưa có kiểm tra tính liều gồm chiều cao, cân nặng và thời điểm đo',
      'chưa có kiểm tra điều kiện mở chu kỳ',
      'chưa có kiểm tra độc tính và điều chỉnh liều',
      'chưa có kiểm tra đáp ứng điều trị',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: phân hệ ung thư và kiểm tra liều', () => {
    for (const s of [
      'Epic Beacon cho thấy Beacon là phân hệ ung thư',
      'Oracle công bố Oracle Health Oncology tích hợp với hồ sơ điện tử',
      'MEDITECH Expanse Oncology cho thấy phân hệ ung thư',
      'bộ tính liều hóa trị tích hợp tự điều chỉnh theo diện tích cơ thể',
      'TrakCare có chức năng ung thư chuyên biệt',
      'Chỉ kết luận phần công khai cho thấy hướng sản phẩm',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS, ASCO/ONS, CTCAE: bộ dữ liệu chu kỳ, kiểm tra hai người, cường độ liều', () => {
    for (const s of [
      'bộ dữ liệu điều trị toàn thân chống ung thư của NHS England',
      'tử vong trong ba mươi ngày sau điều trị toàn thân',
      'hóa trị đường uống dễ bị bỏ sót',
      'ít nhất hai người được phê duyệt xác minh định danh người bệnh bằng ít nhất hai định danh',
      'theo dõi liều tích lũy của thuốc có nguy cơ độc tính tích lũy',
      'cường độ liều tương đối bằng liều thực tế theo đơn vị thời gian',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Thông tư 13/2025, hướng dẫn ung thư, chưa xác minh gốc', () => {
    for (const s of [
      'Thông tư số 13/2025/TT-BYT ngày 06 tháng 6 năm 2025 hướng dẫn triển khai hồ sơ bệnh án điện tử',
      'đầy đủ thông tin theo Chương X Thông tư số 32/2023/TT-BYT',
      'hướng dẫn chẩn đoán và điều trị ung thư biểu mô tế bào gan',
      'chưa xác minh gốc từng điều',
      'Không trình bày phác đồ, ngưỡng xét nghiệm, mức giảm liều, lịch đánh giá đáp ứng hay điều kiện thanh toán nào như quy định pháp luật đã xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT có nền HIS, chưa chi tiết chất lượng ung thư', () => {
    for (const s of [
      'VNPT công bố VNPT HIS là phần mềm quản lý khám chữa bệnh',
      'Viettel HIS quản lý toàn diện nội trú và ngoại trú',
      'FPT.eHospital tuân thủ tiêu chuẩn Bộ Y tế',
      'chưa công bố chi tiết kiểm soát chất lượng hồ sơ điều trị ung thư',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: chu kỳ và kế hoạch là đơn vị chấm, liều tính lại được', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Chu kỳ điều trị và toàn bộ kế hoạch điều trị theo người bệnh là hai đơn vị chấm',
      'Phác đồ phải neo vào mô bệnh học, giai đoạn, dấu ấn sinh học và mục tiêu điều trị',
      'Liều phải tính lại được từ dữ kiện ghi trong hồ sơ',
      'Liều tích lũy trọn đời là mục dữ liệu bắt buộc',
      'Điều kiện mở chu kỳ và kiểm tra hai người là cổng cứng',
      'Giảm liều, trì hoãn, bỏ thuốc và dừng điều trị không mặc định là lỗi',
      'Đáp ứng phải được chứng minh theo lịch phác đồ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chu kỳ điều trị ung thư',
      'Đối chiếu phác đồ với nền chẩn đoán',
      'Tính lại liều và liều tích lũy',
      'Điều kiện mở chu kỳ và kiểm tra hai người',
      'Độc tính, điều chỉnh liều và cường độ liều tương đối',
      'Đánh giá đáp ứng và đổi kế hoạch',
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
    for (const s of ['[C1]', '[C2]', '[C3]', '[C4]', '[A5]', '[A8]', '[C11]', '[C15]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ điều trị ung thư và hóa trị toàn thân');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
