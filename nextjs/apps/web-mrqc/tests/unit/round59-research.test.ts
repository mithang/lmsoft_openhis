import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round59-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 59 nghiên cứu chất lượng hồ sơ truyền máu chuyên sâu web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 39', () => {
    expect(doc).toContain('`529b468d1`');
    expect(doc).toContain('`dot-mrqc-r59-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 59/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('Vòng 59 không lặp lại vòng 39 mà đào sâu tám lớp');
    expect(doc).toContain('không đo bằng số phiếu truyền máu đã ký hay số đơn vị đã cấp phát');
  });

  it('neo hiện trạng: chưa chỉ định, máu chéo, đồng thuận, truy vết, phản ứng, sự cố, hoàn trả, kết cục', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ truyền máu chuyên sâu',
      'chưa có kiểm tra chất lượng chỉ định',
      'chưa có kiểm tra định nhóm và máu chéo',
      'chưa có kiểm tra đồng thuận truyền máu',
      'chưa có kiểm tra truy vết túi máu hai chiều',
      'chưa có kiểm tra giám sát phản ứng truyền máu',
      'chưa có kiểm tra báo cáo sự cố truyền máu',
      'chưa có kiểm tra hoàn trả và hủy chế phẩm',
      'chưa có kiểm tra khép kín kết cục',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('NICE NG24: ngưỡng hạn chế, mục tiêu, một đơn vị đánh giá lại', () => {
    for (const s of [
      'cân nhắc ngưỡng hemoglobin bảy mươi gam trên lít và mục tiêu hemoglobin bảy mươi tới chín mươi gam trên lít sau truyền',
      'cân nhắc truyền một đơn vị hồng cầu cho người lớn không chảy máu hoạt động, sau mỗi đơn vị đánh giá lại lâm sàng và kiểm tra hemoglobin',
      'Ngưỡng là điểm cân nhắc trong đánh giá lâm sàng, không phải lệnh tự động truyền khi chạm số',
      'truyền hai đơn vị mặc định cho người bệnh ổn định không chảy máu mà không đánh giá lại là tín hiệu chất lượng chỉ định kém',
    ]) expect(doc).toContain(s);
  });

  it('SaBTO: đồng thuận có nội dung, từ chối từng chế phẩm, thời hạn, khẩn cấp', () => {
    for (const s of [
      'đồng thuận có hiểu biết và hợp lệ phải lấy cho mọi người bệnh có thể, nhiều khả năng hoặc chắc chắn sẽ truyền máu',
      'hậu quả có thể của từ chối',
      'nếu đồng thuận một số chế phẩm mà không đồng thuận chế phẩm khác phải ghi cả trong hồ sơ lâm sàng và hồ sơ phòng xét nghiệm truyền máu',
      'thời hạn đồng thuận phải thảo luận và thống nhất với người bệnh',
      'đồng thuận truyền máu không phải một chữ ký chung lúc nhập viện',
    ]) expect(doc).toContain(s);
  });

  it('định nhóm, kháng thể, máu chéo điện tử: điều kiện tiên quyết từng đường cấp phát', () => {
    for (const s of [
      'máu chéo điện tử cần hai lần xác định nhóm ABO',
      'sàng lọc kháng thể hiện tại âm tính',
      'không có tiền sử kháng thể bất thường có ý nghĩa lâm sàng',
      'hệ thống phải buộc máu chéo huyết thanh',
      'lỗi máu nhầm ống, nguyên nhân hàng đầu của truyền không tương thích ABO',
      'cấp đúng nhóm ABO mà sai yêu cầu đặc biệt vẫn là truyền sai chế phẩm',
      'không phải văn bản chuẩn AABB gốc',
    ]) expect(doc).toContain(s);
  });

  it('truy vết hai chiều, truy ngược, phản ứng SHOT, sự cố tách nhóm', () => {
    for (const s of [
      'khả năng truy mỗi đơn vị máu hoặc chế phẩm từ người hiến tới đích cuối',
      'và từ đích cuối ngược về người hiến',
      'truy ngược có hai hướng: người hiến kích hoạt khi phát hiện nhiễm trùng sau hiến, người nhận kích hoạt khi người nhận mắc bệnh lây truyền',
      'loại phản ứng không được phân loại theo triệu chứng dẫn tới điều trị không trúng đích',
      'tỷ lệ báo cáo thấp bất thường ở khoa truyền nhiều là tín hiệu báo cáo thiếu chứ không tự động là an toàn hơn',
      'đơn vị không số phận cuối là khoảng trống truy xuất mức cao',
    ]) expect(doc).toContain(s);
  });

  it('hoàn trả, hủy, lãng phí và hãng quốc tế: nhập lại kho là quyết định an toàn', () => {
    for (const s of [
      'lãng phí hồng cầu giảm từ sáu phẩy bốn phần trăm xuống bốn phẩy bốn phần trăm',
      'giảm lãng phí bằng cách nới điều kiện nhập lại kho là đánh đổi không được phép',
      'Epic công bố giao diện thông báo trạng thái truyền máu gửi thông báo truyền máu tới hệ ngân hàng máu bên ngoài',
      'Oracle Health mô tả Blood Bank Transfusion là phần mềm độc lập theo dõi điện tử máu và chế phẩm máu từ tiếp nhận tới số phận cuối',
      'MEDITECH công bố Blood Bank tích hợp chặt thông tin người hiến, đơn vị, truyền máu và tiền sử người bệnh',
      'InterSystems công bố TrakCare Lab Enterprise có quản lý tồn kho chế phẩm máu',
      'không chấm rời từng phiếu',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Thông tư 26/2013/TT-BYT, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Thông tư 26/2013/TT-BYT hướng dẫn hoạt động truyền máu nêu thông tư hướng dẫn hoạt động chuyên môn, kỹ thuật truyền máu',
      'giám sát nguy cơ trong truyền máu, Hội đồng truyền máu tại cơ sở khám bệnh, chữa bệnh, lưu giữ hồ sơ và chế độ báo cáo',
      'chưa xác minh gốc từng điều của Thông tư 26/2013/TT-BYT',
      'Không trình bày điều khoản, ngưỡng hemoglobin, thời hạn hiệu lực mẫu, điều kiện nhập lại kho, hạn báo cáo hay thời hạn lưu hồ sơ nào như quy định pháp luật đã xác minh',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT và hãng chuyên sâu, chưa chi tiết chuyên sâu', () => {
    for (const s of [
      'VNPT công bố VNPT EMR hỗ trợ lập, cập nhật, xem, ký và lưu trữ hồ sơ bệnh án',
      'FPT công bố FPT.EMR triển khai tại hơn bảy mươi bệnh viện',
      'Viettel công bố EMR tích hợp dữ liệu và nghiệp vụ HIS',
      'mã vạch đơn vị máu theo ISBT 128, truy vết người hiến, đơn vị và người nhận',
      'công bố tiếp thị của hãng, chưa phải bằng chứng độc lập',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: chuỗi, ngưỡng, đường cấp phát, đồng thuận, truy vết, phản ứng, nhập lại kho, kết cục', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Chuỗi truyền máu là đơn vị chấm, không phải phiếu truyền máu',
      'Ngưỡng là điểm cân nhắc có lý do lệch, không phải lệnh tự động',
      'Đường cấp phát quyết định điều kiện tiên quyết',
      'Đồng thuận có nội dung, phạm vi và thời hạn, từ chối là thông tin an toàn',
      'Truy vết hai chiều phải vận hành được khi có biến cố, không chỉ tra cứu thường quy',
      'Phản ứng phải phân loại theo cơ chế và điều tra đúng cơ chế',
      'Nhập lại kho là quyết định an toàn, giảm lãng phí không nới điều kiện',
      'Kết cục khép kín theo từng đơn vị và đi theo người bệnh',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không cấp phát máu và không quyết định truyền thay lâm sàng',
    ]) expect(doc).toContain(s);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chuỗi truyền máu theo đợt và theo đơn vị',
      'Chất lượng chỉ định và ngưỡng',
      'Định nhóm, sàng lọc kháng thể và máu chéo',
      'Đồng thuận, từ chối và khẩn cấp',
      'Truy vết túi máu hai chiều và truy ngược',
      'Giám sát phản ứng truyền máu',
      'Báo cáo sự cố và khắc phục',
      'Hoàn trả, nhập lại kho và hủy chế phẩm',
      'Khép kín kết cục và bàn giao tiền sử truyền máu',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[B5]','[B6]','[B7]','[B8]','[C9]','[C10]','[C11]','[C12]','[C13]','[C14]','[C15]','[C16]','[C17]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ truyền máu');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
