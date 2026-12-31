import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round2-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 2 nghiên cứu đo lường và độ tin cậy kiểm tra hồ sơ web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1', () => {
    expect(doc).toContain('`0d922ece4`');
    expect(doc).toContain('`dot-mrqc-r2-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('Vòng 2 không lặp lại');
  });

  it('đối chiếu AHIMA về bóp méo định nghĩa quá hạn và ngưỡng Joint Commission', () => {
    for (const s of [
      'AHIMA',
      'định nghĩa hẹp',
      'Joint Commission',
      '30 ngày sau ra viện',
      'không vượt 50%',
      'không phải nghĩa vụ pháp lý Việt Nam',
      'ra viện chưa quyết toán cuối',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('độ tin cậy chấm chéo: mẫu 5%, kappa, đồng thuận và tiêu chí tường minh', () => {
    for (const s of [
      'chấm chéo mù',
      '5%',
      'kappa 0,75',
      'đồng thuận 95%',
      'kappa dưới 0,70',
      'tiêu chí tường minh',
      '0,32 đến 0,70',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('truy vấn tuân thủ 2026: không dẫn dắt, không nhắc thanh toán, công nghệ vẫn là truy vấn', () => {
    for (const s of [
      'AHIMA và ACDIS',
      'bản cập nhật 2026',
      'truy vấn vẫn là truy vấn bất kể công nghệ',
      'không dẫn dắt',
      'chưa xác định được về lâm sàng',
      'kiểm chứng lâm sàng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('phân loại bổ sung muộn, phụ lục bổ sung, sửa sai không ghi đè mục gốc', () => {
    for (const s of [
      'ghi bổ sung muộn',
      'phụ lục bổ sung',
      'sửa sai',
      'không tạo ấn tượng đã viết vào ngày trước',
      'cảnh báo ghi lùi ngày',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: lưu trữ 10/20/30 năm, bệnh án điện tử và dữ liệu nhạy cảm', () => {
    for (const s of [
      '33/2025/TT-BYT',
      '10 năm',
      '20 năm',
      '30 năm',
      'lưu vĩnh viễn',
      '13/2025/TT-BYT',
      '31/12/2026',
      '13/2023/NĐ-CP',
      'dữ liệu cá nhân nhạy cảm',
      'chưa xác minh văn bản gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 từ điển chỉ số, chấm chéo và hàng rào truy vấn đo được', () => {
    for (const s of [
      'Từ điển chỉ số có phiên bản',
      'tử số, mẫu số và phiên bản định nghĩa',
      'Chấm chéo mù thường trực',
      'Hàng rào truy vấn làm rõ tuân thủ',
      '0 truy vấn chứa gợi ý mã có lợi',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 lưu trữ và dữ liệu nhạy cảm, P2 vận hành và giám sát tự động', () => {
    for (const s of [
      'Đồng hồ lưu trữ theo Thông tư 33/2025/TT-BYT',
      '0 hồ sơ bị xóa tự động chỉ vì hết hạn',
      'Bảo vệ dữ liệu cá nhân nhạy cảm trong kiểm tra',
      'sẵn sàng mã hóa và thanh toán',
      'Giám sát liên tục công cụ tự động',
      'không tự đóng thiếu sót',
      'So sánh khoa và bác sĩ có điều chỉnh cơ cấu',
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
    for (const s of ['[A]', '[B]', '[C]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm tra hồ sơ');
    expect(doc.length).toBeGreaterThan(8000);
  });
});
