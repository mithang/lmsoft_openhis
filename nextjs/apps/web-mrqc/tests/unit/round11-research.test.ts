import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round11-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 11 nghiên cứu quản trị chất lượng mã hóa ICD-10 web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1 tới vòng 10', () => {
    expect(doc).toContain('`1827640a6`');
    expect(doc).toContain('`dot-mrqc-r11-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 11 không lặp lại mười chủ đề đó');
  });

  it('đặt vấn đề: sai bệnh chính, kèm thừa thiếu, thiếu đặc hiệu, không bằng chứng, vi phạm quy tắc, phiên bản', () => {
    for (const s of [
      'chọn sai bệnh chính',
      'mã kèm theo ghi thừa hoặc ghi thiếu',
      'thiếu đặc hiệu và lạm dụng mã không xác định',
      'mã không có bằng chứng hoặc mâu thuẫn bằng chứng',
      'mã vi phạm quy tắc danh mục và quan hệ mã',
      'lỗi phiên bản danh mục và lỗi sửa mã không truy vết',
      'mã hóa là bản dịch có bằng chứng của chẩn đoán xác định, không phải công cụ tối ưu thanh toán',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS và AHIMA: ba chiều chính xác, ngưỡng 90/80, hai thước từng mã từng hồ sơ', () => {
    for (const s of [
      'ba chiều của độ chính xác mã hóa là từng mã riêng lẻ, thứ tự sắp xếp mã và toàn thể tập mã',
      'chính xác, nhất quán, kịp thời và đầy đủ',
      '90% cho chẩn đoán chính và thủ thuật chính, 80% cho chẩn đoán phụ và thủ thuật phụ',
      'lỗi không do người mã hóa',
      'AHIMA',
      'kiểm từng mã',
      'kiểm từng hồ sơ',
      '97% chính xác theo thước từng mã nhưng chỉ 83,3% theo thước từng hồ sơ',
      'chưa xác minh chúng là chuẩn hiện hành áp dụng cho bệnh viện Việt Nam',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic và Oracle: nhắc ghi chép tại điểm viết, gợi ý mã có bác sĩ xác nhận', () => {
    for (const s of [
      'Epic',
      'NoteReader CDI',
      'nhắc nhẹ, ngay khi bác sĩ đang viết bệnh án',
      'chưa xác minh gốc của Epic',
      'Oracle Health',
      'toàn vẹn chất lượng tài liệu lâm sàng',
      'bác sĩ rà soát và xác nhận khuyến nghị trước khi gửi',
      'chưa xác minh gốc hiệu quả',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('MEDITECH, TrakCare và hãng Việt Nam ghi rõ giới hạn bằng chứng gốc', () => {
    for (const s of [
      'MEDITECH',
      'phá vỡ ranh giới giữa ghi chép lâm sàng, mã hóa và thanh toán',
      'chưa xác minh gốc của MEDITECH',
      'InterSystems TrakCare',
      'TrakCare Coding',
      '3M Encoder, 3M Grouper',
      'VNPT HIS',
      'Viettel HIS',
      'FPT.eHospital',
      'chưa thấy bằng chứng công khai kiểm chứng được ở VNPT HIS, Viettel HIS và FPT.eHospital',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: TT06/2026 cột 24-29, CV4059 một chính tối đa 12 kèm, DRG dự thảo', () => {
    for (const s of [
      'Thông tư 06/2026/TT-BYT',
      'có hiệu lực từ ngày 01/7/2026',
      'cột 24 tới 29',
      'mã không được dùng là bệnh chính',
      'Công văn số 4059/BYT-BH ngày 04/6/2026',
      'duy nhất 01 mã bệnh cho MA_BENH_CHINH và tối đa 12 mã bệnh kèm theo',
      'không ghi mã bệnh mắc trong quá khứ',
      'Quyết định số 3176/QĐ-BYT ngày 29/10/2024',
      'dự thảo thông tư về phạm vi dữ liệu dùng trong xây dựng phương thức thanh toán theo nhóm chẩn đoán',
      'chưa xác minh văn bản gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 danh mục phiên bản, kiểm quy tắc, đối soát bằng chứng, hàng đợi, kiểm toán, khóa mã', () => {
    for (const s of [
      'Danh mục ICD-10 có phiên bản và cột quy tắc đầy đủ',
      'Kiểm tra quy tắc tự động tại điểm nhập và trước khi đóng hồ sơ',
      'Đối soát mã với chẩn đoán xác định và bằng chứng trong hồ sơ',
      'Hàng đợi kiểm tra mã hóa phân loại lỗi và nguồn gốc lỗi',
      'Kiểm toán mã hóa hai thước và mẫu công bố trước',
      'Khóa mã sau gửi giám định và đối soát dữ liệu gửi',
      '0 hồ sơ gửi giám định vi phạm lỗi chặn cứng',
      '0 mã đổi sau truy vấn mà không có câu trả lời ghi trong hồ sơ',
      '100% lần sửa mã sau gửi có phiên bản và lý do',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 chỉ số, bộ hỗ trợ tiếng Việt, mô phỏng DRG; P2 AI, liên cơ sở, ICD-11', () => {
    for (const s of [
      'Chỉ số chất lượng mã hóa theo định nghĩa cố định',
      'Bộ hỗ trợ mã hóa tiếng Việt có quy tắc',
      'Mô phỏng phân nhóm DRG minh bạch và sẵn sàng dữ liệu',
      'mô phỏng không phải quyết định thanh toán',
      'Gợi ý mã bằng trí tuệ nhân tạo có bằng chứng đoạn hồ sơ',
      'trí tuệ nhân tạo không tự ghi mã',
      'So sánh liên cơ sở và chuẩn hóa độ sâu mã hóa',
      'Sẵn sàng ICD-11 và ánh xạ song song',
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
    expect(doc).toContain('độ chính xác mã hóa chỉ được công bố kèm thước đo, cỡ mẫu và phân loại nguồn gốc lỗi');
    for (const s of ['[A1]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('quản trị chất lượng mã hóa bệnh tật ICD-10');
    expect(doc.length).toBeGreaterThan(8000);
  });
});
