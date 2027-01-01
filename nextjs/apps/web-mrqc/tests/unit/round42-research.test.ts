import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round42-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 42 nghiên cứu hồ sơ cấp cứu web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-41', () => {
    expect(doc).toContain('`f0b762a9c`');
    expect(doc).toContain('`dot-mrqc-r42-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ cấp cứu như một đối tượng chất lượng độc lập',
    );
  });

  it('neo hiện trạng: chưa phân loại ưu tiên, chưa mốc thời gian, chưa chỉ số', () => {
    for (const s of [
      'chưa có màn hình kiểm tra hồ sơ cấp cứu',
      'chưa có tiêu chí chấm phân loại ưu tiên cấp cứu',
      'chưa có đối soát chuỗi mốc thời gian cấp cứu',
      'chưa có kiểm tra bàn giao cấp cứu trước viện',
      'chưa có chỉ số chất lượng hồ sơ cấp cứu',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('WHO, thang năm mức, NHS: phân loại tại cửa, căn cứ mức ưu tiên, bộ dữ liệu mốc thời gian', () => {
    for (const s of [
      'Bộ công cụ chăm sóc cấp cứu của Tổ chức Y tế Thế giới',
      'biểu mẫu lâm sàng chuẩn hóa hợp nhất ghi chép lâm sàng với thu thập dữ liệu',
      'Chỉ số mức độ nặng cấp cứu là thang phân loại năm mức',
      'mức một cần can thiệp cứu sống ngay',
      'Bộ dữ liệu chăm sóc cấp cứu của NHS Anh là bộ dữ liệu quốc gia',
      'giờ tới, giờ xét nghiệm, giờ được khám, giờ điều trị, giờ ra viện và giờ nhập viện',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('kết cục đặc biệt và quay lại 72 giờ: bỏ về, trái khuyến cáo, tín hiệu chọn mẫu', () => {
    for (const s of [
      'ghi lại diễn biến chăm sóc một cách trung thực, mạch lạc và đầy đủ',
      'người bệnh bỏ về chưa được khám',
      'hồ sơ không đột ngột trống',
      'rời khoa trái khuyến cáo y tế',
      'Lượt quay lại cấp cứu không hẹn trước trong bảy mươi hai giờ',
      'tỷ lệ tổng hợp đơn độc che giấu các điểm yếu có thể sửa được',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: bảng theo dõi và mốc thời gian trong hồ sơ', () => {
    for (const s of [
      'Epic có phân hệ cấp cứu và chăm sóc khẩn cấp ASAP',
      'Oracle Health có FirstNet là giải pháp nhập liệu và quản lý hỗ trợ đăng ký, phân loại ưu tiên',
      'MEDITECH Expanse Emergency Department Management giữ một hồ sơ người bệnh hoàn chỉnh',
      'TrakCare của InterSystems có phân hệ Emergency',
      'trạng thái người bệnh tại khoa cấp cứu là dữ liệu có cấu trúc theo thời gian thực',
      'Chỉ kết luận phần công khai cho thấy hướng sản phẩm',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Luật 2023, Quyết định 01/2008/QĐ-BYT, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh năm 2023 định nghĩa tình trạng cấp cứu',
      'nghiêm cấm từ chối hoặc cố ý chậm cấp cứu người bệnh',
      'người bệnh không có thân nhân, cơ sở khám bệnh, chữa bệnh phải kiểm kê, lập biên bản và lưu giữ tài sản',
      'Quyết định số 01/2008/QĐ-BYT ngày 21 tháng 01 năm 2008',
      'chưa xác minh gốc từng điều',
      'Không trình bày thời hạn, ngưỡng hay biểu mẫu nào như quy định pháp luật đã xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT chưa công bố chi tiết kiểm tra hồ sơ cấp cứu', () => {
    for (const s of [
      'VNPT công bố VNPT EMR là hệ thống quản lý dữ liệu hồ sơ bệnh án',
      'Viettel HIS được nguồn giới thiệu bên thứ ba mô tả có quản lý hồ sơ bệnh án điện tử',
      'FPT IS công bố FPT.EMR quản lý vòng đời hồ sơ bệnh án',
      'Cả ba hãng chưa công bố chi tiết kiểm soát chất lượng hồ sơ cấp cứu',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: phân loại chặn đóng, tái phân loại, mốc thời gian, kết cục đặc biệt', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Phân loại ưu tiên kèm căn cứ là tiêu chí chặn đóng kiểm tra hồ sơ cấp cứu',
      'Thang phân loại áp dụng phải là thang bệnh viện phê duyệt',
      'Tái phân loại là bắt buộc trong tiêu chí chấm',
      'Chuỗi mốc thời gian là bằng chứng cốt lõi của hồ sơ cấp cứu',
      'Bốn kết cục bỏ về chưa được khám, rời khoa trái khuyến cáo y tế, tử vong tại khoa và chuyển viện là nhóm kiểm tra trọng điểm bắt buộc',
      'Không đặt chỉ tiêu một trăm phần trăm ô tích',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra hồ sơ cấp cứu theo lượt tới',
      'Tiêu chí phân loại ưu tiên và tái phân loại',
      'Đối soát chuỗi mốc thời gian và bàn giao trước viện',
      'Sổ kết cục rời khoa đặc biệt',
      'Kiểm toán đầy đủ theo hạng mục định kỳ',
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
    for (const s of ['[A1]', '[B2]', '[A3]', '[B7]', '[C11]', '[A15]', '[C19]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ cấp cứu');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
