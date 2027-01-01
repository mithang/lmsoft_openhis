import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round55-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 55 nghiên cứu chất lượng hồ sơ nhi khoa web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-54', () => {
    expect(doc).toContain('`ee9f5d128`');
    expect(doc).toContain('`dot-mrqc-r55-researchb`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('không đụng file kiểm kê S6');
    expect(doc).toContain('Chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ nhi khoa như một đối tượng chất lượng độc lập');
    expect(doc).toContain('không đo bằng số lượt khám nhi hay số phiếu đã ký');
  });

  it('neo hiện trạng: chưa giám hộ, cân đo, liều, tăng trưởng, tiêm chủng, PEWS, bảo vệ trẻ', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ nhi khoa',
      'chưa có kiểm tra định danh và giám hộ',
      'chưa có kiểm tra cân đo hiện tại',
      'chưa có kiểm tra liều thuốc theo cân nặng',
      'chưa có kiểm tra tăng trưởng và phát triển',
      'chưa có kiểm tra tiêm chủng',
      'chưa có kiểm tra cảnh báo sớm theo nhóm tuổi',
      'chưa có kiểm tra bảo vệ trẻ em',
      'chưa có kiểm tra ra viện, hẹn lại và chuyển tiếp',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('WHO tăng trưởng và liều theo cân nặng hiện tại, cảnh báo cân nặng cũ', () => {
    for (const s of [
      'chuẩn tăng trưởng trẻ em xây dựng từ nghiên cứu tham chiếu tăng trưởng đa trung tâm',
      'chiều dài hoặc chiều cao theo tuổi, cân nặng theo tuổi',
      'cửa sổ đạt sáu mốc vận động thô',
      'màn hình kê đơn phải tính liều từ cân nặng hiện tại, cảnh báo khi cân nặng trong hồ sơ đã cũ',
      'thể tích dung dịch uống theo đơn vị cha mẹ đo được',
    ]) expect(doc).toContain(s);
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: hồ sơ theo tuổi, tiêm chủng, khoảng trống chăm sóc', () => {
    for (const s of [
      'biểu đồ tăng trưởng CDC và WHO',
      'quản lý tiêm chủng toàn diện kết nối sổ đăng ký',
      'Oracle Health Data Intelligence',
      'một góc nhìn dọc duy nhất về lịch sử sức khỏe của mỗi trẻ',
      'tự động nhận diện khoảng trống chăm sóc',
      'MEDITECH Expanse',
      'logic liều theo cân nặng phụ thuộc cấu hình quy trình thuốc',
      'ghi chép lâm sàng chủ động cho cấp cứu, nhi khoa và nhập viện',
      'không chấm rời từng phiếu khám',
    ]) expect(doc).toContain(s);
  });

  it('NHS PEWS: năm nhóm tuổi, lo ngại người chăm sóc vượt yêu cầu điểm số', () => {
    for (const s of [
      'năm biểu đồ theo tuổi là không tới mười một tháng',
      'thời gian làm đầy mao mạch',
      'lo ngại của nhân viên và hoặc người chăm sóc cũng được ghi và phải vượt qua yêu cầu phải đạt một điểm số nhất định mới được leo thang',
      'dùng ngưỡng người lớn cho trẻ nhỏ là thiếu sót hệ thống',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Quyết định 1575, Thông tư 23/2017, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Quyết định 1575/QĐ-BYT năm 2023',
      'Hệ thống Quản lý thông tin tiêm chủng quốc gia',
      'Thông tư 23/2017/TT-BYT hướng dẫn lập hồ sơ theo dõi sức khỏe',
      'chưa xác minh gốc từng điều của Quyết định 1575/QĐ-BYT và Thông tư 23/2017/TT-BYT',
      'Không trình bày phiếu sàng lọc, độ tuổi, nội dung khám hay ngưỡng nào như quy định pháp luật đã xác minh',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT có HIS EMR, chưa chi tiết chất lượng hồ sơ nhi khoa', () => {
    for (const s of [
      'VNPT công bố VNPT EMR',
      'FPT công bố triển khai FPT.EMR',
      'không tìm thấy công bố chính thức mới riêng về hồ sơ nhi khoa',
      'chưa công bố chi tiết kiểm soát chất lượng hồ sơ nhi khoa',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: chuỗi theo tuổi, cân nặng hiện tại, tiêm chủng khép kín, bảo vệ trẻ', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Chuỗi theo tuổi là đơn vị chấm, không phải phiếu khám nhi',
      'Cân nặng hiện tại là dữ liệu an toàn, không phải trường hành chính',
      'Tăng trưởng và phát triển chấm bằng xu hướng và công cụ, không bằng một con số',
      'Tiêm chủng là vòng khép kín hai chiều',
      'PEWS đúng nhóm tuổi và lo ngại người chăm sóc có quyền leo thang',
      'Bảo vệ trẻ phải đi tới kế hoạch an toàn',
      'Giám hộ đồng ý và riêng tư vị thành niên là hai cổng riêng',
      'Ra viện và chuyển tiếp là sản phẩm có người nhận',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không khám và điều trị trẻ',
    ]) expect(doc).toContain(s);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chuỗi nhi khoa theo tuổi',
      'Định danh, tuổi và giám hộ',
      'Cân đo hiện tại và liều theo cân nặng',
      'Tăng trưởng và phát triển theo tuổi',
      'Tiêm chủng khép kín',
      'Cảnh báo sớm theo nhóm tuổi và lo ngại người chăm sóc',
      'Bảo vệ trẻ em tới kế hoạch an toàn',
      'Chuyển tiếp và chuyển tuyến',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[B2]','[C3]','[A4]','[C5]','[C6]','[A7]','[C8]','[C9]','[C10]','[C11]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ nhi khoa');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
