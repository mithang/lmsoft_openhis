import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round25-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 25 nghiên cứu chất lượng đồng thuận và cam kết can thiệp web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và khác biệt với hai mươi bốn vòng trước', () => {
    expect(doc).toContain('`d4a8d6842`');
    expect(doc).toContain('`dot-mrqc-r25-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 25 không lặp lại hai mươi bốn chủ đề đó');
  });

  it('neo hiện trạng: chưa có sự kiện đồng thuận, nội dung giải thích, căn cứ đại diện, hiệu lực, từ chối', () => {
    for (const s of [
      'Chưa có khái niệm sự kiện đồng thuận như đối tượng kiểm tra riêng',
      'Chưa có kiểm tra nội dung giải thích',
      'Chưa có quản trị người ký và căn cứ đại diện',
      'Chưa có quy tắc hiệu lực và ký lại',
      'Chưa có vòng từ chối và rút đồng thuận',
      'Chưa có đối soát ba chiều trước can thiệp',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Joint Commission và AHIMA: đồng thuận là quá trình, chữ ký không đủ', () => {
    for (const s of [
      'đồng thuận có hiểu biết là quá trình giao tiếp',
      'bốn yếu tố cơ bản gồm bản chất thủ thuật, rủi ro, lợi ích, phương án thay thế',
      'nếu quá trình không thật sự thông tin cho người bệnh thì không thể coi là đồng thuận có hiểu biết',
      'người thực hiện hoặc giám sát thủ thuật nên là người giải thích',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('CMS sáu yếu tố tối thiểu và NHS Montgomery rủi ro trọng yếu cá nhân hóa', () => {
    for (const s of [
      'tên cơ sở, tên thủ thuật hoặc điều trị cụ thể, tên người hành nghề chịu trách nhiệm thực hiện',
      'ngày và giờ ký',
      'án lệ Montgomery năm 2015',
      'kể cả lựa chọn không điều trị',
      'đủ thời gian cân nhắc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: gửi trước, ký bảng, lưu hồ sơ, giới hạn bằng chứng', () => {
    for (const s of [
      'gửi biểu mẫu đồng thuận điện tử cho người bệnh trước phẫu thuật',
      'gửi an toàn qua MyChart',
      'bản ký tự động gửi lưu vào hồ sơ điện tử MEDITECH',
      'in cho người bệnh ký rồi quét vào hồ sơ',
      'chưa tìm thấy tài liệu công khai riêng về quy trình đồng thuận điện tử',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, Viettel, FPT hạng C, chưa công bố chấm chất lượng đồng thuận', () => {
    for (const s of [
      'giấy cam kết, phiếu chấp thuận điều trị là nhóm tài liệu có thể ký số',
      'Viettel và FPT chưa công bố quy trình đồng thuận riêng',
      'cả ba hãng chưa công bố bộ tiêu chí chấm chất lượng đồng thuận',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Luật KCB, mẫu 01/BV2 và 41/BV2 TT32, TT13 ký xác nhận, chưa xác minh gốc', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'khoản 1 Điều 65',
      'Thông tư 32/2023/TT-BYT',
      'Giấy cam kết chấp thuận phẫu thuật, thủ thuật và gây mê hồi sức mã 01/BV2',
      'Giấy cam kết từ chối sử dụng dịch vụ khám bệnh, chữa bệnh 41/BV2',
      'Thông tư 13/2025/TT-BYT',
      'chưa xác minh gốc từng điều',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: ba lớp bằng chứng, cổng cứng sáu yếu tố, cấm ký sau tiền mê, đối soát ba chiều', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Đồng thuận là đối tượng kiểm tra riêng, chấm ba lớp bằng chứng',
      'Sáu yếu tố tối thiểu là cổng cứng',
      'Cấm ký sau tiền mê và ký ngược thời gian',
      'thân nhân có mặt không tự thành người đại diện',
      'Đối soát ba chiều trước can thiệp là điểm dừng an toàn',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hiệu lực ký lại, từ chối, ngoại lệ cấp cứu, đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'mặc định ba mươi ngày',
      'rút đồng thuận trước can thiệp phải dừng lịch',
      'mọi ngoại lệ cấp cứu vào mẫu kiểm tra một trăm phần trăm',
      'Danh mục can thiệp bắt buộc cam kết',
      'Thư viện nội dung giải thích theo thủ thuật',
      'Khảo sát hiểu của người bệnh sau can thiệp',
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
      'kiểm soát chất lượng đồng thuận và cam kết can thiệp, từ buổi giải thích tới xác minh trước thủ thuật, người đại diện, từ chối và rút đồng thuận',
    );
    expect(doc.length).toBeGreaterThan(9000);
  });
});
