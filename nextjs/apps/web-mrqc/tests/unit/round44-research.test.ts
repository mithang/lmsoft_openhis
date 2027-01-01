import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round44-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 44 nghiên cứu hồ sơ hồi sức tích cực web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-43', () => {
    expect(doc).toContain('`3d9733f3e`');
    expect(doc).toContain('`dot-mrqc-r44-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ hồi sức tích cực như một đối tượng chất lượng độc lập',
    );
  });

  it('neo hiện trạng: chưa trục hỗ trợ cơ quan, chưa dữ liệu máy, chưa thiết bị, chưa ABCDEF', () => {
    for (const s of [
      'chưa có màn hình kiểm tra hồ sơ hồi sức tích cực',
      'chưa có trục thời gian hỗ trợ cơ quan theo ngày',
      'chưa có đối soát dữ liệu máy theo dõi, máy thở và bơm truyền',
      'chưa có vòng đời thiết bị xâm lấn',
      'chưa có kiểm tra gói chăm sóc hằng ngày',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: một bảng theo dõi, dữ liệu máy xác thực', () => {
    for (const s of [
      'Epic công bố chăm sóc cấp tính và nội trú trên một hồ sơ người bệnh duy nhất',
      'Oracle Health mô tả Critical Care Management là ghi chép nâng cao cho khoa hồi sức tích cực',
      'MEDITECH công bố giải pháp chăm sóc tích cực với một bảng theo dõi tương tác duy nhất',
      'TrakCare của InterSystems công bố thông tin hồi sức tích cực được ghi một lần',
      'người chăm sóc xác thực dữ liệu máy thay vì sao chép tay',
      'Chỉ kết luận phần công khai cho thấy hướng sản phẩm',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS, ABCDEF, mức độ nặng và ngày thiết bị: mốc nhập khoa, làm hoặc ghi lý do', () => {
    for (const s of [
      'trong bốn giờ kể từ quyết định nhập',
      'rà soát tại giường hai lần mỗi ngày',
      'Gói giải phóng hồi sức ABCDEF của Hội Hồi sức Hoa Kỳ gồm sáu yếu tố',
      'đánh giá đau bốn giờ một lần',
      'làm hoặc ghi lý do không làm',
      'ngày thiết bị là số người bệnh có một thiết bị cụ thể',
      'không phải định nghĩa lâm sàng để quản lý người bệnh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Quyết định 01/2008, Thông tư 32/2023, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Quyết định số 01/2008/QĐ-BYT ngày 21 tháng 01 năm 2008 ban hành Quy chế cấp cứu, hồi sức tích cực và chống độc',
      'ghi chép đầy đủ tình trạng người bệnh và các y lệnh vào bệnh án và bảng theo dõi của bác sĩ',
      'bàn giao người bệnh và y lệnh giữa các ca phải chính xác, đầy đủ và có sổ bàn giao',
      'Thông tư số 32/2023/TT-BYT ngày 31 tháng 12 năm 2023',
      'chưa xác minh gốc từng điều',
      'Không trình bày thời hạn, tần suất, thang điểm hay biểu mẫu nào như quy định pháp luật đã xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT chưa công bố chi tiết hồ sơ hồi sức', () => {
    for (const s of [
      'VNPT công bố VNPT EMR quản lý dữ liệu hồ sơ bệnh án',
      'Viettel công bố giải pháp bệnh án điện tử EMR tích hợp dữ liệu và nghiệp vụ HIS',
      'FPT IS công bố FPT.eHospital 2.0+ là hệ thống quản lý bệnh viện thông minh',
      'Cả ba hãng chưa công bố chi tiết kiểm soát chất lượng hồ sơ hồi sức tích cực',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: ngày hỗ trợ cơ quan, dữ liệu máy xác thực, vòng đời thiết bị, ABCDEF', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Đợt nằm khoa hồi sức và ngày hỗ trợ cơ quan là đơn vị chấm',
      'Dữ liệu máy phải có nguồn, giờ đo và người xác thực',
      'Mỗi thiết bị xâm lấn có vòng đời đặt, chăm sóc, đánh giá cần thiết hằng ngày và rút',
      'Truyền liên tục phải đối soát được y lệnh, nồng độ, tốc độ',
      'Gói ABCDEF là kiểm tra hằng ngày theo nguyên tắc làm hoặc ghi lý do không làm',
      'Điểm mức độ nặng chỉ dùng hiệu chỉnh cơ cấu bệnh',
      'Không xếp hạng thô tử vong',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra đợt hồi sức tích cực',
      'Trục thời gian hỗ trợ cơ quan và thiết bị xâm lấn',
      'Đối soát dữ liệu máy, truyền liên tục và y lệnh',
      'Kiểm tra gói chăm sóc hằng ngày ABCDEF và dự phòng',
      'Kiểm toán đầy đủ theo hạng mục định kỳ và theo dõi sau hồi sức',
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
    for (const s of ['[C1]', '[C3]', '[C5]', '[C6]', '[A8]', '[A9]', '[A15]', '[C20]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('hồ sơ hồi sức tích cực');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
