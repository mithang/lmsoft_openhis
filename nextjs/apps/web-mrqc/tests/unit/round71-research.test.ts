import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round71-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 71 nghiên cứu chất lượng hồ sơ tổn thương do áp lực web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`be8c9c579`');
    expect(doc).toContain('`dot-mrqc-r71-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 71/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('chưa vòng nào lấy chuỗi phòng ngừa, phát hiện và xử trí tổn thương do áp lực mắc phải trong bệnh viện làm đối tượng kiểm tra độc lập');
    expect(doc).toContain('không đo bằng số phiếu Braden đã điền');
    expect(doc).toContain('không ghi tổn thương khi nhập viện không đồng nghĩa da nguyên vẹn');
    expect(doc).toContain('điểm nguy cơ không phải kế hoạch chăm sóc');
    expect(doc).toContain('tỷ lệ tổn thương thấp có thể là dấu hiệu ghi chép thiếu');
  });

  it('neo hiện trạng: kiểm tra da đầu vào, nguy cơ, xoay trở, thiết bị, kết cục', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ tổn thương do áp lực đối soát chéo sáu nguồn',
      'chưa có kiểm tra quần thể và thời hạn gồm mọi người bệnh nội trú thuộc diện đánh giá',
      'chưa có kiểm tra tình trạng da khi nhập viện gồm kiểm tra toàn thân, vị trí và giai đoạn tổn thương có từ trước',
      'chưa có kiểm tra đánh giá nguy cơ gồm công cụ và phiên bản theo nhóm người bệnh, từng yếu tố cấu thành điểm',
      'chưa có kiểm tra kế hoạch và thực thi gồm tần suất xoay trở cá thể hóa',
      'chưa có kiểm tra tổn thương do thiết bị y tế gồm danh sách thiết bị đang dùng',
      'chưa có kiểm tra phát hiện, phân giai đoạn và xử trí gồm tổn thương mới theo vị trí và giai đoạn',
      'chưa có kiểm tra kết cục và bàn giao gồm tổn thương mới mắc phải trong bệnh viện theo giai đoạn',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: nguồn sự thật, nhiệm vụ, giám sát, chuẩn dữ liệu', () => {
    for (const s of [
      'điều dưỡng kiểm tra da toàn thân mỗi ca và ghi tổn thương do áp lực vào trường cấu trúc trong phần ghi chép điều dưỡng',
      'mã phân loại bệnh quốc tế báo cáo thiếu tổn thương',
      'điểm Braden tính được từ 14 trở xuống làm trường cần hội chẩn điều dưỡng chuyên khoa vết thương',
      'nhiệm vụ xoay trở người bệnh mỗi hai giờ khả dụng khi điểm Braden từ 14 trở xuống',
      'MEDITECH công bố Surveillance phân tích dữ liệu theo thời gian thực',
      'các bảng giám sát chuẩn gồm nhóm tình trạng như nhiễm khuẩn huyết liên quan đường truyền trung tâm',
      'chưa thấy InterSystems công bố mô đun đánh giá nguy cơ hoặc quản lý tổn thương do áp lực riêng của TrakCare',
      'chuẩn thông tin chăm sóc vết thương riêng, bao phủ đánh giá, chẩn đoán, điều trị, chăm sóc tiếp diễn và phòng ngừa',
    ]) expect(doc).toContain(s);
  });

  it('NICE CG179, NPIAP, PSI 03: xoay trở theo hạng, phân giai đoạn, mẫu số minh bạch', () => {
    for (const s of [
      'thực hiện và ghi nhận đánh giá nguy cơ loét do áp lực cho người lớn nhập viện chăm sóc cấp hai',
      'người có nguy cơ thay đổi tư thế thường xuyên và ít nhất mỗi 6 giờ, người nguy cơ cao ít nhất mỗi 4 giờ',
      'thang điểm hỗ trợ phán đoán lâm sàng chứ không thay thế nó',
      'tổn thương do thiết bị y tế mô tả nguyên nhân, hình dạng thường khớp thiết bị và vẫn được phân giai đoạn',
      'tổn thương niêm mạc tại vị trí đặt thiết bị không thể phân giai đoạn do giải phẫu mô',
      'Chỉ số an toàn người bệnh PSI 03 của AHRQ, bản đặc tả năm 2025, đo loét do áp lực giai đoạn ba hoặc bốn',
      'trên 1.000 lượt ra viện của người bệnh phẫu thuật hoặc nội khoa từ 18 tuổi trở lên',
      'luôn hiện tỷ lệ thiếu dữ liệu cạnh mọi tỷ lệ kết cục',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Thông tư 23/2024/TT-BYT, số liệu Bạch Mai và Bệnh viện E, chưa xác minh gốc', () => {
    for (const s of [
      'Thông tư 23/2024/TT-BYT ngày 18 tháng 10 năm 2024 ban hành danh mục kỹ thuật trong khám bệnh, chữa bệnh',
      'kỹ thuật riêng về thay đổi tư thế người bệnh để phòng ngừa loét do áp lực',
      'tỷ lệ người bệnh loét tỳ đè 27,6 phần trăm, vị trí hay gặp nhất là gót chân 16,5 phần trăm',
      'tỷ lệ loét mới tại khoa hồi sức giảm từ 8,6 phần trăm năm 2018 xuống 4,7 phần trăm năm 2019',
      'chưa xác minh gốc từng điều của Thông tư 23/2024/TT-BYT',
      'chưa xác minh gốc dòng kỹ thuật thay đổi tư thế phòng ngừa loét do áp lực trong phụ lục danh mục kỹ thuật',
      'Không trình bày thang Braden, tần suất xoay trở, mốc kiểm tra da',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: FPT, VNPT hồ sơ điện tử, khoảng trống công bố chuỗi tổn thương do áp lực', () => {
    for (const s of [
      'FPT IS công bố FPT.eHospital 2.0+',
      'hỗ trợ quyết định lâm sàng nhằm hạn chế sai sót y khoa',
      'VNPT HIS là giải pháp quản lý tổng thể bệnh viện tích hợp ERP Hospital',
      'chưa thấy hãng Việt Nam nào mô tả mô đun đánh giá nguy cơ tổn thương do áp lực riêng',
      'chưa thấy hãng nào công bố lớp kiểm soát chất lượng hồ sơ tổn thương do áp lực đối soát chéo',
      'công bố tiếp thị của hãng và danh mục thứ cấp, chưa phải bằng chứng độc lập',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: sáu nguồn, kiểm tra da đầu vào, yếu tố nguy cơ, thực thi, thiết bị', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'senior tự phê duyệt 9 quyết định',
      'Chuỗi tổn thương do áp lực đối soát chéo sáu nguồn là đơn vị chấm, không phải phiếu điểm nguy cơ',
      'Kiểm tra da khi nhập viện là nghĩa vụ toàn quần thể thuộc diện, có hạn và ghi theo từng vị trí giải phẫu',
      'Kế hoạch chăm sóc gắn theo từng yếu tố nguy cơ, không gắn theo tổng điểm đơn độc',
      'Xoay trở và bề mặt giảm áp chấm theo thực thi, không theo y lệnh hay kế hoạch',
      'Thiết bị y tế là nguồn tổn thương hạng nhất, không phải ghi chú phụ',
      'Phân giai đoạn theo độ sâu mô nhìn thấy, không ghi lùi giai đoạn khi vết thương lành',
      'MRQC chỉ kiểm tra và đối soát hồ sơ tổn thương do áp lực, không kê đơn thay đội điều trị',
      'không dùng tỷ lệ tổn thương bằng không làm chỉ tiêu thi đua',
    ]) expect(doc).toContain(s);
    const decisions = doc.match(/^\d+\. /gm) ?? [];
    expect(decisions.length).toBeGreaterThanOrEqual(9);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng đối soát chuỗi tổn thương do áp lực theo đợt điều trị',
      'Kiểm tra da khi nhập viện',
      'Đánh giá nguy cơ',
      'Kế hoạch cá thể hóa',
      'Xoay trở và bề mặt giảm áp thực thi',
      'Thiết bị y tế',
      'Tổn thương mới và xử trí',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[B1]','[B2]','[B3]','[B4]','[B5]','[A6]','[A7]','[A8]','[A9]','[C10]','[C11]','[C12]','[C13]','[C14]','[C15]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ tổn thương do áp lực mắc phải trong bệnh viện');
    expect(doc.length).toBeGreaterThan(12000);
  });
});
