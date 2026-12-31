import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round7-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 7 nghiên cứu quản trị truy cập, nhật ký kiểm toán và chống xem hồ sơ trái mục đích web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1 tới vòng 6', () => {
    expect(doc).toContain('`ac05fc8e5`');
    expect(doc).toContain('`dot-mrqc-r7-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('Vòng 7 không lặp lại');
  });

  it('đặt vấn đề: quyền đúng vai sai mục đích, nhật ký thiếu lượt xem, phá kính, quyền không thu hồi', () => {
    for (const s of [
      'người kiểm tra hồ sơ cũng phải bị kiểm tra quyền xem hồ sơ',
      'Quyền đúng vai nhưng sai quan hệ chăm sóc và sai mục đích',
      'nhật ký chỉ ghi sửa đổi mà không ghi lượt xem',
      'truy cập khẩn cấp và hồ sơ nhạy cảm không có cơ chế riêng',
      'quyền không bao giờ thu hồi',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đối chiếu NHS và Epic về vai trò, phá kính có lý do và kiểm toán sau truy cập', () => {
    for (const s of [
      'NHS England Digital',
      'kiểm soát phá kính khẩn cấp',
      'chọn hoặc nhập lý do truy cập',
      'Epic',
      'hồ sơ hạn chế',
      'mã lý do',
      'kiểm toán các sự kiện phá kính',
      'chưa xác minh được từ nguồn gốc của Epic',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Oracle Health, MEDITECH, TrakCare ghi rõ chưa xác minh gốc theo phạm vi', () => {
    for (const s of [
      'Oracle Health',
      'MEDITECH',
      'InterSystems TrakCare',
      'quan hệ người bệnh với đội chăm sóc',
      'độ sâu nhật ký phải hỏi theo đúng phiên bản triển khai',
      'chưa xác minh gốc ở TrakCare',
      'kiểm toán sự kiện ứng dụng phải được định nghĩa trước',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, Viettel, FPT: phiếu yêu cầu và truy vết, chưa thấy bằng chứng gốc tương đương', () => {
    for (const s of [
      'VNPT HIS',
      'Viettel HIS',
      'FPT.eHospital',
      'cấp quyền truy cập hồ sơ theo phiếu yêu cầu đã tạo',
      'truy vết truy cập hồ sơ',
      'không phải VNPT HIS, nên không suy diễn',
      'chưa thấy bằng chứng công khai kiểm chứng được ở VNPT HIS và Viettel HIS',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: bí mật hồ sơ, phân tầng Điều 69, bảo mật, ghi vết và dữ liệu nhạy cảm', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh năm 2023, Điều 10, Điều 12 và Điều 69',
      'được giữ bí mật thông tin trong hồ sơ bệnh án',
      'Thông tư 13/2025/TT-BYT',
      'giải pháp bảo mật thông tin',
      'Công văn 365/TTYQG-GPQLCL',
      'ghi vết tất cả các giao dịch và tương tác của người dùng',
      'Nghị định 13/2023/NĐ-CP',
      'dữ liệu cá nhân nhạy cảm',
      'chưa xác minh văn bản gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 nhật ký lượt xem, quan hệ chăm sóc, phá kính, bất thường, thu hồi, phiếu yêu cầu', () => {
    for (const s of [
      'Nhật ký kiểm toán ghi cả lượt xem, không sửa được',
      'Quyền theo vai trò cộng quan hệ chăm sóc hoặc nhiệm vụ kiểm tra',
      'Phá kính khẩn cấp có lý do và rà soát sau',
      'Hàng đợi rà soát truy cập bất thường',
      'Tách quyền xem, sửa, ký, in, xuất, chia sẻ và thu hồi theo vòng đời nhân sự',
      'Phiếu yêu cầu khai thác hồ sơ đã lưu trữ',
      '0 tài khoản dùng chung còn hoạt động',
      '0 sự kiện phá kính không có hạn hết quyền',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 giải trình, che định danh, dấu vết xuất, cảnh báo; P2 hành vi và liên thông', () => {
    for (const s of [
      'Giải trình truy cập khi có khiếu nại hoặc thanh tra',
      'Che dữ liệu nhạy cảm theo mục đích',
      'Dấu vết trên bản in và bản xuất',
      'Cảnh báo gần thời gian thực cho sự kiện rủi ro cao',
      'Phân tích hành vi truy cập để gợi ý rà soát',
      'Liên thông nhật ký sang hệ thống giám sát an ninh của bệnh viện',
      'không tự kết luận vi phạm và không tự khóa tài khoản',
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
    expect(doc).toContain('phá kính');
    expect(doc.length).toBeGreaterThan(8000);
  });
});
