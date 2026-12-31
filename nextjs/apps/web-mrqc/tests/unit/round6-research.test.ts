import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round6-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 6 nghiên cứu cải tiến hệ thống, nguyên nhân gốc và chống tái phạm web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1 tới vòng 5', () => {
    expect(doc).toContain('`2941c4430`');
    expect(doc).toContain('`dot-mrqc-r6-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('Vòng 6 không lặp lại');
  });

  it('đặt vấn đề: đóng thiếu sót không phải cải tiến, đổ lỗi cá nhân, không kiểm chứng, bài học không lan tỏa', () => {
    for (const s of [
      'cùng một thiếu sót cứ tái phạm',
      'đóng thiếu sót được tính là cải tiến',
      'nhãn đổ lỗi cá nhân',
      'hành động cải tiến không có kiểm chứng hiệu quả',
      'không có sổ đăng ký hành động cải tiến dùng chung',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đối chiếu NHS PSIRF, The Joint Commission và IHI về học hệ thống và đo hiệu quả', () => {
    for (const s of [
      'NHS England',
      'PSIRF',
      'cân bằng nguồn lực dành cho việc học',
      'The Joint Commission',
      '45 ngày làm việc',
      'chiến lược đánh giá hiệu quả của hành động khắc phục',
      'chỉ số cân bằng',
      'PDSA',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare ghi rõ chưa xác minh gốc theo phạm vi', () => {
    for (const s of [
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'InterSystems TrakCare',
      'chưa xác minh được từ nguồn gốc của Epic',
      'chưa thấy bằng chứng công khai kiểm chứng được',
      'bảng điều khiển giám sát chất lượng lâm sàng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, Viettel, FPT có kiểm tra hồ sơ, chưa thấy sổ cải tiến hệ thống', () => {
    for (const s of [
      'VNPT HIS',
      'Viettel HIS',
      'FPT.eHospital',
      'thẩm định, thanh tra bệnh án trực tuyến',
      'giảm tỷ lệ xuất toán bảo hiểm',
      'chưa thấy bằng chứng công khai kiểm chứng được ở VNPT HIS',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: tiêu chuẩn chất lượng, cải tiến liên tục, bộ tiêu chí và dữ liệu nhạy cảm', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh năm 2023',
      'Điều 57 về tiêu chuẩn chất lượng',
      'Thông tư 19/2013/TT-BYT',
      'cải tiến chất lượng là nhiệm vụ trọng tâm, xuyên suốt',
      'Quyết định 6858/QĐ-BYT',
      'phần D là hoạt động cải tiến chất lượng',
      'dữ liệu cá nhân nhạy cảm',
      'chưa xác minh văn bản gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 sổ vấn đề, nguyên nhân hệ thống, thứ bậc hành động, kiểm chứng, tái phạm', () => {
    for (const s of [
      'Sổ đăng ký vấn đề hệ thống',
      'Phân tích nguyên nhân gốc theo yếu tố hệ thống',
      'Hành động khắc phục và phòng ngừa có thứ bậc sức mạnh',
      'Kiểm chứng hiệu quả trước và sau',
      'Tín hiệu tái phạm và mở lại vấn đề',
      '0 vấn đề đóng chỉ bằng bằng chứng đã tập huấn',
      'Kế hoạch chỉ gồm hành động yếu bị gắn cờ',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 thử nghiệm PDSA, báo cáo hội đồng, lan tỏa, Pareto; P2 gợi ý và thư viện', () => {
    for (const s of [
      'Thử nghiệm nhỏ theo chu trình PDSA',
      'Báo cáo cải tiến cho hội đồng quản lý chất lượng',
      'Lan tỏa bài học có kiểm soát',
      'Phân tích Pareto và xu hướng theo loại thiếu sót',
      'Gợi ý vấn đề từ dữ liệu thiếu sót',
      'Thư viện hành động cải tiến đã kiểm chứng',
      'không tự mở vấn đề',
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
    expect(doc).toContain('trắng nghiêm túc');
    expect(doc).toContain('Quyết định senior tự phê duyệt');
    for (const s of ['[A1]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('tái phạm');
    expect(doc.length).toBeGreaterThan(8000);
  });
});
