import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round15-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 15 nghiên cứu chất lượng hồ sơ trước gửi giám định BHYT web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1 tới vòng 14', () => {
    expect(doc).toContain('`aa18e5ebc`');
    expect(doc).toContain('`dot-mrqc-r15-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 15 không lặp lại mười bốn chủ đề đó');
  });

  it('đặt vấn đề: Cổng từ chối, xuất toán, đối soát ba chiều, vòng phản hồi, chuẩn thay đổi', () => {
    for (const s of [
      'Hồ sơ bị Cổng từ chối tự động ngay khi tiếp nhận',
      'Xuất toán ở khâu giám định chuyên môn sau khi đã tiếp nhận',
      'Đối soát ba chiều không khớp',
      'Phản hồi từ chối/thu hồi không thành vòng khắc phục khép kín',
      'Danh mục và chuẩn dữ liệu thay đổi nhanh hơn hệ thống',
      'mọi từ chối/xuất toán/thu hồi đều quay lại thành quy tắc chặn lỗi',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quốc tế: tỷ lệ hồ sơ sạch lần đầu, tách trả lại trước thẩm định và từ chối sau thẩm định', () => {
    for (const s of [
      'tỷ lệ hồ sơ sạch lần đầu',
      'bị trả lại trước thẩm định (rejection',
      'bị từ chối sau thẩm định (denial',
      'không có cơ quan quản lý nào ban hành mốc chính thức',
      'kiểm tra trước gửi phải chạy cả ở đầu nguồn',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: kiểm tra trước hóa đơn, chưa xác minh gốc', () => {
    for (const s of [
      'Epic Resolute',
      'Oracle Health Revenue Cycle Management',
      'MEDITECH Expanse Revenue Cycle',
      'trước hóa đơn (pre-bill)',
      'TrakCare Revenue Cycle Management',
      'chưa xác minh gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, FPT, Viettel và lớp cổng liên thông ghi rõ giới hạn bằng chứng', () => {
    for (const s of [
      'VNPT HIS',
      'FPT eHospital',
      'Viettel HIS',
      'giảm thiểu tối đa tỷ lệ xuất toán bảo hiểm',
      'chưa thấy bằng chứng công khai',
      'kiểm tra trước gửi các trường bắt buộc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Luật 51/2024, NĐ188/2025 xác thực 01/01/2026, TT12/2026, chuỗi XML 130 tới 3556', () => {
    for (const s of [
      'Luật số 51/2024/QH15',
      'hiệu lực từ ngày 01/7/2025',
      'Nghị định 188/2025/NĐ-CP ngày 01/7/2025',
      'chậm nhất từ ngày 01/01/2026',
      'quỹ BHYT chỉ thanh toán đối với dữ liệu đã được xác thực điện tử',
      'Thông tư 12/2026/TT-BTC ngày 10/02/2026',
      'thời hạn 07 ngày làm việc',
      'thời hạn 03 ngày làm việc',
      'Quyết định 130/QĐ-BYT ngày 18/01/2023',
      'Quyết định 1931/QĐ-BYT ngày 29/6/2026',
      'Quyết định 3556/QĐ-BYT ngày 18/11/2026',
      'Quyết định 4210/QĐ-BYT ngày 20/9/2017 đã hết hiệu lực',
      'Quyết định 3618/QĐ-BHXH ngày 12/12/2022',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 kiểm tra trước gửi, đối soát ba chiều, sổ kết quả giám định, đóng vòng quy tắc', () => {
    for (const s of [
      'Bộ kiểm tra trước gửi mô phỏng Cổng và giám định tự động',
      'Đối soát ba chiều bệnh án — viện phí — dữ liệu XML trước gửi',
      'Sổ kết quả giám định và hàng đợi phản hồi theo thời hạn pháp lý',
      'Phân loại nguyên nhân gốc và đóng vòng thành quy tắc chặn lỗi',
      '100% gói gửi đi đã qua kiểm tra trước gửi',
      '0 gói gửi đi khi còn lỗi cấu trúc chưa xử lý',
      '0 khoản quá hạn 03 ngày làm việc chưa có phản hồi',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 điều kiện hưởng tại tiếp đón, phiên bản chuẩn; P2 chấm điểm nguy cơ, báo cáo minh bạch', () => {
    for (const s of [
      'Kiểm tra điều kiện hưởng và mức hưởng ngay tại tiếp đón, chỉ định',
      'Quản trị phiên bản chuẩn dữ liệu và danh mục dùng chung',
      'Chấm điểm nguy cơ xuất toán và phân luồng rà soát trước gửi',
      'Báo cáo minh bạch tài chính BHYT cho quản trị bệnh viện',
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
    expect(doc).toContain(
      'chất lượng hồ sơ bệnh án trước gửi giám định BHYT, đối soát dữ liệu thanh toán, kiểm tra trước gửi và vòng phản hồi từ chối/thu hồi',
    );
    expect(doc.length).toBeGreaterThan(8000);
  });
});
