import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round5-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 5 nghiên cứu vòng đời bộ tiêu chí kiểm tra và kháng nghị kết quả chấm web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1, vòng 2, vòng 3, vòng 4', () => {
    expect(doc).toContain('`78e1396a7`');
    expect(doc).toContain('`dot-mrqc-r5-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('Vòng 5 không lặp lại');
  });

  it('đặt vấn đề: phiên bản tiêu chí, áp hồi tố, tranh cãi không kênh và tiêu chí lỗi thời', () => {
    for (const s of [
      'bộ tiêu chí dùng để kết luận thiếu sót',
      'áp hồi tố',
      'không có kênh kháng nghị chính thức',
      'tiêu chí lỗi thời không bao giờ hết hạn rà soát',
      'ai kiểm tra người kiểm tra',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đối chiếu NHS England về phiên bản, ngày hiệu lực và tóm tắt thay đổi', () => {
    for (const s of [
      'NHS England',
      'OPCS-4.11',
      '01/04/2026',
      'bản tóm tắt thay đổi đi kèm mỗi phiên bản',
      'phiên bản cũ bị thay thế vẫn tra cứu được',
      'The Joint Commission',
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
      'chưa tìm thấy bằng chứng công khai kiểm chứng được từ nguồn gốc của MEDITECH',
      'chưa xác minh gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('AHIMA, quy chế đội ngũ y tế và hãng Việt Nam VNPT, Viettel, FPT', () => {
    for (const s of [
      'AHIMA',
      'không dẫn dắt',
      'hệ quả càng nặng, thủ tục càng phải chặt',
      'VNPT HIS',
      'Viettel HIS',
      'FPT.eHospital',
      'đánh giá, kiểm tra hồ sơ trực tuyến',
      'chưa thấy bằng chứng công khai kiểm chứng được',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: hồ sơ bệnh án, quản lý chất lượng, tiêu chí C2 và dữ liệu nhạy cảm', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh năm 2023',
      'Điều 69',
      'Thông tư 19/2013/TT-BYT',
      'Quyết định 6858/QĐ-BYT',
      'tiêu chí C2 về quản lý hồ sơ bệnh án',
      'Quyết định 7051/QĐ-BYT',
      'dữ liệu cá nhân nhạy cảm',
      'chưa xác minh văn bản gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 sổ đăng ký phiên bản, không hồi tố, ảnh chụp tiêu chí, kháng nghị hai cấp', () => {
    for (const s of [
      'Sổ đăng ký phiên bản bộ tiêu chí',
      'Khóa sửa phiên bản đã hiệu lực và không hồi tố',
      'Ảnh chụp tiêu chí gắn vào từng kết luận',
      'Kháng nghị hai cấp tách vai',
      'người xét kháng nghị không phải người chấm ban đầu',
      '100% kết luận truy được phiên bản',
      'Công bố trước ngày hiệu lực và xác nhận đã đọc',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 mô phỏng tác động, rà soát định kỳ, công bằng; P2 thư viện dùng chung', () => {
    for (const s of [
      'Mô phỏng tác động trước khi phê duyệt',
      'Rà soát định kỳ và hết hạn tiêu chí',
      'Báo cáo công bằng đánh giá',
      'Đào tạo theo thay đổi tiêu chí',
      'Thư viện tiêu chí dùng chung nhiều bệnh viện',
      'không tự sửa tiêu chí',
      'So sánh ngữ nghĩa hai phiên bản',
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
    expect(doc).toContain('kháng nghị');
    expect(doc.length).toBeGreaterThan(8000);
  });
});
