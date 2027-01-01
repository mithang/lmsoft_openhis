import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round46-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 46 nghiên cứu chất lượng hồ sơ lọc máu web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-45', () => {
    expect(doc).toContain('`c9fc0211c`');
    expect(doc).toContain('`dot-mrqc-r46-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ lọc máu thận nhân tạo chu kỳ như một đối tượng chất lượng độc lập',
    );
    expect(doc).toContain('không đo bằng số buổi đã thanh toán');
  });

  it('neo hiện trạng: chưa buổi lọc, chưa đường vào, chưa liều lọc, chưa cách ly', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ lọc máu thận nhân tạo chu kỳ',
      'chưa có kiểm tra đường vào mạch máu',
      'chưa có kiểm tra liều lọc đạt được và kiểm soát dịch',
      'chưa có kiểm tra kiểm soát nhiễm khuẩn lọc máu',
      'chưa có kiểm tra biến chứng trong buổi lọc',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: phân hệ thận học và phiếu từng buổi', () => {
    for (const s of [
      'Epic công bố Beans là sản phẩm chuyên khoa thận học',
      'Beans Dialysis cung cấp công cụ cho trung tâm lọc máu',
      'phiếu theo dõi buổi lọc máu là cốt lõi',
      'MEDITECH cho thấy tài liệu lọc máu và quy trình y lệnh nằm trong nền hồ sơ điện tử chung',
      'Oracle Health cho thấy ghi chép thận học nằm trong hồ sơ lâm sàng chung',
      'TrakCare là hệ thống thông tin y tế hợp nhất',
      'Chỉ kết luận phần công khai cho thấy hướng sản phẩm',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS, sổ đăng ký thận, KDIGO, CDC: đường vào mỗi buổi, Kt/V, cách ly viêm gan', () => {
    for (const s of [
      'dành riêng một chương cho chất lượng dữ liệu',
      'loại đường vào mạch máu dùng tại mỗi buổi lọc máu',
      'Sổ đăng ký thận Vương quốc Anh thu thập và phân tích dữ liệu chuẩn hóa',
      'báo cáo bắt buộc mọi người bắt đầu lọc máu',
      'mục tiêu liều lọc Kt/V ít nhất 1,2',
      'Khuyến cáo kiểm soát nhiễm khuẩn của CDC cho người bệnh lọc máu mạn tính',
      'xét nghiệm viêm gan B hoặc C chuyển dương tính mới phải xử lý trong ngày',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Thông tư 13/2025, quy chế khoa lọc máu, chưa xác minh gốc', () => {
    for (const s of [
      'Thông tư số 13/2025/TT-BYT ngày 06 tháng 6 năm 2025 hướng dẫn triển khai hồ sơ bệnh án điện tử',
      'đầy đủ thông tin theo Chương X Thông tư số 32/2023/TT-BYT',
      'quy chế công tác khoa lọc máu thận nhân tạo',
      'định kỳ xét nghiệm HIV và viêm gan vi rút',
      'chưa xác minh gốc từng điều',
      'Không trình bày biểu mẫu, tần suất xét nghiệm, ngưỡng liều lọc hay quy định cách ly nào như quy định pháp luật đã xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT có nền HIS, chưa chi tiết chất lượng lọc máu', () => {
    for (const s of [
      'VNPT công bố VNPT HIS là hệ thống quản lý toàn diện',
      'FPT IS phát triển FPT.eHospital',
      'Viettel Solutions xây dựng Viettel-HIS',
      'chưa công bố chi tiết kiểm soát chất lượng hồ sơ lọc máu',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: buổi lọc là đơn vị chấm, đường vào bắt buộc, liều lọc đo được', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Buổi lọc máu và chuỗi buổi lọc theo người bệnh là hai đơn vị chấm',
      'Loại đường vào mạch máu dùng tại mỗi buổi là mục dữ liệu bắt buộc',
      'Liều lọc phải đo bằng chỉ số tính được từ dữ kiện ghi trong hồ sơ',
      'Tình trạng viêm gan B, viêm gan C và HIV quyết định khu vực, máy và ca lọc',
      'Biến chứng trong buổi phải khép kín tới kế hoạch buổi sau',
      'Tính đầy đủ quần thể người bệnh lọc máu là một phần của chất lượng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra buổi lọc máu',
      'Đối chiếu chỉ định buổi lọc với thực hiện',
      'Kiểm tra đường vào mạch máu theo buổi và theo thời gian',
      'Kiểm soát nhiễm khuẩn và cách ly viêm gan',
      'Liều lọc đạt được và kiểm soát dịch theo tháng',
      'Biến chứng trong buổi và khép kín xử trí',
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
    for (const s of ['[C1]', '[C3]', '[C4]', '[C5]', '[A6]', '[A10]', '[C12]', '[C16]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ lọc máu thận nhân tạo chu kỳ');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
