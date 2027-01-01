import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round61-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 61 nghiên cứu chất lượng hồ sơ lọc máu thận nhân tạo web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ đào sâu với vòng 46', () => {
    expect(doc).toContain('`6f60060a5`');
    expect(doc).toContain('`dot-mrqc-r61-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 61/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('lọc máu thận nhân tạo đã có vòng riêng là vòng 46');
    expect(doc).toContain('vòng 61 không trình bày chủ đề này như chủ đề chưa từng nghiên cứu');
    expect(doc).toContain('không đo bằng số buổi lọc đã ký hay số phiếu theo dõi đã điền đủ ô');
  });

  it('neo hiện trạng: chưa chỉ định, đường vào, Kt/V, HBV/HCV, biến chứng, bàn giao, kết cục', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ lọc máu thận nhân tạo đào sâu',
      'chưa có kiểm tra chỉ định gồm lý do khởi trị',
      'chưa có kiểm tra vòng đời đường vào mạch máu',
      'chưa có kiểm tra liều lọc Kt/V',
      'chưa có kiểm tra kiểm soát nhiễm khuẩn HBV và HCV',
      'chưa có kiểm tra biến chứng trong lọc',
      'chưa có kiểm tra bàn giao gồm bàn giao ca lọc',
      'chưa có kiểm tra kết cục gồm nhập viện và tái nhập viện',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('KDOQI và CMS: liều thực giao, ngưỡng theo lịch, bộ thước đo cân bằng', () => {
    for (const s of [
      'mục tiêu spKt/V một phẩy bốn cho mỗi buổi lọc ba lần mỗi tuần',
      'liều thực giao tối thiểu một phẩy hai',
      'Kt/V chuẩn mục tiêu hai phẩy ba thể tích mỗi tuần và tối thiểu hai phẩy một',
      'spKt/V một phẩy hai là sàn tối thiểu chứ không phải mục tiêu vận hành',
      'chín thước đo lâm sàng và năm thước đo báo cáo',
      'tỷ lệ catheter dài hạn từ chín mươi ngày trở lên',
      'không lấy số buổi lọc làm mẫu số cho mọi kết cục',
    ]) expect(doc).toContain(s);
  });

  it('NHS và sổ đăng ký thận: đường vào vòng đời, chất lượng dữ liệu, kết cục ba tháng', () => {
    for (const s of [
      'chương riêng về chất lượng dữ liệu',
      'liều kê theo phút mỗi buổi, liều thực tế buổi gần nhất, lưu lượng máu',
      'loại đường vào khi bắt đầu lọc và sau ba tháng',
      'kết cục đường vào sau ba tháng và một năm được báo cáo kém',
      'đường vào phải là một thực thể có vòng đời riêng gắn với người bệnh',
      'không được lặng lẽ loại khỏi mẫu số',
    ]) expect(doc).toContain(s);
  });

  it('HBV và HCV: hai logic riêng, cách ly HBsAg, sàng lọc định kỳ, chuyển dương tính', () => {
    for (const s of [
      'xét nghiệm HBV, HCV và HIV khi nhập đơn vị kể cả sau chuyển từ đơn vị khác',
      'người bệnh HBsAg, HBeAg hoặc HBV DNA dương tính lọc trong phòng riêng',
      'bộ ba xét nghiệm HBV gồm HBsAg, anti-HBs, anti-HBc toàn phần',
      'HCV xét nghiệm kháng thể hoặc RNA sáu tháng một lần kèm ALT hằng tháng',
      'cách ly tiếp tục khi HBsAg còn dương tính kể cả tải lượng vi rút không phát hiện',
      'không phải văn bản gốc của CDC hay KDIGO',
      'Một kết quả chuyển dương tính mới không chỉ là kết quả xét nghiệm của một người bệnh mà là tín hiệu rà soát toàn đơn vị',
    ]) expect(doc).toContain(s);
  });

  it('biến chứng trong lọc: tụt huyết áp, cấp cứu hiếm, nguyên nhân gốc, mâu thuẫn nội tại', () => {
    for (const s of [
      'ảnh hưởng tới bốn mươi phần trăm số buổi tùy định nghĩa',
      'huyết áp tâm thu đáy dưới chín mươi milimét thủy ngân',
      'thuyên tắc khí tĩnh mạch, tan máu, tuột kim tĩnh mạch, chảy máu đường vào',
      'phân tích nguyên nhân gốc sau biến cố để phòng tái diễn',
      'Tụt huyết áp lặp lại là tín hiệu chỉnh đơn lọc',
      'là mâu thuẫn nội tại phải bị gắn cờ đối soát',
    ]) expect(doc).toContain(s);
  });

  it('hãng quốc tế: Epic Beans, Oracle, MEDITECH, TrakCare chưa phân hệ chuyên biệt', () => {
    for (const s of [
      'Epic công bố Beans Dialysis cung cấp công cụ cho trung tâm lọc máu',
      'phiếu theo dõi buổi lọc gồm cân nặng, siêu lọc, huyết áp trong lọc và sự kiện trong buổi',
      'Oracle Health Millennium mô tả tiếp nhận điều dưỡng lọc máu',
      'MEDITECH nêu hệ thống hỗ trợ ghi chép buổi lọc máu tại trung tâm',
      'chưa tìm thấy công bố phân hệ lọc máu chuyên biệt của TrakCare',
      'không chấm rời từng phiếu',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: quy trình lọc máu đăng lại, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'quy trình kỹ thuật lọc máu ngắt quãng cấp cứu nêu chỉ định gồm suy thận cấp',
      'ống thông hai nòng đặt theo phương pháp Seldinger',
      'chưa xác minh gốc từng điều và từng quy trình lọc máu của Bộ Y tế',
      'Không trình bày điều khoản, ngưỡng Kt/V, lịch xét nghiệm HBV và HCV',
      'như quy định pháp luật đã xác minh',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT, chưa chi tiết chuyên sâu lọc máu', () => {
    for (const s of [
      'VNPT công bố VNPT EMR hỗ trợ lập, cập nhật, xem, ký và lưu trữ hồ sơ bệnh án',
      'Viettel công bố EMR tích hợp dữ liệu và nghiệp vụ HIS',
      'FPT công bố FPT.EMR triển khai tại hơn bảy mươi bệnh viện',
      'phân tầng HBV và HCV với bố trí phòng máy cách ly',
      'công bố tiếp thị của hãng, chưa phải bằng chứng độc lập',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: chuỗi, chỉ định, đường vào, Kt/V, HBV/HCV, biến chứng, bàn giao', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'senior tự phê duyệt 9 quyết định',
      'Chuỗi lọc máu là đơn vị chấm, không phải phiếu buổi lọc',
      'Chỉ định phải có lý do và hạn rà soát',
      'Đường vào là thực thể có vòng đời',
      'Kt/V phải kiểm chứng được từ dữ liệu gốc',
      'HBV và HCV kiểm soát theo hai logic riêng',
      'Chuyển dương tính là sự cố của đơn vị, không chỉ của một người bệnh',
      'Biến chứng lặp lại phải đổi kế hoạch',
      'Bàn giao chưa có người nhận là chưa bàn giao',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không vận hành lọc máu và không quyết định thay lâm sàng',
    ]) expect(doc).toContain(s);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chuỗi lọc máu theo người bệnh và theo buổi',
      'Chỉ định và kế hoạch điều trị',
      'Vòng đời đường vào mạch máu',
      'Liều lọc Kt/V kiểm chứng được',
      'Kiểm soát nhiễm khuẩn HBV và HCV',
      'Biến chứng trong lọc và ngừng lọc sớm',
      'Bàn giao có người nhận',
      'Kết cục người bệnh và đơn vị',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[B5]','[B6]','[B7]','[B8]','[B9]','[C10]','[C11]','[C12]','[C13]','[C14]','[C15]','[C16]','[C17]','[C18]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ lọc máu thận nhân tạo đào sâu');
    expect(doc.length).toBeGreaterThan(12000);
  });
});
