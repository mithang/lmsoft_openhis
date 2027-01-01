import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round56-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 56 nghiên cứu chất lượng hồ sơ bệnh truyền nhiễm web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-55', () => {
    expect(doc).toContain('`941e91657`');
    expect(doc).toContain('`dot-mrqc-r56-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('Chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ bệnh truyền nhiễm và báo cáo dịch tễ như một đối tượng chất lượng độc lập');
    expect(doc).toContain('không đo bằng số báo cáo đã gửi hay số phiếu đã ký');
  });

  it('neo hiện trạng: chưa phát hiện ca, xác nhận, cách ly, tiếp xúc, báo cáo, kết cục, bảo mật', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ bệnh truyền nhiễm và báo cáo dịch tễ',
      'chưa có kiểm tra phát hiện ca',
      'chưa có kiểm tra xét nghiệm xác nhận',
      'chưa có kiểm tra cách ly và phòng lây',
      'chưa có kiểm tra truy vết tiếp xúc',
      'chưa có kiểm tra báo cáo cơ quan y tế dự phòng',
      'chưa có kiểm tra khép kín kết cục',
      'chưa có kiểm tra bảo mật dữ liệu nhạy cảm',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('WHO và UKHSA: báo cáo khi nghi ngờ, không chờ xác nhận, tiếp xúc nguy cơ cao', () => {
    for (const s of [
      'mọi cơ sở phát hiện ca phải báo cáo',
      'điều trị ngay không chờ xác nhận phòng xét nghiệm',
      'ca xác nhận bằng phòng xét nghiệm hoặc bằng liên kết dịch tễ',
      'trong hai mươi bốn giờ với ca khẩn và ba ngày với ca thường quy, không chờ xác nhận phòng xét nghiệm',
      'đội bảo vệ sức khỏe dùng thông tin để quản lý ổ dịch, truy vết tiếp xúc',
    ]) expect(doc).toContain(s);
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare, CDC: kích hoạt, danh sách việc, báo cáo hai chiều', () => {
    for (const s of [
      'phối hợp trạng thái nhiễm khuẩn trên hồ sơ và ra y lệnh cách ly phù hợp',
      'Oracle công bố Electronic Case Reporting tự động hóa báo cáo tới cơ quan y tế công cộng',
      'Oracle cũng công bố Infection Control gồm danh sách việc người bệnh có thể nhiễm khuẩn bệnh viện, bệnh phải báo cáo',
      'MEDITECH công bố Surveillance phân tích dữ liệu thời gian thực',
      'chức năng sàng lọc vi rút corona mới cho TrakCare dùng hướng dẫn WHO',
      'dữ liệu trong hồ sơ tự kích hoạt báo cáo ca được kiểm tra và gửi tới cơ quan phù hợp',
      'không chấm rời từng biểu mẫu',
    ]) expect(doc).toContain(s);
  });

  it('bảo mật dữ liệu nhạy cảm: đầy đủ để điều tra, tối thiểu theo vai trò và mục đích', () => {
    for (const s of [
      'dữ liệu gửi cấp quốc gia qua hệ thống giám sát bệnh phải thông báo được loại bỏ định danh trực tiếp',
      'báo cáo ca điện tử từ hồ sơ điện tử cho thông tin đầy đủ hơn báo cáo xét nghiệm điện tử',
      'tính tối thiểu cần thiết theo vai trò, mục đích và kênh gửi',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Thông tư 54/2015, Luật 03/2007, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Thông tư 54/2015/TT-BYT hướng dẫn chế độ thông tin báo cáo và khai báo bệnh, dịch bệnh truyền nhiễm',
      'số liệu mắc bệnh xác định theo ngày khởi phát',
      'Luật phòng, chống bệnh truyền nhiễm số 03/2007/QH12',
      'giữ bí mật thông tin liên quan đến người bệnh',
      'chưa xác minh gốc từng điều của Thông tư 54/2015/TT-BYT và Luật phòng, chống bệnh truyền nhiễm',
      'Không trình bày danh mục bệnh, hạn báo cáo, biểu mẫu hay ngưỡng nào như quy định pháp luật đã xác minh',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT có HIS EMR, chưa chi tiết chất lượng dịch tễ', () => {
    for (const s of [
      'VNPT công bố VNPT HMIS',
      'cảnh báo dịch tễ',
      'FPT công bố hệ sinh thái y tế số gồm FPT.EMR Cloud',
      'Viettel công bố giải pháp EMR tích hợp dữ liệu và nghiệp vụ HIS',
      'chưa công bố chi tiết kiểm soát chất lượng hồ sơ bệnh truyền nhiễm',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: chuỗi dịch tễ, đồng hồ từ nghi ngờ, khởi phát, cách ly, tiếp xúc, bảo mật', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Chuỗi dịch tễ theo ca là đơn vị chấm, không phải biểu mẫu báo cáo',
      'Đồng hồ báo cáo bắt đầu từ nghi ngờ hợp lý',
      'Ngày khởi phát là dữ liệu dịch tễ cốt lõi, không phải ngày hành chính',
      'Xét nghiệm xác nhận phải truy được bệnh phẩm và thời điểm',
      'Cách ly chấm bằng thời điểm và di chuyển thật, không bằng y lệnh trên giấy',
      'Truy vết tiếp xúc theo cửa sổ lây và mức nguy cơ',
      'Báo cáo là vòng hai chiều có xác nhận và bổ sung',
      'Bảo mật và chống kỳ thị ngang hàng với đúng hạn',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không điều tra dịch thay cơ quan dự phòng',
    ]) expect(doc).toContain(s);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chuỗi dịch tễ theo ca',
      'Phát hiện ca và định nghĩa ca',
      'Xét nghiệm xác nhận và phân loại cuối cùng',
      'Cách ly và phòng lây theo đường truyền',
      'Truy vết tiếp xúc theo cửa sổ lây',
      'Báo cáo cơ quan y tế dự phòng đúng hạn và hai chiều',
      'Khép kín kết cục và đóng ca',
      'Bảo mật dữ liệu nhạy cảm và chống kỳ thị',
      'Đối soát ba nguồn chống sót ca',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[B4]','[C5]','[C6]','[C7]','[C8]','[A9]','[B10]','[C11]','[C12]','[C13]','[C14]','[C15]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ bệnh truyền nhiễm');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
