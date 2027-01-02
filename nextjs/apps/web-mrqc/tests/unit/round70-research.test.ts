import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round70-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 70 nghiên cứu chất lượng hồ sơ dự phòng huyết khối tĩnh mạch web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`1b577d92d`');
    expect(doc).toContain('`dot-mrqc-r70-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 70/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('chưa vòng nào lấy chuỗi dự phòng huyết khối tĩnh mạch mắc phải trong bệnh viện làm đối tượng kiểm tra độc lập');
    expect(doc).toContain('không đo bằng số phiếu đánh giá đã điền');
    expect(doc).toContain('Dự phòng thừa ở người nguy cơ thấp cũng là lỗi chất lượng');
    expect(doc).toContain('y lệnh không đồng nghĩa liều đã vào người bệnh');
    expect(doc).toContain('chống chỉ định không phải nhãn vĩnh viễn');
  });

  it('neo hiện trạng: đánh giá hai nguy cơ, chống chỉ định, liều bị bỏ, đánh giá lại, kết cục', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ dự phòng huyết khối tĩnh mạch đối soát chéo sáu nguồn',
      'chưa có kiểm tra quần thể và thời hạn gồm mọi người bệnh nội trú thuộc diện đánh giá',
      'chưa có kiểm tra đánh giá nguy cơ huyết khối gồm công cụ và phiên bản theo nhóm nội khoa, ngoại khoa, sản khoa, ung thư, chấn thương',
      'chưa có kiểm tra nguy cơ chảy máu và chống chỉ định gồm chảy máu đang hoạt động, tiểu cầu, chức năng thận',
      'chưa có kiểm tra quyết định và kê đơn gồm biện pháp dược lý, cơ học, vận động sớm hoặc không dự phòng',
      'chưa có kiểm tra thực thi gồm từng liều đã dùng, liều bị bỏ hoặc chậm theo lý do',
      'chưa có kiểm tra đánh giá lại và leo thang gồm đánh giá lại định kỳ và khi thay đổi tình trạng',
      'chưa có kiểm tra kết cục và biến cố gồm huyết khối tĩnh mạch sâu, thuyên tắc phổi',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: bộ y lệnh, cố vấn, phân vai, xét nghiệm tách lớp', () => {
    for (const s of [
      'công cụ phân tầng nguy cơ huyết khối tĩnh mạch nhúng trong hồ sơ điện tử Epic, nối hạng nguy cơ với bộ y lệnh dự phòng',
      'dự phòng theo bộ y lệnh thông minh tăng từ 65 lên 79 phần trăm',
      'huyết khối sau ra viện vẫn tăng dù tuân thủ dự phòng trong viện cao',
      'Oracle công bố VTE Prevention hỗ trợ người hành nghề đánh giá nguy cơ huyết khối tĩnh mạch',
      'đưa y lệnh này vào mọi bộ y lệnh nhập viện, chuyển khoa và hậu phẫu hoặc PowerPlans',
      'lý do trì hoãn dự phòng, chức năng thận và nguy cơ giảm tiểu cầu do heparin',
      'vận động và nguy cơ huyết khối do điều dưỡng hoặc bác sĩ hoàn thành, nguy cơ chảy máu do bác sĩ hoàn thành',
      'danh sách giám sát nội dung chuẩn của Expanse',
      'chưa thấy InterSystems công bố mô đun đánh giá nguy cơ huyết khối tĩnh mạch riêng của TrakCare',
      'xét nghiệm anti-Xa đặt trên TrakCare và kết quả trả về TrakCare',
    ]) expect(doc).toContain(s);
  });

  it('NICE NG89, ASH, liều bị bỏ, CMS108: hai nguy cơ, 14 giờ, từ chối, mẫu số minh bạch', () => {
    for (const s of [
      'đánh giá mọi người bệnh để xác định nguy cơ huyết khối tĩnh mạch và nguy cơ chảy máu',
      'trong 14 giờ kể từ quyết định hoặc nhập viện tùy nhóm',
      'đánh giá lại nguy cơ huyết khối và chảy máu tại lần khám của bác sĩ điều trị chính hoặc khi tình trạng lâm sàng thay đổi',
      'trong 6 giờ sau sinh, sảy thai hoặc chấm dứt thai kỳ',
      'khuyến cáo mạnh dự phòng dược lý ở người bệnh nội khoa cấp tính hoặc nguy kịch',
      'khoảng 12 phần trăm liều dự phòng dược lý đã kê không được dùng',
      'gần 60 phần trăm liều không dùng là do người bệnh hoặc gia đình từ chối',
      'CMS108 về dự phòng huyết khối tĩnh mạch đo số người bệnh nhận dự phòng',
      'luôn kèm tỷ lệ thiếu dữ liệu',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Quyết định 3908/QĐ-BYT, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Quyết định 3908/QĐ-BYT ngày 20 tháng 10 năm 2023 ban hành tài liệu chuyên môn Hướng dẫn điều trị dự phòng thuyên tắc huyết khối tĩnh mạch',
      'tài liệu được áp dụng tại các cơ sở khám bệnh, chữa bệnh trong cả nước',
      '90,57 phần trăm người bệnh nguy cơ cao PADUA từ 4 được dự phòng',
      '57,75 phần trăm người bệnh nguy cơ cao theo CAPRINI được dự phòng',
      'chưa xác minh gốc từng điều của Quyết định 3908/QĐ-BYT',
      'chưa xác minh gốc từng khuyến cáo trong tài liệu chuyên môn kèm theo',
      'Không trình bày thang điểm PADUA, CAPRINI, thời hạn đánh giá',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: FPT, VNPT hỗ trợ quyết định, khoảng trống công bố chuỗi dự phòng', () => {
    for (const s of [
      'FPT IS công bố FPT.eHospital 2.0+',
      'hỗ trợ quyết định lâm sàng nhằm hạn chế sai sót y khoa',
      'VNPT công bố VNPT-HIS hỗ trợ đội ngũ y bác sĩ chẩn đoán và ra quyết định điều trị',
      'chưa thấy hãng Việt Nam nào mô tả mô đun đánh giá nguy cơ huyết khối tĩnh mạch riêng',
      'chưa thấy hãng nào công bố lớp kiểm soát chất lượng hồ sơ dự phòng đối soát chéo',
      'công bố tiếp thị của hãng, chưa phải bằng chứng độc lập',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: sáu nguồn, hai nguy cơ, chống chỉ định có hạn, liều thực dùng, dự phòng thừa', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'senior tự phê duyệt 9 quyết định',
      'Chuỗi dự phòng đối soát chéo sáu nguồn là đơn vị chấm, không phải phiếu đánh giá nguy cơ',
      'Đánh giá cả nguy cơ huyết khối lẫn nguy cơ chảy máu là nghĩa vụ toàn quần thể thuộc diện',
      'Chống chỉ định tạm thời luôn có hạn đánh giá lại và biện pháp thay thế trong lúc chờ',
      'Liều thực dùng là tiêu chí bắt buộc, không thay bằng y lệnh đã kê',
      'Dự phòng thừa ở người nguy cơ thấp chấm như lỗi, ngang hàng dự phòng thiếu ở người nguy cơ cao',
      'Biện pháp cơ học và vận động sớm chấm theo thực thi, không theo y lệnh',
      'MRQC chỉ kiểm tra và đối soát hồ sơ dự phòng, không kê đơn thay bác sĩ điều trị',
      'không dùng tỷ lệ dự phòng làm chỉ tiêu thi đua',
    ]) expect(doc).toContain(s);
    const decisions = doc.match(/^\d+\. /gm) ?? [];
    expect(decisions.length).toBeGreaterThanOrEqual(9);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng đối soát chuỗi dự phòng theo đợt điều trị',
      'Đánh giá hai nguy cơ',
      'Chống chỉ định và trì hoãn',
      'Quyết định và kê đơn',
      'Liều thực dùng và liều bị bỏ',
      'Kết cục và biến cố',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[B1]','[B2]','[B3]','[B4]','[B5]','[B6]','[A7]','[A8]','[A9]','[A10]','[C11]','[C12]','[C13]','[C14]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ dự phòng huyết khối tĩnh mạch mắc phải trong bệnh viện');
    expect(doc.length).toBeGreaterThan(12000);
  });
});
