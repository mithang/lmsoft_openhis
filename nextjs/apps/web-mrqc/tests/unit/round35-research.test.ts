import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round35-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 35 nghiên cứu tài liệu quét và đính kèm web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-34', () => {
    expect(doc).toContain('`999410596`');
    expect(doc).toContain('`dot-mrqc-r35-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng tài liệu quét và đính kèm như một đối tượng chất lượng độc lập',
    );
  });

  it('neo hiện trạng: chưa đính kèm, chưa hàng đợi quét, chưa OCR', () => {
    for (const s of [
      'chưa có chức năng tải lên hay đính kèm tài liệu vào hồ sơ',
      'chưa có hàng đợi quét và gán chỉ mục',
      'chưa có kiểm tra chất lượng ảnh hay OCR',
      'chưa có quy trình xử lý tài liệu gán nhầm',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic và OnBase: hàng đợi sửa lỗi, gán nhầm không xóa lặng lẽ', () => {
    for (const s of [
      'hàng đợi Document Corrections',
      'sai người bệnh, sai đợt điều trị hay sai loại tài liệu',
      'tài liệu gán nhầm không bị xóa lặng lẽ',
      'mỗi trang chỉ một nhãn người bệnh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Oracle Health, MEDITECH, TrakCare: siêu dữ liệu và bằng chứng mỏng', () => {
    for (const s of [
      'chất lượng gán chỉ mục quyết định tài liệu có tìm lại được',
      'quét tại điểm chăm sóc',
      'Không suy diễn tính năng chưa thấy',
      'chỉ kết luận phần công khai chưa cho thấy',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS và BS 10008: 300 dpi, giữ trang trắng, kiểm tra trước khi hủy bản giấy', () => {
    for (const s of [
      'độ phân giải tối thiểu 300 dpi',
      'không xóa trang trắng',
      'chỉ khi đạt tiêu chí chất lượng bản giấy mới được đánh dấu hủy',
      'giá trị chứng cứ của bản quét đến từ quy trình có kiểm tra',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('OCR chỉ để tìm kiếm và gợi ý, không ghi trường cấu trúc', () => {
    for (const s of [
      'OCR là lớp tìm kiếm, không phải lớp sự thật',
      'không bao giờ dùng văn bản OCR để tự động ghi vào trường cấu trúc lâm sàng',
      'người gán chỉ mục là người chịu trách nhiệm xác nhận',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: chưa xác minh gốc từng điều, bản quét là bản sao', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'Thông tư số 13/2025/TT-BYT',
      'Thông tư số 32/2023/TT-BYT',
      'chưa xác minh gốc từng điều',
      'bản quét của bệnh án giấy chỉ là bản sao hình ảnh',
      'Không trình bày ngưỡng dpi',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT chưa công bố kiểm soát chất lượng quét', () => {
    for (const s of [
      'VNPT EMR',
      'Viettel EMR',
      'FPT.EMR',
      'Cả ba hãng chưa công bố chi tiết kiểm soát chất lượng tài liệu quét',
      'Không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: chờ gán chỉ mục, hai định danh, bốn mắt theo rủi ro', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Tài liệu quét là bản sao có quản trị, không phải hồ sơ bệnh án điện tử',
      'Không tài liệu nào vào hồ sơ mà không qua trạng thái chờ gán chỉ mục',
      'đối chiếu hai định danh trước khi gán',
      'Kiểm tra bốn mắt theo rủi ro',
      'Tài liệu gán nhầm không bao giờ bị xóa lặng lẽ',
      'lỗi gán nhầm trên một nghìn tài liệu',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Hàng đợi chờ gán chỉ mục với bốn trường bắt buộc',
      'Quy trình tài liệu gán nhầm',
      'Danh mục loại tài liệu nguy cơ cao',
      'Bảng chỉ số tài liệu quét cho MRQC',
      'Nhận tài liệu điện tử từ cơ sở khác qua kênh chuẩn',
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
    for (const s of ['[A1]', '[A3]', '[B4]', '[C5]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain(
      'kiểm soát chất lượng tài liệu quét và đính kèm vào hồ sơ bệnh án điện tử',
    );
    expect(doc.length).toBeGreaterThan(9000);
  });
});
