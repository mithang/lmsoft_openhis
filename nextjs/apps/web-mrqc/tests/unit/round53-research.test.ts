import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round53-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 53 nghiên cứu chất lượng hồ sơ hiến ghép mô bộ phận cơ thể người web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-52', () => {
    expect(doc).toContain('`2885f269f`');
    expect(doc).toContain('`dot-mrqc-r53-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ hiến, lấy và ghép mô, bộ phận cơ thể người như một đối tượng chất lượng độc lập',
    );
    expect(doc).toContain('không đo bằng số ca ghép đã thực hiện hay số biên bản đã ký');
  });

  it('neo hiện trạng: chưa đồng thuận, chết não, sàng lọc, phân bổ, bảo quản, tương thích, theo dõi, ẩn danh', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ hiến, lấy và ghép mô, bộ phận cơ thể người',
      'chưa có kiểm tra đăng ký và đồng thuận hiến',
      'chưa có kiểm tra xác định chết não và chết tuần hoàn',
      'chưa có kiểm tra sàng lọc và đánh giá người hiến',
      'chưa có kiểm tra danh sách chờ và phân bổ',
      'chưa có kiểm tra lấy, bảo quản và vận chuyển',
      'chưa có kiểm tra tương thích và ca ghép',
      'chưa có kiểm tra theo dõi người hiến sống và người được ghép',
      'chưa có kiểm tra ẩn danh và phân quyền nhạy cảm',
      'chưa có kiểm tra biến cố bất lợi và truy vết ngược',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: đợt ghép là đơn vị, người hiến người nhận liên kết có kiểm soát', () => {
    for (const s of [
      'loại đợt chăm sóc có thể là ghép tạng',
      'Epic Phoenix tổ chức quanh cơ quan, người hiến, người nhận và trạng thái danh sách chờ',
      'Oracle Health Transplant',
      'không tìm thấy công bố công khai chính thức về phân hệ hiến–ghép chuyên biệt',
      'InterSystems công bố TrakCare là hồ sơ điện tử thống nhất',
      'điều dưỡng chuyên khoa hiến tạng',
      'không chấm rời từng biên bản',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('OPTN, UNOS, NHS, WHO: báo cáo theo sự kiện, kiểm toán người hiến tiềm năng, truy vết và ẩn danh', () => {
    for (const s of [
      'thành viên phải nộp dữ liệu qua biểu mẫu chuẩn hóa',
      'mỗi ca ghép phải theo dõi tới khi suy mảnh ghép',
      'sáu tháng, một năm và hằng năm sau ghép',
      'phải xác thực trong chín mươi ngày',
      'tám nhóm tiêu chí gồm đặc trưng người hiến và cơ quan',
      'mười lăm phần trăm gia đình người hiến tiềm năng không có ghi chép đã được tiếp cận',
      'truy vết và cảnh giác, biến cố và phản ứng bất lợi phải được báo cáo',
      'luôn bảo vệ ẩn danh cá nhân và riêng tư của người hiến và người nhận',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Luật 75/2006/QH11, tự nguyện, chết não, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Luật Hiến, lấy, ghép mô, bộ phận cơ thể người và hiến, lấy xác số 75/2006/QH11',
      'truyền máu và ghép tủy không thuộc phạm vi điều chỉnh của luật này',
      'cá nhân tự nguyện hiến khi còn sống hoặc sau khi chết',
      'người từ đủ mười tám tuổi trở lên',
      'chưa xác minh gốc từng điều của Luật 75/2006/QH11',
      'chưa xác minh tình trạng pháp lý hiện tại của nội dung sửa đổi',
      'Không trình bày nguyên tắc tự nguyện, độ tuổi, chết não, ưu tiên phân bổ hay nội dung sửa đổi nào như quy định pháp luật đã xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT có HIS EMR, chưa chi tiết chất lượng hồ sơ hiến ghép', () => {
    for (const s of [
      'VNPT công bố VNPT HIS',
      'Viettel công bố giải pháp bệnh án điện tử EMR',
      'FPT công bố FPT.eHospital 2.0+',
      'chưa công bố chi tiết kiểm soát chất lượng hồ sơ hiến–ghép',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: chuỗi là đơn vị chấm, đồng thuận, chết độc lập, phân bổ, kết cục mô, ẩn danh', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Chuỗi hiến–ghép là đơn vị chấm, không phải biên bản ghép',
      'Đồng thuận tự nguyện và không thương mại là cổng đầu tiên',
      'Xác định chết phải độc lập với lấy và ghép',
      'Phân bổ phải truy vết được và không tự ý thay đổi ưu tiên',
      'Mỗi mô và bộ phận đã lấy phải có kết cục',
      'Tương thích và sàng lọc là cổng trước ghép',
      'Theo dõi cả người hiến sống và người được ghép, không đóng bằng mất dấu',
      'Truy vết và ẩn danh phải cùng đúng',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không điều phối thay cơ quan có thẩm quyền',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chuỗi hiến–ghép',
      'Đăng ký, đồng thuận và chống thương mại hóa',
      'Xác định chết độc lập',
      'Sàng lọc người hiến và tương thích',
      'Danh sách chờ, lời mời và phân bổ truy vết',
      'Lấy, bảo quản, vận chuyển và kết cục từng mô, bộ phận',
      'Theo dõi người hiến sống và người được ghép',
      'Ẩn danh, phân quyền và truy vết ngược',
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
    for (const s of ['[C1]', '[C5]', '[A7]', '[A8]', '[A9]', '[B10]', '[A11]', '[B12]', '[C13]', '[C15]', '[C17]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ hiến, lấy và ghép mô, bộ phận cơ thể người');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
