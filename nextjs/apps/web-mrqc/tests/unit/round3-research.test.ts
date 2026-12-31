import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round3-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 3 nghiên cứu phân tầng rủi ro và lấy mẫu kiểm tra hồ sơ web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1, vòng 2', () => {
    expect(doc).toContain('`3f5c65fa3`');
    expect(doc).toContain('`dot-mrqc-r3-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('Vòng 3 không lặp lại');
  });

  it('mô hình ba lớp: ngẫu nhiên phân tầng, trigger bắt buộc, trọng điểm có thời hạn', () => {
    for (const s of [
      'Lớp ngẫu nhiên phân tầng',
      'Lớp tín hiệu kích hoạt bắt buộc sàng lọc',
      'Lớp trọng điểm có thời hạn',
      'không gộp thành một tỷ lệ duy nhất',
      'tử số, mẫu số và phiên bản định nghĩa',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đối chiếu NHS, Nuffield Trust và Global Trigger Tool về lấy mẫu', () => {
    for (const s of [
      'NHS Bristol',
      '20–50 ca',
      'Nuffield Trust',
      'thiên lệch nhìn ngược',
      'Global Trigger Tool',
      '20 hồ sơ mỗi tháng',
      'giá trị dự báo dương',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('OPPE, FPPE và rà soát tử vong: tiêu chí định trước, học không đổ lỗi', () => {
    for (const s of [
      'OPPE',
      'FPPE',
      'không biến MRQC thành cơ quan cấp phép',
      'không nhằm quy lỗi',
      'kiểm thảo tử vong',
      'bình bệnh án',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare và hãng Việt Nam ghi rõ chưa xác minh gốc', () => {
    for (const s of [
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'VNPT HIS',
      'Viettel HIS',
      'FPT.eHospital',
      'FPT.EMR',
      'chưa xác minh được từ nguồn gốc',
      'chưa thấy bằng chứng công khai',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: chất lượng, sự cố y khoa, bệnh án điện tử, dữ liệu nhạy cảm', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh năm 2023',
      'Thông tư 19/2013/TT-BYT',
      'Thông tư 43/2018/TT-BYT',
      'Thông tư 32/2023/TT-BYT',
      'Thông tư 13/2025/TT-BYT',
      'TCCS 01:2026/BYT',
      'Nghị định 13/2023/NĐ-CP',
      'dữ liệu cá nhân nhạy cảm',
      'chưa xác minh văn bản gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 kế hoạch lấy mẫu, hạt giống tái lập và hàng đợi trigger đo được', () => {
    for (const s of [
      'Kế hoạch lấy mẫu có phiên bản',
      'hạt giống ngẫu nhiên tái lập được',
      '0 hồ sơ thay thế chọn tay không lý do',
      'Hàng đợi trigger hai bước',
      'trigger không tự kết luận sai sót',
      'Đo hiệu suất trigger',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 bình bệnh án và đợt trọng điểm, P2 kiểm soát thống kê và mô hình rủi ro', () => {
    for (const s of [
      'Phiếu bình bệnh án có cấu trúc',
      '0 đợt trọng điểm không có ngày kết thúc',
      'Bảo mật và phân quyền rà soát',
      'Biểu đồ kiểm soát theo thời gian',
      'Điểm rủi ro hồ sơ có giải thích',
      'không tự đóng thiếu sót',
      'So sánh khoa có điều chỉnh cơ cấu',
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
    expect(doc).toContain('kiểm tra hồ sơ');
    expect(doc.length).toBeGreaterThan(8000);
  });
});
