import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round52-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 52 nghiên cứu chất lượng hồ sơ chẩn đoán hình ảnh web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-51', () => {
    expect(doc).toContain('`2f4286faf`');
    expect(doc).toContain('`dot-mrqc-r52-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ chẩn đoán hình ảnh như một đối tượng chất lượng độc lập',
    );
    expect(doc).toContain('không đo bằng số ca đã chụp hay số kết quả đã ký');
  });

  it('neo hiện trạng: chưa chỉ định, sàng lọc, ảnh PACS, kết quả, thông báo, bổ sung, sai lệch, liều', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ chẩn đoán hình ảnh',
      'chưa có kiểm tra chỉ định và câu hỏi lâm sàng',
      'chưa có kiểm tra sàng lọc an toàn trước chụp',
      'chưa có kiểm tra thực hiện kỹ thuật',
      'chưa có kiểm tra bộ ảnh trong PACS',
      'chưa có kiểm tra bản kết quả',
      'chưa có kiểm tra thông báo khép kín',
      'chưa có kiểm tra bản bổ sung và sửa kết quả',
      'chưa có kiểm tra rà soát đồng cấp và sai lệch',
      'chưa có kiểm tra liều bức xạ và chụp lại',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: nghiên cứu là đơn vị, RIS và PACS khớp ngữ cảnh', () => {
    for (const s of [
      'đồng bộ ngữ cảnh người bệnh, đồng bộ ngữ cảnh nghiên cứu',
      'danh sách công việc của thiết bị giúp máy chụp nhận chi tiết người bệnh',
      'Epic Radiant',
      'hệ thông tin chẩn đoán hình ảnh với đặt lịch khoa',
      'Oracle Health Radiology và MEDITECH Expanse Radiology',
      'InterSystems công bố TrakCare',
      'không chấm rời từng bản kết quả',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS, RCR, ACR, IAEA: hạn theo mức khẩn, thông báo ghi chép, học từ sai lệch, kiểm toán liều', () => {
    for (const s of [
      'không bản kết quả đã xác thực nào được mất hơn bốn tuần sau khi thu ảnh',
      'nội trú không khẩn hai mươi bốn giờ',
      'họp sự kiện và học hỏi chẩn đoán hình ảnh, viết tắt REALM',
      'dự tối thiểu năm mươi phần trăm số họp REALM',
      'bản diễn giải chính thức phải được tạo và lưu trữ sau mọi lần khám',
      'truyền đạt không thường quy phải ghi ngày giờ, phương thức và tên người nhận',
      'mức tham chiếu thường dựa trên phân vị bảy mươi lăm',
      'mức tham chiếu là ngưỡng kích hoạt điều tra chứ không phải giới hạn liều',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Thông tư 54/2017, RIS-PACS HL7 DICOM, chưa xác minh gốc', () => {
    for (const s of [
      'Thông tư số 54/2017/TT-BYT ngày 29 tháng 12 năm 2017',
      'RIS là hệ thống thông tin chẩn đoán hình ảnh, PACS là hệ thống lưu trữ và truyền tải hình ảnh',
      'phần mềm quản lý, lưu trữ và truyền tải hình ảnh RIS/PACS phải áp dụng tiêu chuẩn HL7 và DICOM',
      'chưa xác minh gốc từng điều của Thông tư 54/2017/TT-BYT',
      'mức tham chiếu chẩn đoán tại Việt Nam',
      'Không trình bày tiêu chí công nghệ thông tin, mẫu phiếu, điều kiện hành nghề, an toàn bức xạ hay điều kiện thanh toán nào như quy định pháp luật đã xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT có RIS/PACS, chưa chi tiết chất lượng hồ sơ hình ảnh', () => {
    for (const s of [
      'VNPT công bố VNPT RIS/PACS',
      'Viettel công bố hệ thống lưu trữ và truyền tải hình ảnh PACS365',
      'FPT.eHospital 2.0+ là hệ thống toàn diện gồm nhóm quản lý khám chữa bệnh HIS',
      'chưa công bố chi tiết kiểm soát chất lượng hồ sơ chẩn đoán hình ảnh',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: nghiên cứu là đơn vị chấm, câu hỏi lâm sàng, sàng lọc, khớp ảnh, khép kín, không ghi đè', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Nghiên cứu chẩn đoán hình ảnh là đơn vị chấm, không phải bản kết quả',
      'Chỉ định phải có câu hỏi lâm sàng trả lời được',
      'Sàng lọc an toàn là cổng trước chụp, không phải ghi chép sau',
      'Ảnh, chỉ định và kết quả phải khớp một nghiên cứu',
      'Kết luận phải trả lời câu hỏi và nhất quán với mô tả',
      'Kết quả nguy kịch và bất ngờ phải khép kín có xác nhận',
      'Bản bổ sung không ghi đè bản gốc và phải thông báo lại',
      'Sai lệch đọc là dữ liệu học hỏi, liều là tín hiệu điều tra',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không đọc ảnh thay khoa',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra nghiên cứu chẩn đoán hình ảnh',
      'Chỉ định và câu hỏi lâm sàng',
      'Sàng lọc an toàn trước chụp',
      'Thực hiện kỹ thuật và bộ ảnh khớp nhau',
      'Bản kết quả trả lời câu hỏi',
      'Thông báo khép kín kết quả nguy kịch, bất ngờ và phát hiện tình cờ',
      'Rà soát đồng cấp và họp học từ sai lệch',
      'Liều bức xạ, ảnh bị loại và chụp lại',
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
    for (const s of ['[C1]', '[C5]', '[A6]', '[A7]', '[A8]', '[A10]', '[B11]', '[C12]', '[C14]', '[C16]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ chẩn đoán hình ảnh');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
