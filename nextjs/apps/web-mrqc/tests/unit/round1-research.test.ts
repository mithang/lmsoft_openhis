import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round1-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 1 nghiên cứu quản lý chất lượng hồ sơ bệnh án web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và ranh giới chủ đề', () => {
    expect(doc).toContain('`e0b119410`');
    expect(doc).toContain('`dot-mrqc-r1-research`');
    expect(doc).toContain('quản lý chất lượng hồ sơ bệnh án');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('Bình bệnh án là hoạt động học tập');
  });

  it('đối chiếu Epic, Oracle và MEDITECH về thiếu sót và kiểm tra lại', () => {
    for (const s of [
      'Epic',
      'hàng đợi đã làm',
      'kiểm tra lại',
      'Oracle Health',
      'quy tắc tự động nhắc bác sĩ tạo tài liệu',
      'MEDITECH Expanse',
      'thẻ thiếu sót và thẻ ký',
      'phân tích định lượng',
      'phân tích định lượng và định tính',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đối chiếu TrakCare, NHS và Việt Nam, không suy diễn bằng chứng mỏng', () => {
    for (const name of ['TrakCare', 'NHS', 'VNPT HIS', 'Viettel HIS', 'FPT.eHospital', 'FPT.EMR']) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không suy diễn');
    expect(doc).toContain('không phải khẳng định các sản phẩm đó thiếu tính năng');
    expect(doc).toContain('tám chuẩn ghi chép');
  });

  it('nêu pháp lý Việt Nam và ghi rõ chưa xác minh văn bản gốc', () => {
    for (const s of [
      '15/2023/QH15',
      'Điều 69',
      '32/2023/TT-BYT',
      'Phụ lục XXVIII',
      '13/2025/TT-BYT',
      '19/2013/TT-BYT',
      '6858/QĐ-BYT',
      'chưa xác minh văn bản gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 sổ thiếu sót khép kín, hàng đợi, chấm điểm và quá hạn đo được', () => {
    for (const s of [
      'Sổ thiếu sót duy nhất',
      'người chịu trách nhiệm và hạn',
      '0 thiếu sót được đóng mà không có người kiểm tra lại',
      'Hàng đợi kiểm tra theo rủi ro',
      'hạt giống ngẫu nhiên',
      'Chấm điểm minh bạch theo phiên bản tiêu chí',
      'tỷ lệ hồ sơ quá hạn',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 bình bệnh án, truy vết bổ sung muộn, mã hóa và quyền xem', () => {
    for (const s of [
      'Bình bệnh án điện tử',
      'Truy vết bổ sung và sửa sau ký',
      'không ghi đè âm thầm bản gốc',
      'truy vấn làm rõ không dẫn dắt',
      'quyền xem hồ sơ có hạn',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P1');
  });

  it('đề xuất P2 quy tắc tự động, trí tuệ nhân tạo có giải thích và so sánh chuẩn', () => {
    for (const s of [
      'Quy tắc tự động phát hiện thiếu sót hình thức',
      'tỷ lệ báo sai',
      'trí tuệ nhân tạo có giải thích, người quyết định',
      'không tự đóng thiếu sót',
      'So sánh chuẩn công bằng',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P2');
  });

  it('áp mẫu 3 một xanh #003087 trắng nghiêm túc full màn hình và senior tự phê duyệt', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('trắng nghiêm túc');
    expect(doc).toContain('senior tự phê duyệt');
    expect(doc).toContain('Quyết định senior tự phê duyệt');
  });

  it('nguồn phân hạng A/B/C, tiếng Việt có dấu, không CJK và có residual', () => {
    for (const s of ['[A]', '[B]', '[C]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('quản lý chất lượng');
    expect(doc.length).toBeGreaterThan(8000);
  });
});
