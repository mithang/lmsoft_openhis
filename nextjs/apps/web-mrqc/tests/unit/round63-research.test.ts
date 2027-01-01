import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round63-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 63 nghiên cứu chất lượng hồ sơ tâm thần web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`f4edab96b`');
    expect(doc).toContain('`dot-mrqc-r63-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 63/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('chưa có vòng riêng cho hồ sơ tâm thần');
    expect(doc).toContain('tim mạch can thiệp và đặt stent đã làm ở vòng đó');
    expect(doc).toContain('không đo bằng số phiếu sàng lọc đã ký');
  });

  it('neo hiện trạng: nguy cơ, pháp lý, cưỡng chế, thuốc, an toàn, bàn giao, kết cục', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ tâm thần',
      'chưa có kiểm tra sàng lọc và đánh giá nguy cơ gồm công cụ sàng lọc tự sát',
      'chưa có kiểm tra tình trạng pháp lý nhập viện gồm tự nguyện hay bắt buộc chữa bệnh',
      'chưa có kiểm tra biện pháp hạn chế gồm giảm kích động bằng lời nói',
      'chưa có kiểm tra điều trị gồm chẩn đoán và khám trạng thái tâm thần',
      'chưa có kiểm tra kế hoạch an toàn và ra viện gồm dấu hiệu cảnh báo',
      'chưa có kiểm tra bàn giao gồm bàn giao cấp cứu sang tâm thần',
      'chưa có kiểm tra kết cục gồm tự sát và tự hại trong viện và sau ra viện',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('Epic và Columbia: C-SSRS, kế hoạch an toàn, nguy cơ hiển thị cho đội tiếp theo', () => {
    for (const s of [
      'thang Columbia C-SSRS với phiên bản riêng cho chăm sóc ban đầu, cấp cứu và nội trú',
      'kế hoạch an toàn Stanley–Brown lập cùng người bệnh',
      'sàng lọc dương tính mà không có đánh giá nguy cơ, mức quan sát, kế hoạch an toàn',
      'tuân thủ quy trình chuẩn hóa đạt chín mươi bảy phẩy bảy phần trăm',
      'nguy cơ cao phải hiển thị cho đội điều trị tiếp theo',
    ]) expect(doc).toContain(s);
  });

  it('Joint Commission và CMS: cưỡng chế cuối cùng, y lệnh có thời hạn, HBIPS', () => {
    for (const s of [
      'yêu cầu cố định và cách ly sửa đổi cho tổ chức chăm sóc sức khỏe hành vi hiệu lực từ ngày 01 tháng 01 năm 2025',
      'chỉ khi hành vi gây nguy hiểm cận kề cho bản thân hoặc người khác',
      'giới hạn bốn giờ người lớn, hai giờ tuổi chín tới mười bảy và một giờ dưới chín tuổi',
      'đánh giá trực tiếp trong một giờ kể từ khi bắt đầu',
      'HBIPS-2 giờ cố định thể chất và HBIPS-3 giờ cách ly tính trên một nghìn giờ người bệnh',
      'không bao giờ là y lệnh thường trực hoặc khi cần',
    ]) expect(doc).toContain(s);
  });

  it('NHS Mental Health Act: giấy tờ pháp lý, kiểm tra, ghi chép cùng thời điểm', () => {
    for (const s of [
      'giấy tờ giữ người là văn bản pháp lý',
      'giữ người trái luật và xâm phạm quyền con người',
      'sáu mươi mốt phần trăm ghi chép trên hệ thống điện tử SystmOne chậm hơn một ngày',
      'chỉ hai mươi hai phần trăm có thư gửi bác sĩ gia đình',
      'mỗi bác sĩ ghi ý kiến độc lập của mình',
    ]) expect(doc).toContain(s);
  });

  it('hãng quốc tế: Oracle Health, MEDITECH, TrakCare Mental Health Administration', () => {
    for (const s of [
      'thư viện hơn hai trăm tới ba trăm công cụ sàng lọc và đánh giá sức khỏe hành vi',
      'sàng lọc tự sát dương tính phải sinh việc theo dõi',
      'phân hệ Mental Health Administration ghi, theo dõi, quản lý và lưu lịch sử tình trạng pháp lý',
      'không chấm rời từng phiếu',
      'không phải bằng chứng độc lập về tính năng',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: bắt buộc chữa bệnh, Nghị định 257/2026, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh năm 2023 quy định bắt buộc chữa bệnh',
      'người trầm cảm có ý tưởng tự sát và người bệnh tâm thần ở trạng thái kích động gây nguy hại',
      'Nghị định 257/2026/NĐ-CP ngày 30 tháng 6 năm 2026',
      'chưa xác minh gốc từng điều của Luật Khám bệnh, chữa bệnh năm 2023',
      'Không trình bày điều khoản, điều kiện bắt buộc chữa bệnh',
      'như quy định pháp luật đã xác minh',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT, chưa chi tiết chuyên sâu tâm thần', () => {
    for (const s of [
      'VNPT công bố VNPT EMR hỗ trợ lập, cập nhật, xem, ký và lưu trữ hồ sơ bệnh án',
      'Viettel công bố EMR tích hợp dữ liệu và nghiệp vụ HIS',
      'FPT công bố FPT.EMR triển khai tại hơn bảy mươi bệnh viện',
      'sàng lọc tự sát C-SSRS, đánh giá nguy cơ và mức quan sát',
      'công bố tiếp thị của hãng, chưa phải bằng chứng độc lập',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: chuỗi, lập luận nguy cơ, pháp lý, cưỡng chế, thuốc, an toàn, bàn giao', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'senior tự phê duyệt 9 quyết định',
      'Chuỗi hồ sơ tâm thần là đơn vị chấm, không phải phiếu sàng lọc',
      'Mức nguy cơ phải có lập luận, không chỉ nhãn',
      'Tình trạng pháp lý là giấy tờ có người kiểm tra và hạn xem xét',
      'Cưỡng chế là biện pháp cuối cùng có y lệnh và trao đổi sau sự cố',
      'An toàn thuốc hướng thần chấm theo theo dõi, không chỉ đơn thuốc',
      'Kế hoạch an toàn lập cùng người bệnh, không phải tờ rơi',
      'Ra viện khép kín trong bảy ngày',
      'Bàn giao chưa có người nhận là chưa bàn giao',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không điều hành khoa và không quyết định thay lâm sàng',
    ]) expect(doc).toContain(s);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chuỗi hồ sơ tâm thần theo người bệnh',
      'Sàng lọc và đánh giá nguy cơ truy vết được',
      'Tình trạng pháp lý và quyền người bệnh',
      'Biện pháp hạn chế ít nhất và cưỡng chế',
      'Điều trị thuốc và theo dõi an toàn',
      'Kế hoạch an toàn và ra viện khép kín',
      'Bàn giao có người nhận',
      'Kết cục người bệnh và đơn vị',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A2]','[A4]','[A6]','[B3]','[B7]','[C1]','[C5]','[C8]','[C9]','[C10]','[C11]','[C12]','[C13]','[C14]','[C15]','[C16]','[C17]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ tâm thần');
    expect(doc.length).toBeGreaterThan(12000);
  });
});
