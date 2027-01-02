import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round72-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 72 nghiên cứu chất lượng hồ sơ té ngã trong bệnh viện web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`68e8ad95f`');
    expect(doc).toContain('`dot-mrqc-r72-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 72/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('chưa vòng nào lấy chuỗi phòng ngừa, phát hiện, xử trí và học hỏi sau té ngã trong bệnh viện làm đối tượng kiểm tra độc lập');
    expect(doc).toContain('không đo bằng số phiếu điểm nguy cơ ngã đã điền');
    expect(doc).toContain('điểm nguy cơ thấp khi nhập viện không đồng nghĩa an toàn suốt đợt nằm viện');
    expect(doc).toContain('điểm dự đoán không phải kế hoạch phòng ngừa');
    expect(doc).toContain('tỷ lệ ngã thấp có thể là dấu hiệu ghi chép thiếu');
  });

  it('neo hiện trạng: đánh giá toàn diện, thuốc, thực thi ban đêm, sự kiện, kết cục', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ té ngã đối soát chéo sáu nguồn',
      'chưa có kiểm tra quần thể và thời hạn gồm mọi người bệnh nội trú thuộc diện đánh giá',
      'chưa có kiểm tra đánh giá toàn diện gồm tiền sử ngã trong mười hai tháng, dáng đi và thăng bằng',
      'chưa có kiểm tra thuốc làm tăng nguy cơ ngã gồm thuốc an thần, thuốc ngủ, thuốc chống loạn thần',
      'chưa có kiểm tra kế hoạch và thực thi gồm hỗ trợ đi vệ sinh theo lịch và ban đêm',
      'chưa có kiểm tra sự kiện ngã gồm định nghĩa ngã thống nhất, thời gian và địa điểm',
      'chưa có kiểm tra rà soát sau ngã gồm nguyên nhân có thể sửa được, đánh giá lại nguy cơ',
      'chưa có kiểm tra kết cục và bàn giao gồm ngã có chấn thương và gãy xương mắc phải trong bệnh viện',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: mô hình dự đoán, sau ngã, giám sát, năm câu hỏi', () => {
    for (const s of [
      'mô hình dự đoán nguy cơ ngã nội trú của Epic đánh giá xét nghiệm, thuốc và giá trị phiếu theo dõi như huyết áp',
      'mô hình nguy cơ ngã của Epic tự động thực hiện đánh giá và tính lại nguy cơ mỗi bốn giờ',
      'điều dưỡng nếu thấy người bệnh nguy cơ cao hơn mô hình dự đoán có thể ghi đè điểm thành nguy cơ cao',
      'hoàn thành thang nguy cơ ngã nằm trong dải đánh giá hệ thống',
      'trường ngày giờ ngã phải phản ánh ngày giờ ngã thật xảy ra chứ không phải ngày giờ hoàn thành ghi chép',
      'bảng giám sát và thông báo gắn cờ người bệnh có nguy cơ nhiễm khuẩn đường tiết niệu liên quan ống thông, té ngã',
      'phiên bản tự động của công cụ đánh giá nguy cơ ngã Johns Hopkins',
      'chưa thấy InterSystems công bố mô đun đánh giá nguy cơ ngã riêng của TrakCare',
      'đánh giá được hoàn thành trên TRAK trong kế hoạch chăm sóc lấy người bệnh làm trung tâm',
    ]) expect(doc).toContain(s);
  });

  it('NICE NG249, PSI 08: không dùng công cụ dự đoán, cá thể hóa, mẫu số minh bạch', () => {
    for (const s of [
      'không dùng công cụ dự đoán nguy cơ ngã để dự đoán nguy cơ ngã của một người',
      'can thiệp giảm nguy cơ ngã được cá thể hóa để xử trí kịp thời mọi yếu tố nguy cơ ngã',
      'phòng ngừa ngã không đồng nghĩa giữ người bệnh trên giường',
      'Chỉ số an toàn người bệnh PSI 08 của AHRQ, bản đặc tả năm 2024, đo gãy xương liên quan ngã trong bệnh viện',
      'trên 1.000 lượt ra viện của người bệnh từ mười tám tuổi trở lên',
      'luôn hiện tỷ lệ thiếu dữ liệu cạnh mọi tỷ lệ kết cục',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Thông tư 19/2013/TT-BYT, số liệu đa trung tâm và Nghệ An, chưa xác minh gốc', () => {
    for (const s of [
      'Thông tư 19/2013/TT-BYT ngày 12 tháng 7 năm 2013 hướng dẫn thực hiện quản lý chất lượng dịch vụ khám bệnh, chữa bệnh tại bệnh viện',
      'phòng ngừa người bệnh bị ngã',
      '44,6 phần trăm, giường người bệnh và nhà vệ sinh là địa điểm ngã thường gặp nhất',
      '32,7 phần trăm người bệnh ban đầu được đánh giá nguy cơ ngã thấp khi nhập viện nhưng cuối cùng vẫn ngã',
      '53,5 phần trăm nguy cơ ngã cao tại điểm Morse từ 45 trở lên',
      'chưa xác minh gốc từng điều của Thông tư 19/2013/TT-BYT',
      'Không trình bày thang Morse, ngưỡng điểm 45, mốc đánh giá trong hai mươi bốn giờ',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: FPT, VNPT hồ sơ điện tử, khoảng trống công bố chuỗi té ngã', () => {
    for (const s of [
      'FPT IS công bố FPT.eHospital 2.0+',
      'hỗ trợ quyết định lâm sàng nhằm hạn chế sai sót y khoa',
      'VNPT HIS là giải pháp quản lý tổng thể bệnh viện tích hợp ERP Hospital',
      'chưa thấy hãng Việt Nam nào mô tả mô đun đánh giá nguy cơ ngã riêng',
      'chưa thấy hãng nào công bố lớp kiểm soát chất lượng hồ sơ té ngã đối soát chéo',
      'công bố tiếp thị của hãng và danh mục thứ cấp, chưa phải bằng chứng độc lập',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: sáu nguồn, đánh giá toàn diện, yếu tố nguy cơ, thực thi, thuốc', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'senior tự phê duyệt 9 quyết định',
      'Chuỗi té ngã đối soát chéo sáu nguồn là đơn vị chấm, không phải phiếu điểm nguy cơ',
      'Đánh giá nguy cơ là đánh giá toàn diện theo yếu tố, thang điểm chỉ là một đầu vào',
      'Kế hoạch phòng ngừa gắn theo từng yếu tố nguy cơ, không gắn theo tổng điểm đơn độc',
      'Biện pháp phòng ngừa chấm theo thực thi, không theo y lệnh hay kế hoạch',
      'Thuốc làm tăng nguy cơ ngã là nguồn nguy cơ hạng nhất, không phải ghi chú phụ',
      'Sự kiện ngã ghi theo định nghĩa thống nhất gồm ngã có người đỡ và ngã không chấn thương',
      'MRQC chỉ kiểm tra và đối soát hồ sơ té ngã, không kê đơn thay đội điều trị',
      'không dùng tỷ lệ ngã bằng không làm chỉ tiêu thi đua',
    ]) expect(doc).toContain(s);
    const decisions = doc.match(/^\d+\. /gm) ?? [];
    expect(decisions.length).toBeGreaterThanOrEqual(9);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng đối soát chuỗi té ngã theo đợt điều trị',
      'Đánh giá khi nhập viện',
      'Yếu tố nguy cơ cá thể hóa',
      'Thuốc làm tăng nguy cơ ngã',
      'Thực thi theo ca và ban đêm',
      'Sự kiện ngã',
      'Rà soát sau ngã',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[B1]','[B2]','[B3]','[B4]','[B5]','[B6]','[B7]','[A8]','[A9]','[C10]','[C11]','[C12]','[C13]','[C14]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ té ngã trong bệnh viện');
    expect(doc.length).toBeGreaterThan(12000);
  });
});
