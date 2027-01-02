import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round75-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 75 nghiên cứu chất lượng hồ sơ quản lý kháng sinh web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và phần trùng vòng 64', () => {
    expect(doc).toContain('`62a153a86`');
    expect(doc).toContain('`dot-mrqc-r75-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 75/100');
    expect(doc).toContain('DCWriter loại trừ, không tính là đạt');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('Vòng 64 đã nghiên cứu kiểm soát chất lượng hồ sơ quản lý kháng sinh và dược lâm sàng nói chung');
    expect(doc).toContain('vòng này không trình bày lại như chủ đề mới và không nhân đôi tiêu chí của vòng 64');
    expect(doc).toContain('không đo bằng số phê duyệt đã ký');
    expect(doc).toContain('phê duyệt trước có thể làm chậm điều trị nếu thiết kế cứng');
    expect(doc).toContain('thời gian điều trị ghi trong viện không phải tổng thời gian');
  });

  it('neo hiện trạng: chỉ định, cấy, duyệt hạn chế, rà soát, dị ứng, thận, thời gian, bàn giao', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ quản lý kháng sinh đối soát chéo bảy nguồn',
      'chưa có kiểm tra chỉ định và cấy trước kháng sinh gồm ổ nhiễm và mức độ nặng',
      'chưa có kiểm tra duyệt kháng sinh hạn chế gồm danh mục thuốc cần ưu tiên quản lý của cơ sở',
      'chưa có kiểm tra rà soát 48–72 giờ gồm quyết định dừng, giảm bậc, chuyển tiêm sang uống',
      'chưa có kiểm tra dị ứng gồm thuốc gây phản ứng, biểu hiện và thời điểm, đánh giá lại nhãn dị ứng penicillin',
      'chưa có kiểm tra liều theo chức năng thận gồm creatinin và mức lọc tại thời điểm kê',
      'chưa có kiểm tra tổng thời gian điều trị gồm ngày đầu điều trị hiệu quả, ngày dừng dự kiến',
      'chưa có kiểm tra bàn giao kháng sinh gồm chỉ định, ngày bắt đầu và ngày dừng, kết quả cấy còn chờ',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare/NHS: Bugsy, Live AMS, bộ công cụ, Start Smart Then Focus', () => {
    for (const s of [
      'Bugsy gán điểm cho từng cảnh báo, điểm càng cao ưu tiên rà soát càng cao',
      'nếu chưa liên lạc được trong một giờ, dược cấp hai liều để không chậm điều trị',
      'phê duyệt của đội quản lý kháng sinh hoặc truyền nhiễm trong Epic theo cơ chế ký thứ hai',
      'bảng điều khiển Live AMS nhúng trong hệ thống quản lý thuốc điện tử từ tháng 10 năm 2017',
      'chỉ rà soát thuốc hạn chế sẽ bỏ sót thuốc không hạn chế dùng dài ngày',
      'bộ công cụ quản lý kháng sinh thiết kế bằng công nghệ Expanse, căn theo yếu tố cốt lõi chương trình quản lý kháng sinh bệnh viện của CDC',
      'chưa thấy công bố mô đun quản lý kháng sinh riêng của TrakCare',
      'tính phù hợp điều trị chung tăng từ 24,4 phần trăm trước can thiệp lên 83,3 phần trăm',
      'trong 48–72 giờ rà soát và ghi rõ một trong năm kết quả',
      'mọi kháng sinh tiêm rà soát trong 48 giờ từ liều đầu và hằng ngày sau đó',
    ]) expect(doc).toContain(s);
  });

  it('CDC, dị ứng, tổng thời gian: can thiệp ưu tiên, nhãn penicillin, thừa tại ra viện', () => {
    for (const s of [
      'xếp rà soát triển vọng kèm phản hồi, phê duyệt trước và hướng dẫn điều trị riêng của cơ sở là can thiệp ưu tiên',
      'yêu cầu ghi chỉ định cho đơn kháng sinh để tạo điều kiện cho rà soát triển vọng và tối ưu thời gian điều trị sau ra viện',
      'nhãn penicillin sai liên quan kết cục kém hơn và dùng kháng sinh phổ rộng nhiều hơn',
      '49 phần trăm đơn kháng sinh có thể xếp dùng thừa với thời gian điều trị quá dài là yếu tố chính',
      '67,8 phần trăm người bệnh nhận thời gian kháng sinh thừa cho viêm phổi với 93,2 phần trăm phần thừa đó kê tại ra viện',
      'lỗi thời gian là lệch khỏi thời gian dự kiến ngắn hơn hoặc dài hơn mà không ghi ý định hay lý do lâm sàng',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Quyết định 5631, danh mục ưu tiên, chưa xác minh gốc', () => {
    for (const s of [
      'Quyết định 5631/QĐ-BYT ngày 31 tháng 12 năm 2020 ban hành tài liệu Hướng dẫn thực hiện quản lý sử dụng kháng sinh trong bệnh viện, thay thế Quyết định 772/QĐ-BYT ngày 4 tháng 3 năm 2016',
      'danh mục kháng sinh cần ưu tiên quản lý xây dựng trên nguyên tắc gồm kháng sinh điều trị vi sinh vật kháng thuốc hoặc đa kháng',
      'phê duyệt trước khi dùng kháng sinh cần ưu tiên quản lý, giám sát kê đơn và phản hồi, can thiệp tại khoa lâm sàng như tối ưu liều, xuống thang và chuyển tiêm sang uống',
      'chưa xác minh gốc từng điều của Quyết định 5631/QĐ-BYT, Quyết định 1121/QĐ-TTg và Quyết định 3465/QĐ-BYT',
      'Không trình bày mốc rà soát 48–72 giờ, năm kết quả rà soát, chính sách dừng 5 tới 7 ngày hay tiêu chí chuyển tiêm sang uống của NHS như nghĩa vụ pháp lý Việt Nam',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: FPT, Viettel, khoảng trống duyệt hạn chế và bàn giao', () => {
    for (const s of [
      'bảy mô đun CDSS mức hai cảnh báo an toàn thuốc gồm tương tác thuốc, thuốc theo tuổi, thuốc theo bệnh nền, cảnh báo chức năng thận',
      'FPT.eHospital 50,1 phần trăm, Onemes 22,9 phần trăm, Medisoft 15,1 phần trăm và Viettel HIS 11,9 phần trăm',
      'chưa thấy hãng Việt Nam nào mô tả quy trình duyệt kháng sinh hạn chế điện tử có thời hạn phê duyệt và ngoại lệ liều cấp cứu',
      'chưa thấy hãng nào công bố lớp kiểm soát chất lượng đối soát phê duyệt với cấp phát, tổng thời gian điều trị xuyên ra viện và bàn giao kết quả cấy còn chờ',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: bảy nguồn, mẫu số mọi đợt, phê duyệt có thời hạn, bàn giao', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'senior tự phê duyệt 9 quyết định',
      'Chuỗi kháng sinh đối soát chéo bảy nguồn là đơn vị chấm, không phải đơn thuốc đơn lẻ',
      'Mẫu số gồm mọi đợt kháng sinh, phân tầng thuốc hạn chế và không hạn chế',
      'Duyệt kháng sinh hạn chế chấm như quy trình có thời hạn gồm người duyệt, phạm vi thuốc liều đường dùng, thời gian phê duyệt hết hạn',
      'Ngoại lệ liều đầu cấp cứu là thiết kế an toàn bắt buộc phải có',
      'Rà soát 48–72 giờ phải ra một quyết định có tên gồm dừng, giảm bậc, chuyển tiêm sang uống, đổi thuốc hoặc tiếp tục kèm lý do',
      'Nhãn dị ứng là đối tượng kiểm tra có trạng thái đánh giá lại, không phải trường văn bản tĩnh',
      'Liều theo chức năng thận chấm tại thời điểm kê và mỗi khi chức năng thận đổi ngưỡng',
      'Tổng thời gian điều trị tính xuyên qua ra viện bằng ngày trong viện cộng ngày kê ra viện so với ngày dừng dự kiến',
      'MRQC chỉ kiểm tra và đối soát hồ sơ kháng sinh, không kê đơn, không phê duyệt thay đội quản lý kháng sinh',
    ]) expect(doc).toContain(s);
    const decisions = doc.match(/^\d+\. /gm) ?? [];
    expect(decisions.length).toBeGreaterThanOrEqual(9);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng đối soát chuỗi kháng sinh theo đợt điều trị',
      'Chỉ định và cấy trước kháng sinh',
      'Duyệt kháng sinh hạn chế',
      'Rà soát 48–72 giờ',
      'Dị ứng và đánh giá lại nhãn',
      'Liều theo chức năng thận',
      'Tổng thời gian điều trị',
      'Bàn giao kháng sinh',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[A5]','[A6]','[A7]','[A8]','[A9]','[B1]','[B2]','[B3]','[B4]','[B5]','[B6]','[B7]','[B8]','[B9]','[C1]','[C2]','[C3]','[C4]','[C5]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ quản lý kháng sinh trong bệnh viện');
    expect(doc.length).toBeGreaterThan(12000);
  });
});
