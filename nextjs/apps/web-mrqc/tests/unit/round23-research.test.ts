import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round23-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 23 nghiên cứu tài liệu bàn giao và chuyển tiếp chăm sóc web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và khác biệt với hai mươi hai vòng trước', () => {
    expect(doc).toContain('`59a219c5a`');
    expect(doc).toContain('`dot-mrqc-r23-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 23 không lặp lại hai mươi hai chủ đề đó');
  });

  it('neo hiện trạng: chưa có tài liệu bàn giao như đối tượng kiểm tra riêng', () => {
    for (const s of [
      'chưa có khái niệm tài liệu bàn giao như đối tượng kiểm tra riêng',
      'Chưa có kiểm tra thời hạn hiệu lực của phiếu chuyển cơ sở',
      'Chưa có xác nhận khép kín ở đầu nhận',
      'chưa kiểm tra bản rút gọn mà thế giới bên ngoài thực sự đọc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('PRSB/NHS: hai mươi hai đề mục, sáu bắt buộc gồm dị ứng và người hoàn thành', () => {
    for (const s of [
      'hai mươi hai đề mục với ba mức tuân thủ',
      'Sáu đề mục bắt buộc gồm thông tin nhân thân người bệnh',
      'dị ứng và phản ứng bất lợi',
      'không áp dụng phải ghi tường minh',
      'hộp việc cần làm cho tuyến chăm sóc ban đầu phải tách riêng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('AHIMA vòng chuyển gửi khép kín, Joint Commission PC.02.02.01, I-PASS và SBAR', () => {
    for (const s of [
      'vòng chuyển gửi khép kín',
      'tài liệu bắt buộc có sẵn trước khi người bệnh rời đi',
      'PC.02.02.01',
      'bước tổng hợp của người nhận',
      'SBAR là khung cho thông điệp khẩn',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH sinh từ dữ liệu cấu trúc, TrakCare ghi giới hạn', () => {
    for (const s of [
      'tài liệu ra viện rút từ nội dung cấu trúc của hồ sơ nội trú',
      'đối chiếu thuốc tại ra viện là bước bắt buộc có trạng thái',
      'MEDITECH Expanse gồm tài liệu ra viện nội trú',
      'TrakCare được mô tả ở mức hệ thống tích hợp',
      'không phải tài liệu cấu hình gốc của hãng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, Viettel, FPT hạng C, chưa công bố chuẩn tài liệu bàn giao', () => {
    for (const s of [
      'VNPT giới thiệu VNPT EMR',
      'cả ba hãng chưa công bố chuẩn nội dung tóm tắt ra viện',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: TT01/2025 thời hạn phiếu chuyển, Điều 69, mẫu tóm tắt, chưa xác minh gốc', () => {
    for (const s of [
      'Thông tư 01/2025/TT-BYT',
      'thời hạn sử dụng của phiếu chuyển thông thường là 10 ngày làm việc kể từ ngày ký',
      '1 năm kể từ ngày ký',
      'Điều 69: sau khi kết thúc điều trị',
      'Mẫu bản tóm tắt hồ sơ bệnh án',
      'chưa xác minh gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: bốn loại tài liệu, bốn đề mục an toàn, đối chiếu chặn ký', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Tài liệu bàn giao là đối tượng kiểm tra riêng trong MRQC, với bốn loại',
      'bổ sung bắt buộc: dị ứng và phản ứng bất lợi ghi tường minh',
      'thay đổi thuốc tại ra viện/chuyển viện tách ba nhóm bắt đầu, dừng, điều chỉnh kèm lý do',
      'Lệch đối chiếu là cảnh báo chặn ký',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('vòng khép kín đầu nhận, đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Vòng khép kín ở đầu nhận, không phát hành một chiều',
      'Quá hạn chưa khép kín là thiếu sót hệ thống',
      'Danh mục đề mục bắt buộc theo bốn loại tài liệu',
      'Kiểm tra phiếu chuyển cơ sở bằng máy',
      'Bộ chỉ số chuyển tiếp chăm sóc',
      'Trao đổi tài liệu bàn giao điện tử liên cơ sở',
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
    for (const s of ['[A1]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain(
      'kiểm soát chất lượng tài liệu bàn giao và chuyển tiếp chăm sóc, phiếu chuyển cơ sở khám chữa bệnh, giấy ra viện và bản tóm tắt hồ sơ bệnh án',
    );
    expect(doc.length).toBeGreaterThan(9000);
  });
});
