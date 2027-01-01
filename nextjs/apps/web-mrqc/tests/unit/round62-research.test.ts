import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round62-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 62 nghiên cứu chất lượng hồ sơ đột quỵ cấp web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`c9d65633b`');
    expect(doc).toContain('`dot-mrqc-r62-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 62/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('chưa có vòng riêng cho hồ sơ đột quỵ cấp');
    expect(doc).toContain('không đo bằng số ca tiêu sợi huyết đã ký');
  });

  it('neo hiện trạng: mốc vàng, tái tưới máu, lấy huyết khối, đơn vị đột quỵ, dự phòng, bàn giao, kết cục', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ đột quỵ cấp',
      'chưa có kiểm tra mốc thời gian gồm thời điểm cuối cùng còn bình thường',
      'chưa có kiểm tra quyết định tái tưới máu gồm điểm NIHSS thành phần',
      'chưa có kiểm tra lấy huyết khối gồm tắc mạch lớn trên hình ảnh mạch',
      'chưa có kiểm tra chăm sóc đơn vị đột quỵ gồm vào đơn vị đột quỵ trong bốn giờ',
      'chưa có kiểm tra dự phòng thứ phát gồm thuốc kháng kết tập tiểu cầu',
      'chưa có kiểm tra bàn giao gồm bàn giao tiền viện và giữa cơ sở',
      'chưa có kiểm tra kết cục gồm xuất huyết nội sọ có triệu chứng',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('AHA GWTG: thước đo theo giai đoạn, cửa tới kim, tổng hợp và không lỗi', () => {
    for (const s of [
      'đến viện trong ba giờ rưỡi kể từ thời điểm cuối cùng còn bình thường và tiêu sợi huyết trong bốn giờ rưỡi',
      'thời gian từ đến viện tới bắt đầu tiêu sợi huyết tĩnh mạch trong sáu mươi phút',
      'sàng lọc nuốt trước ăn, uống và thuốc đường miệng',
      'thước đo tổng hợp và thước đo không lỗi',
      'không loại lặng lẽ ca khó khỏi mẫu số',
    ]) expect(doc).toContain(s);
  });

  it('SSNAP và NHS: bộ dữ liệu tối thiểu, mười lĩnh vực, kết cục sáu tháng', () => {
    for (const s of [
      'bốn mươi bốn chỉ số chính nhóm trong mười lĩnh vực',
      'chụp não trong một giờ, sàng lọc nuốt trong bốn giờ, vào đơn vị đột quỵ hoặc hồi sức trong bốn giờ',
      'kết cục tàn tật khi ra viện và sau sáu tháng',
      'không chỉ ca tiêu sợi huyết',
      'không được lặng lẽ loại khỏi mẫu số',
    ]) expect(doc).toContain(s);
  });

  it('kết cục và an toàn: định nghĩa xuất huyết, Rankin chín mươi ngày, mất theo dõi', () => {
    for (const s of [
      'định nghĩa NINDS cho sáu phẩy bốn phần trăm, ECASS2 cho ba phẩy tám phần trăm và mSITS-MOST sửa đổi cho một phẩy chín phần trăm',
      'xuất huyết nhu mô loại hai trên hình ảnh chụp hai mươi hai tới ba mươi sáu giờ',
      'phân bố Rankin sửa đổi đầy đủ từ không tới sáu gồm tử vong',
      'tỷ lệ mất theo dõi chín mươi ngày',
    ]) expect(doc).toContain(s);
  });

  it('hãng quốc tế: Epic, Oracle Health, MEDITECH, TrakCare chưa phân hệ chuyên biệt', () => {
    for (const s of [
      'NIHSS trong mười hai giờ kể từ đến viện',
      'Oracle Health lưu vào trường kết quả PowerForm',
      'MEDITECH Expanse ghi kết quả rời rạc vào phiếu đánh giá',
      'chưa tìm thấy công bố phân hệ đột quỵ chuyên biệt của TrakCare',
      'không chấm rời từng phiếu',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Quyết định 3312 thay 5331, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Quyết định 3312/QĐ-BYT ngày 05 tháng 11 năm 2024',
      'thay thế Quyết định 5331/QĐ-BYT ngày 23 tháng 12 năm 2020',
      'chưa xác minh gốc từng điều và từng chương của Quyết định 3312/QĐ-BYT',
      'Không trình bày điều khoản, cửa sổ tiêu sợi huyết, ngưỡng huyết áp',
      'như quy định pháp luật đã xác minh',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT, chưa chi tiết chuyên sâu đột quỵ', () => {
    for (const s of [
      'VNPT công bố VNPT EMR hỗ trợ lập, cập nhật, xem, ký và lưu trữ hồ sơ bệnh án',
      'Viettel công bố EMR tích hợp dữ liệu và nghiệp vụ HIS',
      'FPT công bố FPT.EMR triển khai tại hơn bảy mươi bệnh viện',
      'điểm NIHSS thành phần, kiểm tra chống chỉ định tiêu sợi huyết',
      'công bố tiếp thị của hãng, chưa phải bằng chứng độc lập',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: chuỗi, mốc chống ghi lùi, lý do không điều trị, NIHSS, định nghĩa, bàn giao', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'senior tự phê duyệt 9 quyết định',
      'Chuỗi đột quỵ là đơn vị chấm, không phải phiếu tiêu sợi huyết',
      'Mốc thời gian phải truy vết được và chống ghi lùi',
      'Không điều trị trong cửa sổ phải có lý do từng mục',
      'NIHSS ghi thành phần, không chỉ tổng điểm',
      'An toàn chấm theo một định nghĩa đã chọn',
      'Sàng lọc nuốt và đơn vị đột quỵ là thước đo bắt buộc',
      'Dự phòng thứ phát khép kín khi ra viện',
      'Bàn giao chưa có người nhận là chưa bàn giao',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không điều hành cấp cứu và không quyết định thay lâm sàng',
    ]) expect(doc).toContain(s);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chuỗi đột quỵ cấp theo người bệnh',
      'Mốc thời gian vàng truy vết được',
      'Quyết định tái tưới máu và chống chỉ định',
      'Lấy huyết khối và chuyển tuyến',
      'Đơn vị đột quỵ và phòng biến chứng',
      'Dự phòng thứ phát theo căn nguyên',
      'Bàn giao có người nhận',
      'Kết cục người bệnh và đơn vị',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[B5]','[B6]','[B7]','[B8]','[B9]','[C10]','[C11]','[C12]','[C13]','[C14]','[C15]','[C16]','[C17]','[C18]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ đột quỵ cấp');
    expect(doc.length).toBeGreaterThan(12000);
  });
});
