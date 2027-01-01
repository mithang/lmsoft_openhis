import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round64-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 64 nghiên cứu chất lượng hồ sơ kháng sinh và dược lâm sàng web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`51a830738`');
    expect(doc).toContain('`dot-mrqc-r64-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 64/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('chưa có vòng riêng cho quản lý kháng sinh và dược lâm sàng');
    expect(doc).toContain('không đo bằng số đơn đã ký');
  });

  it('neo hiện trạng: chỉ định, nuôi cấy, giảm bậc, liều thận, dị ứng, dự phòng, nồng độ, kháng thuốc', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ kháng sinh và dược lâm sàng',
      'chưa có kiểm tra chỉ định gồm ổ nhiễm và chẩn đoán nhiễm khuẩn',
      'chưa có kiểm tra nuôi cấy trước kháng sinh gồm loại bệnh phẩm',
      'chưa có kiểm tra xem xét lại và giảm bậc gồm mốc bốn mươi tám tới bảy mươi hai giờ',
      'chưa có kiểm tra liều theo chức năng thận gồm creatinin',
      'chưa có kiểm tra dị ứng và tương tác gồm thuốc gây dị ứng',
      'chưa có kiểm tra kháng sinh dự phòng phẫu thuật gồm phân loại phẫu thuật sạch, sạch nhiễm, nhiễm và bẩn',
      'chưa có kiểm tra theo dõi nồng độ thuốc gồm chỉ định đo vancomycin, aminoglycosid',
      'chưa có kiểm tra lượng dùng và kháng thuốc gồm ngày điều trị kháng sinh trên một nghìn ngày người bệnh',
      'chưa có kiểm tra can thiệp dược lâm sàng gồm loại can thiệp',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('Epic Bugsy và CDC: điểm ưu tiên, phê duyệt trước, rà soát triển vọng, ngày điều trị', () => {
    for (const s of [
      'phân hệ Bugsy Infection Control hỗ trợ giám sát kiểm soát nhiễm khuẩn',
      'gán điểm cho từng cảnh báo để ưu tiên rà soát',
      'bảy yếu tố cốt lõi là cam kết lãnh đạo, trách nhiệm giải trình, chuyên môn dược, hành động, theo dõi, báo cáo và giáo dục',
      'rà soát triển vọng kèm phản hồi, phê duyệt trước đối với kháng sinh chọn lọc',
      'lượng dùng đo bằng ngày điều trị hoặc liều xác định hằng ngày chuẩn hóa theo ngày người bệnh',
    ]) expect(doc).toContain(s);
  });

  it('Oracle Health và MEDITECH: danh sách giám sát, Live AMS, can thiệp có cấu trúc', () => {
    for (const s of [
      'Pharmacy Clinical Surveillance là danh sách việc theo quy tắc Discern Expert',
      'bảng điều khiển Live AMS hiển thị mọi người bệnh đang dùng kháng sinh kèm người kê đơn, chỉ định và ngày kê',
      'kiểm tra xung đột khi kê đơn, rà soát và cấp phát gồm dị ứng và phản ứng bất lợi duy trì qua các lượt khám',
      'mô đun can thiệp của dược sĩ với danh mục loại can thiệp có cấu trúc gồm chỉnh liều theo thận, chuyển tiêm sang uống',
      'không phải bằng chứng độc lập về tính năng',
    ]) expect(doc).toContain(s);
  });

  it('NHS, UKHSA và TrakCare: chuyển tiêm sang uống, kiểm toán dự phòng, liên kết chỉ định', () => {
    for (const s of [
      'cân nhắc chuyển trong vòng bốn mươi tám giờ kể từ liều tiêm đầu tiên',
      'bệnh phẩm phải gửi lý tưởng trước điều trị kinh nghiệm nhưng không trì hoãn kháng sinh khi đe dọa tính mạng',
      'chỉ ba mươi phần trăm kháng sinh dự phòng dừng trong hai mươi bốn giờ',
      'liên kết chẩn đoán và chỉ định ngay trong y lệnh',
      'không phải bằng chứng độc lập về tính năng quản lý kháng sinh chuyên sâu',
    ]) expect(doc).toContain(s);
  });

  it('dự phòng phẫu thuật và nồng độ thuốc: sáu mươi phút, nhắc lại liều, diện tích dưới đường cong', () => {
    for (const s of [
      'thuốc bắt đầu trong vòng sáu mươi phút trước rạch da, một trăm hai mươi phút với vancomycin và fluoroquinolon',
      'thời gian dự phòng cho mọi thủ thuật dưới hai mươi bốn giờ',
      'nhắc lại liều khi mất máu trên một nghìn năm trăm mililít',
      'mục tiêu diện tích dưới đường cong hai mươi bốn giờ trên nồng độ ức chế tối thiểu bốn trăm tới sáu trăm cho nhiễm MRSA nặng',
      'một kết quả nồng độ không kèm giờ liều, giờ truyền, giờ lấy mẫu',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Quyết định 5631, 5948, Nghị định 131, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Quyết định 5631/QĐ-BYT ngày 31 tháng 12 năm 2020',
      'thay thế Quyết định 772/QĐ-BYT ngày 04 tháng 3 năm 2016',
      'sáu nhiệm vụ cốt lõi của chương trình quản lý sử dụng kháng sinh',
      'Quyết định 5948/QĐ-BYT ngày 30 tháng 12 năm 2021',
      'sáu trăm ba mươi ba cặp tương tác chống chỉ định theo hoạt chất và sáu mươi tám cặp theo nhóm dược lý',
      'Nghị định 131/2020/NĐ-CP về tổ chức, hoạt động dược lâm sàng',
      'chưa xác minh gốc từng điều của Quyết định 5631/QĐ-BYT',
      'Không trình bày điều khoản, nhiệm vụ cốt lõi, cặp tương tác',
      'như quy định pháp luật đã xác minh',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: FPT, VNPT, Viettel, cảnh báo liều thận và mệt mỏi cảnh báo', () => {
    for (const s of [
      'FPT công bố hợp tác với Bệnh viện Đa khoa tỉnh Quảng Ninh',
      'bảy mô đun cảnh báo thuốc gồm tương tác thuốc với thuốc, thuốc với tuổi, thuốc với bệnh kèm, thuốc với chức năng thận',
      'ba trăm tám mươi ba trường hợp được cảnh báo tương tác từ tháng 5 năm 2022',
      'sáu nghìn lẻ sáu lượt cảnh báo liều trong sáu tháng cuối năm hai nghìn hai mươi hai',
      'tỷ lệ chấp thuận cảnh báo liều là ba mươi bốn phẩy một phần trăm',
      'Viettel công bố EMR tích hợp dữ liệu và nghiệp vụ HIS',
      'công bố tiếp thị của hãng và nghiên cứu đơn trung tâm, chưa phải bằng chứng độc lập',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: chuỗi đợt, chỉ định có cấu trúc, nuôi cấy, mốc quyết định, liều thận, dự phòng, nồng độ', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'senior tự phê duyệt 9 quyết định',
      'Chuỗi đợt kháng sinh là đơn vị chấm, không phải đơn thuốc',
      'Chỉ định và ngày bắt đầu là trường có cấu trúc bắt buộc',
      'Nuôi cấy trước liều đầu, nhưng không trì hoãn liều đầu khi đe dọa tính mạng',
      'Mốc bốn mươi tám tới bảy mươi hai giờ là hạn quyết định, không phải lời nhắc',
      'Liều chấm theo chức năng thận tại thời điểm dùng thuốc, không theo creatinin lúc nhập viện',
      'Tương tác chống chỉ định là cảnh báo cứng, bỏ qua phải có lý do và người chịu trách nhiệm',
      'Dự phòng phẫu thuật chấm bằng mốc thời gian và dừng đúng hạn',
      'Nồng độ thuốc chỉ có giá trị khi kèm thời gian và quyết định',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không điều hành khoa dược và không quyết định thay lâm sàng',
    ]) expect(doc).toContain(s);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chuỗi kháng sinh theo đợt điều trị',
      'Chỉ định và nuôi cấy trước kháng sinh',
      'Xem xét lại bốn mươi tám tới bảy mươi hai giờ và giảm bậc',
      'Liều theo chức năng thận, cân nặng, dị ứng và tương tác',
      'Kháng sinh dự phòng phẫu thuật theo mốc thời gian',
      'Theo dõi nồng độ thuốc và độc tính',
      'Can thiệp dược lâm sàng khép kín',
      'Lượng dùng, kháng thuốc và kết cục đơn vị',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[C1]','[A2]','[A3]','[B4]','[C5]','[C6]','[C7]','[B8]','[C9]','[C10]','[B11]','[B12]','[C13]','[B14]','[B15]','[C16]','[C17]','[C18]','[C19]','[C20]','[B21]','[C22]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ quản lý kháng sinh và dược lâm sàng');
    expect(doc.length).toBeGreaterThan(12000);
  });
});
