import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round66-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 66 nghiên cứu chất lượng hồ sơ kiểm soát nhiễm khuẩn và giám sát nhiễm khuẩn bệnh viện web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`6e37f4635`');
    expect(doc).toContain('`dot-mrqc-r66-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 66/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('chưa có vòng riêng cho kiểm soát nhiễm khuẩn và giám sát nhiễm khuẩn bệnh viện');
    expect(doc).toContain('không đo bằng số phiếu giám sát đã nộp hay tỷ lệ nhiễm khuẩn thấp trên báo cáo');
  });

  it('neo hiện trạng: định nghĩa ca, mẫu số, thiết bị, vết mổ, vệ sinh tay, cách ly, cụm ca', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ kiểm soát nhiễm khuẩn và giám sát nhiễm khuẩn bệnh viện',
      'chưa có kiểm tra định nghĩa và phân loại ca bệnh gồm ngày sự kiện, cửa sổ nhiễm khuẩn',
      'chưa có kiểm tra mẫu số phơi nhiễm gồm ngày người bệnh, ngày đường truyền tĩnh mạch trung tâm, ngày thông tiểu, ngày thở máy',
      'chưa có kiểm tra nhiễm khuẩn huyết liên quan đường truyền trung tâm gồm chỉ định và vị trí đặt',
      'chưa có kiểm tra nhiễm khuẩn tiết niệu liên quan thông tiểu gồm chỉ định đặt và chỉ định tiếp tục từng ngày',
      'chưa có kiểm tra biến cố liên quan thở máy và viêm phổi bệnh viện gồm ngày đặt nội khí quản và rút ống',
      'chưa có kiểm tra nhiễm khuẩn vết mổ gồm loại phẫu thuật và mẫu số ca mổ',
      'chưa có kiểm tra vệ sinh tay và tuân thủ thực hành gồm năm thời điểm, số cơ hội và số hành động',
      'chưa có kiểm tra cách ly và vi khuẩn đa kháng gồm tác nhân cảnh báo như tụ cầu vàng kháng methicillin',
      'chưa có kiểm tra cụm ca, dịch và phản hồi gồm ngưỡng cảnh báo theo khoa và tác nhân',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('CDC NHSN: tử số, mẫu số ngày thiết bị, giới hạn tự động hóa, kiểm định nhà cung cấp', () => {
    for (const s of [
      'sự kiện xác định bằng xét nghiệm dùng ngày người bệnh làm mẫu số',
      'nhiễm khuẩn tiết niệu liên quan thông tiểu, nhiễm khuẩn huyết liên quan đường truyền trung tâm và nhiễm khuẩn vết mổ chỉ tự động hóa một phần',
      'cửa sổ nhiễm khuẩn bảy ngày gồm ba ngày trước, ngày xét nghiệm chẩn đoán đầu tiên và ba ngày sau',
      'tỷ lệ theo ngày thiết bị tính bằng số biến cố trên số ngày thiết bị nhân một nghìn',
      'Epic Bugsy Infection Control và các dòng MEDITECH gồm Expanse đạt kiểm định',
      'Thiếu dữ liệu thiết bị không được tính là không phơi nhiễm, và không cấy không được tính là không nhiễm khuẩn',
    ]) expect(doc).toContain(s);
  });

  it('Epic Bugsy, Oracle Health, MEDITECH, TrakCare: danh sách việc và xác nhận của con người', () => {
    for (const s of [
      'Bugsy là mô đun kiểm soát nhiễm khuẩn và giám sát của Epic',
      'nhân viên phòng ngừa nhiễm khuẩn rà soát cảnh báo, xác nhận hoặc bác bỏ biến cố',
      'Oracle Health công bố giải pháp Infection Control cung cấp danh sách việc',
      'Epic Bugsy, Oracle Health Infection Control và MEDITECH Expanse Surveillance',
      'InterSystems TrakCare, TrakCare là hệ thống thông tin bệnh viện hợp nhất',
      'không phải bằng chứng độc lập về độ chính xác phân loại ca',
    ]) expect(doc).toContain(s);
  });

  it('NHS và UKHSA: giám sát bắt buộc vết mổ, quản trị và phân loại khởi phát', () => {
    for (const s of [
      'giám sát bắt buộc nhiễm khuẩn vết mổ ở bốn nhóm chỉnh hình gồm thay khớp háng, thay khớp gối',
      'giám sát tự nguyện ở mười ba nhóm thủ thuật phẫu thuật khác',
      'chương trình giám sát bắt buộc quốc gia bao phủ nhiễm khuẩn Clostridioides difficile',
      'phân loại khởi phát theo ngày lịch viết sẵn thay vì cảm tính của người ghi phiếu',
    ]) expect(doc).toContain(s);
  });

  it('gói can thiệp toàn bộ hoặc không, vệ sinh tay năm thời điểm', () => {
    for (const s of [
      'nguyên tắc đo là toàn bộ hoặc không, người bệnh nhận bốn trong năm yếu tố không được tính tuân thủ',
      'hàng rào vô khuẩn tối đa, sát khuẩn da bằng chlorhexidine, chọn vị trí tối ưu tránh tĩnh mạch đùi ở người lớn',
      'mục tiêu tuân thủ gói chín mươi lăm phần trăm được khuyến cáo là thực hành tốt',
      'vệ sinh tay ở năm thời điểm gồm trước khi chạm người bệnh, trước thủ thuật sạch, sau phơi nhiễm dịch cơ thể',
      'một tỷ lệ chung cuối tháng không có mẫu số cơ hội theo khoa, nghề và thời điểm là con số không kiểm chứng được',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Thông tư 16/2018, Quyết định 3916 và 3892, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Thông tư 16/2018/TT-BYT ngày 20 tháng 7 năm 2018',
      'giám sát nhiễm khuẩn bệnh viện là quá trình thu thập, phân tích, diễn giải dữ liệu nhiễm khuẩn bệnh viện một cách hệ thống và liên tục',
      'Quyết định 3916/QĐ-BYT ngày 28 tháng 8 năm 2017',
      'nhiễm khuẩn xảy ra sau nhập viện bốn mươi tám giờ thường được coi là nhiễm khuẩn bệnh viện',
      'Quyết định 3892/QĐ-BYT ngày 14 tháng 12 năm 2026',
      'chưa xác minh gốc từng điều của Thông tư 16/2018/TT-BYT',
      'Không trình bày điều khoản, định nghĩa ca bệnh, ngưỡng tỷ lệ, thời gian theo dõi vết mổ hay nghĩa vụ báo cáo nào như quy định pháp luật đã xác minh',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: HiTechCloud, FPT, VNPT, Viettel và khoảng trống chuyên sâu', () => {
    for (const s of [
      'HiTechCloud công bố mô đun Infection Control giám sát và kiểm soát nhiễm khuẩn bệnh viện',
      'theo dõi người bệnh có đường truyền tĩnh mạch trung tâm, thông tiểu, thở máy và phẫu thuật để tính ngày thiết bị',
      'FPT.eHospital 2.0 là hệ thống quản lý bệnh viện thông minh',
      'VNPT HIS là giải pháp quản lý bệnh viện do VNPT phát triển',
      'Viettel HIS do Viettel phát triển hỗ trợ đăng ký khám, điều trị, cấp phát thuốc, thanh toán và bảo hiểm y tế',
      'công bố tiếp thị của hãng và bài tổng hợp, chưa phải bằng chứng độc lập',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: chuỗi phơi nhiễm, định nghĩa có phiên bản, mẫu số, gói, vệ sinh tay, cách ly, vết mổ, cụm ca', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'senior tự phê duyệt 9 quyết định',
      'Chuỗi phơi nhiễm tới xác nhận ca là đơn vị chấm, không phải phiếu giám sát',
      'Định nghĩa ca bệnh phải có phiên bản và người xác nhận',
      'Mẫu số ngày thiết bị quyết định tính công bằng của tỷ lệ',
      'Gói phòng ngừa chấm toàn bộ hoặc không kèm ngoại lệ có lý do',
      'Vệ sinh tay chấm theo cơ hội, thời điểm, khoa và nghề',
      'Cách ly và đa kháng phải đi theo người bệnh qua mọi lần chuyển',
      'Nhiễm khuẩn vết mổ phải theo dõi sau ra viện và công khai mất theo dõi',
      'Cụm ca là biến cố quản trị, không phải cộng dồn ca lẻ',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không điều hành kiểm soát nhiễm khuẩn và không quyết định thay lâm sàng',
    ]) expect(doc).toContain(s);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chuỗi giám sát nhiễm khuẩn theo ca ứng viên',
      'Định nghĩa và xác nhận ca bệnh',
      'Mẫu số ngày thiết bị và ngày người bệnh',
      'Gói phòng ngừa thiết bị và vết mổ',
      'Vệ sinh tay và tuân thủ thực hành',
      'Cách ly, vi khuẩn đa kháng và truy vết phơi nhiễm',
      'Nhiễm khuẩn vết mổ và theo dõi sau ra viện',
      'Cụm ca, dịch và điều tra',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[B3]','[B4]','[C5]','[C6]','[B7]','[C8]','[C9]','[A10]','[A11]','[B12]','[B13]','[B14]','[C15]','[C16]','[B17]','[C18]','[C19]','[C20]','[B21]','[C22]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ kiểm soát nhiễm khuẩn và giám sát nhiễm khuẩn bệnh viện');
    expect(doc.length).toBeGreaterThan(12000);
  });
});
