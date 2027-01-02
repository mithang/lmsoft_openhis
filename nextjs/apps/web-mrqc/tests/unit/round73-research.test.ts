import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round73-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 73 nghiên cứu chất lượng hồ sơ nhiễm khuẩn huyết web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`0dee7ba0d`');
    expect(doc).toContain('`dot-mrqc-r73-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 73/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('vòng 44 đã nghiên cứu hồ sơ hồi sức tích cực nói chung');
    expect(doc).toContain('chưa vòng nào lấy chuỗi nhiễm khuẩn huyết và sốc nhiễm khuẩn làm đối tượng kiểm tra độc lập');
    expect(doc).toContain('không đo bằng số cảnh báo nhiễm khuẩn huyết đã phát');
    expect(doc).toContain('giờ không là điểm yếu nhất của mọi chỉ số theo thời gian');
    expect(doc).toContain('điểm dự đoán không phải chẩn đoán');
    expect(doc).toContain('tuân thủ gói tất cả hoặc không gì có thể thưởng cho ghi chép thay vì chăm sóc');
  });

  it('neo hiện trạng: giờ không, gói giờ đầu, huyết động, ổ nhiễm, kết cục', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ nhiễm khuẩn huyết đối soát chéo sáu nguồn',
      'chưa có kiểm tra quần thể và giờ không gồm mọi người bệnh nghi nhiễm khuẩn kèm rối loạn chức năng cơ quan',
      'chưa có kiểm tra gói giờ đầu gồm lactate đầu và lactate lặp lại khi tăng, cấy máu và cấy ổ nhiễm trước kháng sinh',
      'chưa có kiểm tra hồi sức huyết động gồm thể tích và loại dịch tinh thể theo cân nặng',
      'chưa có kiểm tra kiểm soát ổ nhiễm khuẩn gồm ổ nhiễm nghi ngờ và đã xác định',
      'chưa có kiểm tra hỗ trợ cơ quan và biến chứng gồm thở máy và hội chứng suy hô hấp cấp',
      'chưa có kiểm tra xem xét lại kháng sinh gồm kết quả cấy và kháng sinh đồ',
      'chưa có kiểm tra kết cục và bàn giao gồm tử vong tại hồi sức tích cực và tại bệnh viện',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: dự đoán, giám sát, NEWS2', () => {
    for (const s of [
      'mô hình tính điểm mỗi mười lăm phút nhưng diện tích dưới đường cong chỉ 0,63',
      'mô hình không nhận diện được 1.709 trong 2.552 người bệnh nhiễm khuẩn huyết, tức 67 phần trăm',
      'tại ngưỡng điểm từ 5 trở lên diện tích dưới đường cong 0,834',
      'St. John Sepsis Agent mô tả hệ thống giám sát do Cerner, nay là Oracle Health, phát triển',
      'ba trong bốn ca được phát hiện nhiều giờ trước khi bác sĩ đặt y lệnh',
      'hai thuật toán sàng lọc nhiễm khuẩn huyết người lớn dẫn xuất từ Surviving Sepsis Campaign',
      '100 phần trăm người bệnh nhiễm khuẩn huyết được mã hóa bởi bộ phận hồ sơ được giám sát điện tử tìm thấy',
      'chưa thấy InterSystems công bố mô đun dự đoán nhiễm khuẩn huyết riêng của TrakCare',
      'hoàn thành công cụ nhiễm khuẩn huyết và báo bác sĩ ngay',
    ]) expect(doc).toContain(s);
  });

  it('SSC, NICE, SEP-1: gói giờ đầu, phân tầng NEWS2, tất cả hoặc không gì', () => {
    for (const s of [
      'đo lactate và đo lại nếu lactate đầu trên 2 mmol/L, lấy cấy máu trước kháng sinh, cho kháng sinh phổ rộng',
      'bắt đầu truyền nhanh 30 mL/kg dịch tinh thể khi tụt huyết áp hoặc lactate từ 4 mmol/L trở lên',
      'duy trì huyết áp động mạch trung bình từ 65 mmHg trở lên',
      'người bệnh NEWS2 từ 7 trở lên kèm sàng lọc nhiễm khuẩn huyết dương tính kích hoạt gói chăm sóc nhiễm khuẩn huyết gồm kháng sinh tĩnh mạch trong một giờ',
      'khung phân tầng theo NEWS2 gồm 0, 1 tới 4, 5 tới 6 và từ 7 trở lên',
      'ba can thiệp đầu phải trong ba giờ từ khi trình diện nhiễm khuẩn huyết nặng, các can thiệp còn lại trong sáu giờ',
      'SEP-1 là chỉ số tất cả hoặc không gì, trượt bất kỳ thành phần nào là trượt toàn bộ',
      'luôn hiện mẫu số, loại trừ và tỷ lệ thiếu dữ liệu',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Quyết định 1904, Bạch Mai, đa trung tâm, chưa xác minh gốc', () => {
    for (const s of [
      'Quyết định 1904/QĐ-BYT ngày 30 tháng 5 năm 2014 ban hành tài liệu hướng dẫn quy trình kỹ thuật chuyên ngành Hồi sức, cấp cứu và chống độc gồm 232 quy trình kỹ thuật',
      'tỷ lệ tuân thủ gói giờ đầu là 57,3 phần trăm và không tuân thủ 42,7 phần trăm',
      'thấp nhất là kháng sinh giờ đầu 66,7 phần trăm',
      '40,1 phần trăm tử vong tại bệnh viện và 33,3 phần trăm tử vong tại hồi sức tích cực',
      'chưa xác minh gốc từng điều của Quyết định 1904/QĐ-BYT',
      'Không trình bày gói giờ đầu, mốc một giờ, ba giờ, sáu giờ, ngưỡng lactate',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: FPT hồ sơ điện tử, khoảng trống công bố chuỗi nhiễm khuẩn huyết', () => {
    for (const s of [
      'FPT.eHospital 2.0+ là hệ thống quản lý bệnh viện thông minh gồm mười hai nhóm phần mềm',
      'hỗ trợ quyết định lâm sàng',
      'chưa thấy hãng Việt Nam nào mô tả mô đun cảnh báo sớm nhiễm khuẩn huyết riêng',
      'chưa thấy hãng nào công bố lớp kiểm soát chất lượng hồ sơ nhiễm khuẩn huyết đối soát chéo',
      'công bố tiếp thị của hãng và danh mục thứ cấp, chưa phải bằng chứng độc lập',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: sáu nguồn, giờ không, cảnh báo, gói, ổ nhiễm', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'senior tự phê duyệt 9 quyết định',
      'Chuỗi nhiễm khuẩn huyết đối soát chéo sáu nguồn là đơn vị chấm, không phải phiếu gói giờ đầu',
      'Giờ không xác định theo quy tắc ghi rõ và hiện ba mốc giờ tiêu chí đầu tiên đủ, giờ nhận diện lâm sàng và giờ ghi chẩn đoán',
      'Cảnh báo và điểm dự đoán chỉ mở danh sách rà soát, không tự sinh chẩn đoán',
      'Gói giờ đầu chấm từng thành phần theo thứ tự và điều kiện, không chỉ chấm tất cả hoặc không gì',
      'Kháng sinh đầu tiên chấm theo thời điểm bắt đầu truyền thật, độ phủ ổ nhiễm và nguy cơ kháng thuốc',
      'Kiểm soát ổ nhiễm khuẩn là thành phần hạng nhất, không phải ghi chú phụ',
      'Xem xét lại kháng sinh khi có kết quả vi sinh là bắt buộc trong chuỗi',
      'MRQC chỉ kiểm tra và đối soát hồ sơ nhiễm khuẩn huyết, không kê đơn thay đội điều trị',
    ]) expect(doc).toContain(s);
    const decisions = doc.match(/^\d+\. /gm) ?? [];
    expect(decisions.length).toBeGreaterThanOrEqual(9);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng đối soát chuỗi nhiễm khuẩn huyết theo đợt điều trị',
      'Nhận diện và giờ không',
      'Gói giờ đầu',
      'Hồi sức huyết động',
      'Kiểm soát ổ nhiễm khuẩn',
      'Hỗ trợ cơ quan tại hồi sức tích cực',
      'Xem xét lại kháng sinh',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[B1]','[B2]','[B3]','[B4]','[B5]','[B6]','[A7]','[A8]','[A9]','[A10]','[A11]','[C12]','[C13]','[C14]','[C15]','[C16]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ nhiễm khuẩn huyết và sốc nhiễm khuẩn tại hồi sức tích cực');
    expect(doc.length).toBeGreaterThan(12000);
  });
});
