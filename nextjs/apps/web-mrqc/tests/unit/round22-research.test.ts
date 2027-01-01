import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round22-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 22 nghiên cứu quản trị dữ liệu mẫu/demo web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và khác biệt với hai mươi mốt vòng trước', () => {
    expect(doc).toContain('`5c118b244`');
    expect(doc).toContain('`dot-mrqc-r22-researchb`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 22 không lặp lại hai mươi mốt chủ đề đó');
  });

  it('neo hiện trạng: quy ước đánh dấu chưa thành ràng buộc, fallback tổ chức demo đã bị cấm', () => {
    for (const s of [
      'kiểm tra số dòng giả về không trước go-live',
      'quy ước vận hành',
      'chưa có sổ đăng ký dữ liệu giả',
      'thay vì tự rơi về tổ chức demo',
      'Chưa có cổng go-live tự động',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS: dữ liệu tổng hợp live là ngoại lệ, dải 999 và XXTESTPATIENT, gỡ sau kiểm tra', () => {
    for (const s of [
      'người bệnh tổng hợp phải bị gỡ khỏi hệ thống đích khi kiểm tra xong',
      'tài khoản người dùng kiểm tra bị cấm tuyệt đối trên live',
      'luôn bắt đầu bằng 999',
      'XXTESTPATIENT',
      'kiểm toán định kỳ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic và Oracle tách sandbox khỏi production, MEDITECH/TrakCare tách môi trường', () => {
    for (const s of [
      'mã ứng dụng non-production chỉ chạy trên máy chủ sandbox',
      'môi trường non-production của chính khách hàng là bước bắt buộc trước go-live',
      'MEDITECH',
      'tách biệt môi trường production và môi trường kiểm tra',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, Viettel, FPT hạng C, chưa công bố quản trị dữ liệu demo', () => {
    for (const s of [
      'VNPT giới thiệu hệ sinh thái y tế số và VNPT-HIS',
      'Viettel triển khai thử nghiệm hồ sơ sức khỏe điện tử',
      'FPT triển khai FPT.EMR cho hơn 70 bệnh viện',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: TT13/2025, Điều 69, dữ liệu nhạy cảm, chưa xác minh gốc', () => {
    for (const s of [
      'Thông tư 13/2025/TT-BYT ngày 06/6/2025, hiệu lực từ ngày 21/7/2025',
      'Điều 69: hồ sơ bệnh án giấy và điện tử có giá trị pháp lý như nhau',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
      'dữ liệu cá nhân nhạy cảm',
      'chưa xác minh gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: ba tầng dữ liệu, sổ đăng ký, đánh dấu ba lớp', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Phân loại dữ liệu thành ba tầng với số phận go-live khác nhau',
      'xóa sạch trước go-live, không giữ bất kỳ dòng nào',
      'Đánh dấu ba lớp chồng nhau, máy kiểm tra được, học mẫu NHS',
      'cột phân loại dữ liệu chuẩn hóa',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('cách ly luồng thật và cổng go-live tự động, giao diện tự khai dữ liệu giả', () => {
    for (const s of [
      'Cách ly kỹ thuật khỏi mọi luồng thật, đóng kín khi nghi ngờ',
      'không sinh hóa đơn hay hồ sơ thanh toán bảo hiểm y tế',
      'Dọn sạch trước production bằng cổng go-live tự động, không bằng trí nhớ',
      'Cổng không đạt thì không go-live, không có ngoại lệ miệng',
      'Giao diện phải tự khai dữ liệu giả',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 sổ đăng ký và cổng go-live, P1 cảnh báo production, P2 dữ liệu tổng hợp', () => {
    for (const s of [
      'Sổ đăng ký dữ liệu giả và phân loại ba tầng',
      'Cổng go-live tự động',
      'Nhãn dữ liệu mẫu trên giao diện, bản in và tệp xuất',
      'Cảnh báo dữ liệu giả trong production',
      'Sinh dữ liệu tổng hợp theo kịch bản kiểm soát chất lượng',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
    expect(doc).toContain('P1');
    expect(doc).toContain('P2');
    // mẫu 3, nguồn A/B/C, không CJK, Residual — gộp vào ca thứ 9 để guard đúng 9/9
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
      'quản trị dữ liệu mẫu và dữ liệu demo trong HIS, đánh dấu, cách ly, dọn sạch trước production',
    );
    expect(doc.length).toBeGreaterThan(9000);
  });
});
