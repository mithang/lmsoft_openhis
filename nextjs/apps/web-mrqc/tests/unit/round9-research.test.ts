import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round9-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 9 nghiên cứu đào tạo, chứng nhận năng lực người kiểm tra hồ sơ và hiệu chuẩn liên người chấm web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1 tới vòng 8', () => {
    expect(doc).toContain('`e674628c6`');
    expect(doc).toContain('`dot-mrqc-r9-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('Vòng 9 không lặp lại');
  });

  it('đặt vấn đề: quyền theo chức danh, đào tạo một lần, thiếu chuẩn vàng, trôi lệch, xử lý cảm tính', () => {
    for (const s of [
      'cấp quyền chấm theo chức danh thay vì năng lực đã chứng minh',
      'đào tạo một lần lúc triển khai rồi thôi',
      'không có bộ hồ sơ chuẩn vàng để hiệu chuẩn',
      'trôi lệch của từng người chấm không ai thấy',
      'xử lý người chấm lệch bằng cảm tính',
      'đồng thuận cao không đồng nghĩa đúng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('AHIMA CDIP và Joint Commission: khung năng lực, đào tạo khác đánh giá năng lực', () => {
    for (const s of [
      'Certified Documentation Integrity Practitioner',
      'rà soát hồ sơ và làm rõ tài liệu',
      'The Joint Commission',
      'giấy chứng nhận đã dự tập huấn không chứng minh được khả năng chấm đúng',
      'chưa xác minh gốc từ sổ tay kiểm định đầy đủ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('nghiên cứu độ tin cậy, HEDIS chuẩn vàng và NHS đào tạo kiểm toán lâm sàng', () => {
    for (const s of [
      'Annals of Family Medicine',
      'hệ số kappa 0,75 hoặc tỷ lệ đồng thuận 95%',
      'bộ hồ sơ chuẩn vàng đã được người chấm giàu kinh nghiệm thống nhất đáp án',
      'kỹ năng phai và đặc tả thay đổi',
      'NHS',
      'chưa thấy bằng chứng NHS có một chứng chỉ người chấm hồ sơ bệnh án riêng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare và hãng Việt Nam ghi rõ giới hạn bằng chứng gốc', () => {
    for (const s of [
      'Epic',
      'chưa xác minh gốc của Epic',
      'Oracle Health',
      'MEDITECH',
      'chưa xác minh gốc của MEDITECH',
      'InterSystems TrakCare',
      'VNPT HIS',
      'Viettel HIS',
      'FPT.eHospital',
      'chưa thấy bằng chứng công khai kiểm chứng được ở VNPT HIS, Viettel HIS và FPT.eHospital',
      'chứng nhận thao tác phần mềm chứng minh người dùng bấm đúng quy trình',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Luật 15/2023, CME 120 giờ, TT32, TT19/2013, Luật 91/2025', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'giấy phép hành nghề có thời hạn năm năm',
      'tối thiểu 120 giờ tín chỉ trong năm năm liên tục',
      'Thông tư 32/2023/TT-BYT',
      'Thông tư 19/2013/TT-BYT',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
      'chưa xác minh văn bản gốc',
      'không quy định chứng chỉ người kiểm tra hồ sơ bệnh án',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 sổ đăng ký, chuẩn vàng, cổng chứng nhận, hiệu chuẩn, trôi lệch', () => {
    for (const s of [
      'Sổ đăng ký năng lực người kiểm tra và phạm vi được chấm',
      'Bộ hồ sơ chuẩn vàng có đáp án hội đồng',
      'Cổng chứng nhận ban đầu trước khi chấm độc lập',
      'Hiệu chuẩn định kỳ và theo sự kiện',
      'Giám sát trôi lệch cá nhân không trừng phạt tự động',
      '0 hồ sơ được giao cho người ngoài phạm vi hoặc hết hạn chứng nhận',
      '0 cờ trôi lệch phát ra từ mẫu dưới ngưỡng tối thiểu',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 đào tạo cá nhân, khối lượng, hiệu chuẩn viên; P2 gợi ý, liên viện, mô phỏng', () => {
    for (const s of [
      'Kế hoạch đào tạo cá nhân và ghi nhận học liên tục',
      'Khối lượng, mệt mỏi và xung đột lợi ích',
      'Đội hiệu chuẩn viên và thư viện ca khó',
      'Gợi ý đào tạo theo hạng mục lệch',
      'Hiệu chuẩn liên bệnh viện khi có thỏa thuận dữ liệu',
      'trí tuệ nhân tạo không chấm thay người, không cấp chứng nhận',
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
    expect(doc).toContain('năng lực người kiểm tra hồ sơ');
    expect(doc.length).toBeGreaterThan(8000);
  });
});
