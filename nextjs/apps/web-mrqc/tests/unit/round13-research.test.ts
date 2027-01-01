import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round13-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 13 nghiên cứu ký xác nhận điện tử và chữ ký số web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1 tới vòng 12', () => {
    expect(doc).toContain('`a1fc4d1b2`');
    expect(doc).toContain('`dot-mrqc-r13-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 13 không lặp lại mười hai chủ đề đó');
  });

  it('đặt vấn đề: ký thay, ký hàng loạt, đồng ký sai thẩm quyền, chứng thư, sửa sau ký', () => {
    for (const s of [
      'Ký thay, ký hộ và dùng chung chứng thư',
      'Ký hàng loạt không đọc nội dung',
      'Đồng ký sai thẩm quyền và ủy quyền miệng',
      'Chứng thư hết hạn, bị thu hồi hoặc người ký đã nghỉ việc',
      'Sửa nội dung sau khi ký mà chữ ký vẫn hiển thị hợp lệ',
      'chữ ký xác nhận điện tử phải xác định đúng người, gắn duy nhất với đúng phiên bản nội dung',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic và Oracle Health: người soạn nháp không ký, ghi rõ chưa xác minh gốc', () => {
    for (const s of ['Epic', 'Oracle Health', 'người ghi chép hỗ trợ (scribe) không bao giờ ký', 'Chưa xác minh gốc']) {
      expect(doc).toContain(s);
    }
  });

  it('MEDITECH, TrakCare và NHS: thiếu sót ký riêng, người chứng kiến, CIS2', () => {
    for (const s of [
      'MEDITECH Expanse',
      'thiếu sót "eSign"',
      'TrakCare',
      'người chứng kiến thứ hai phải phê duyệt',
      'NHS England Digital',
      'CIS2',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, FPT, Viettel ghi rõ giới hạn bằng chứng', () => {
    for (const s of [
      'VNPT EMR',
      'VNPT SmartCA',
      'FPT.eHospital/FPT.EMR',
      'FPT.eSign',
      'Viettel HIS/EMR',
      'chưa thấy bằng chứng công khai kiểm chứng được',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Luật KBCB Điều 69, TT13/2025 thay TT46, Luật GDĐT 2023 Điều 22-23', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15, Điều 69',
      'Thông tư 13/2025/TT-BYT',
      'thay thế Thông tư 46/2018/TT-BYT',
      'Luật Giao dịch điện tử số 20/2023/QH15',
      'Điều 23 quy định chữ ký điện tử chuyên dùng bảo đảm an toàn hoặc chữ ký số có giá trị pháp lý tương đương',
      'không bắt buộc mọi xác nhận đều là chữ ký số công cộng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 sổ thẩm quyền, toàn vẹn, cấm ký thay, hàng đợi thiếu ký đo được', () => {
    for (const s of [
      'Sổ đăng ký thẩm quyền ký theo loại biểu mẫu',
      'Kiểm tra toàn vẹn chữ ký khi kiểm tra hồ sơ',
      'Cấm ký thay và ký hàng loạt mù',
      'Hàng đợi thiếu ký và quá hạn ký',
      '100% loại biểu mẫu trong phạm vi kiểm tra có dòng cấu hình đã phê duyệt',
      '0 ca ký thay không ủy quyền được đóng thiếu sót',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 vòng đời chứng thư, kiểm chứng dài hạn; P2 hành vi ký, người bệnh ký', () => {
    for (const s of [
      'Quản trị vòng đời chứng thư và ủy quyền',
      'Bằng chứng kiểm chứng dài hạn',
      'Phân tích hành vi ký để cải tiến quy trình',
      'Trải nghiệm ký cho người bệnh/người đại diện',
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
    for (const s of ['[A1]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('quản trị ký xác nhận điện tử, chữ ký số, đồng ký, ủy quyền ký và giá trị pháp lý của hồ sơ bệnh án điện tử');
    expect(doc.length).toBeGreaterThan(8000);
  });
});
