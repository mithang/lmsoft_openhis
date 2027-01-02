import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round74-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 74 nghiên cứu chất lượng hồ sơ mê sảng web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`9962b7ea7`');
    expect(doc).toContain('`dot-mrqc-r74-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 74/100');
    expect(doc).toContain('DCWriter loại trừ, không tính là đạt');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('vòng 47 đã nghiên cứu hồ sơ điều trị ung thư và hóa trị toàn thân, vòng 50 đã nghiên cứu hồ sơ xạ trị ung thư');
    expect(doc).toContain('chưa vòng nào lấy chuỗi mê sảng trong bệnh viện làm đối tượng kiểm tra độc lập');
    expect(doc).toContain('không đo bằng số phiếu sàng lọc mê sảng đã tích');
    expect(doc).toContain('mê sảng giảm động là thể dễ bỏ sót nhất');
    expect(doc).toContain('điểm sàng lọc không phải chẩn đoán và cũng không phải nguyên nhân');
    expect(doc).toContain('tỷ lệ mê sảng thô không so sánh được giữa các khoa nếu không hiệu chỉnh nguy cơ nền');
  });

  it('neo hiện trạng: quần thể nguy cơ, sàng lọc, nguyên nhân, phòng ngừa, thuốc, cố định, kết cục', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ mê sảng đối soát chéo sáu nguồn',
      'chưa có kiểm tra quần thể nguy cơ gồm tuổi, suy giảm nhận thức hoặc sa sút trí tuệ nền',
      'chưa có kiểm tra sàng lọc theo bối cảnh gồm công cụ đúng khoa, điểm từng thành phần, RASS đi kèm tại hồi sức tích cực',
      'chưa có kiểm tra tìm nguyên nhân thúc đẩy gồm nhiễm khuẩn, thiếu oxy, điện giải và đường huyết',
      'chưa có kiểm tra phòng ngừa đa thành phần không dùng thuốc gồm định hướng lại, kính và máy trợ thính',
      'chưa có kiểm tra rà soát thuốc gây mê sảng gồm gánh kháng cholinergic, benzodiazepine, opioid',
      'chưa có kiểm tra thuốc chống loạn thần và an thần gồm chỉ định kích động nguy hiểm hoặc đau khổ nặng',
      'chưa có kiểm tra cố định thể chất gồm chỉ định lựa chọn cuối',
      'chưa có kiểm tra kết cục và bàn giao gồm thời gian và thể mê sảng',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare/NHS: dự đoán, sàng lọc 12 giờ, ghi chép tự do, 4AT và TIME', () => {
    for (const s of [
      'nhúng quy tắc dự đoán mê sảng thời gian thực vào hồ sơ điện tử',
      'khi bác sĩ tìm haloperidol trong ô nhập y lệnh thì bộ y lệnh mê sảng hồi sức và ngoài hồi sức chứa haloperidol hiện ra để chọn',
      'sàng lọc mê sảng ít nhất mỗi 12 giờ, đưa công cụ sàng lọc mê sảng vào tài liệu bắt buộc khi nhập viện và theo ca',
      'điều dưỡng không ghi nhận đã nhận diện mê sảng',
      'không thấy công bố mô đun sàng lọc mê sảng riêng của hãng',
      'tổng điểm từ 4 trở lên là có thể mê sảng',
      'gói TIME gồm nghĩ nguyên nhân thúc đẩy, điều tra, xử trí và giải thích được khởi động trong hai giờ',
      'ghi nhận mê sảng từ 66 phần trăm lên 88,63 phần trăm',
      'từ 3 phần trăm tháng 10 năm 2017 lên 43 phần trăm tháng 1 năm 2018',
      'chưa thấy công bố mô đun sàng lọc mê sảng riêng của TrakCare',
      'lú lẫn mới được 3 điểm',
    ]) expect(doc).toContain(s);
  });

  it('NICE, PADIS, HELP, Cochrane: gói đa thành phần, CAM-ICU, không thuốc thường quy, bằng chứng phòng ngừa', () => {
    for (const s of [
      'NICE CG103, ban hành 2010 và cập nhật 18 tháng 1 năm 2023',
      'đánh giá bốn yếu tố nguy cơ gồm tuổi từ 65 trở lên, suy giảm nhận thức hoặc sa sút trí tuệ, gãy cổ xương đùi hiện tại và bệnh nặng',
      'đánh giá yếu tố lâm sàng thúc đẩy trong 24 giờ đầu',
      'haloperidol ngắn hạn chỉ là lựa chọn cuối',
      'Không thuốc nào được khuyến cáo dự phòng hoặc điều trị mê sảng thường quy',
      'CAM-ICU chỉ đánh giá được khi RASS từ âm 3 trở lên, RASS âm 4 hoặc âm 5 là hôn mê và phải ghi không đánh giá được thay vì ghi âm tính',
      'mê sảng 9,9 phần trăm so với 15,0 phần trăm chăm sóc thường',
      'tỷ số chênh mê sảng 0,47',
      'mê sảng 10,5 phần trăm ở nhóm can thiệp so với 18,4 phần trăm chăm sóc thường, nguy cơ tương đối 0,57',
      'Hai con số này không hoán đổi cho nhau',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Điều 69, Thông tư 46 và 13, nghiên cứu tại chỗ, chưa xác minh gốc', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15 được nguồn thứ cấp trích dẫn tại Điều 69',
      'hồ sơ giấy hoặc điện tử có giá trị pháp lý như nhau',
      'Thông tư 46/2018/TT-BYT ngày 28 tháng 12 năm 2018',
      'Thông tư 13/2025/TT-BYT ban hành ngày 6 tháng 6 năm 2025, hiệu lực từ 21 tháng 7 năm 2025, đã thay thế Thông tư 46/2018/TT-BYT',
      'phát hiện mê sảng ở 106 người, tức 63,1 phần trăm',
      'an thần được đánh giá định tính thay vì bằng công cụ hệ thống',
      'chưa xác minh gốc từng điều của Luật Khám bệnh, chữa bệnh 15/2023/QH15',
      'Không trình bày mốc sàng lọc mỗi 12 giờ, gói TIME trong hai giờ, đánh giá thúc đẩy trong 24 giờ, ngưỡng 4AT từ 4 điểm hay CAM-ICU dương tính như nghĩa vụ pháp lý Việt Nam',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: FPT, Viettel, khoảng trống công bố chuỗi mê sảng', () => {
    for (const s of [
      'FPT.eHospital 2.0+ được hãng mô tả là hệ thống quản lý bệnh viện thông minh gồm mười hai nhóm phần mềm',
      'hỗ trợ quyết định lâm sàng CDSS',
      'gần 2.800 phác đồ',
      'chưa thấy hãng Việt Nam nào mô tả mô đun sàng lọc mê sảng riêng bằng 4AT, CAM hay CAM-ICU',
      'chưa thấy hãng nào công bố lớp kiểm soát chất lượng hồ sơ mê sảng đối soát chéo sáu nguồn',
      'công bố tiếp thị của hãng và danh mục thứ cấp, chưa phải bằng chứng độc lập',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: sáu nguồn, mẫu số nguy cơ, công cụ theo bối cảnh, thuốc và cố định', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'senior tự phê duyệt 9 quyết định',
      'Chuỗi mê sảng đối soát chéo sáu nguồn là đơn vị chấm, không phải phiếu sàng lọc đơn lẻ',
      'Mẫu số bắt đầu từ quần thể nguy cơ khi nhập viện, không bắt đầu từ ca đã có chẩn đoán mê sảng',
      'Công cụ sàng lọc theo bối cảnh là bắt buộc trong tiêu chí: 4AT cho khoa thường và cấp cứu, CAM-ICU hoặc ICDSC cho hồi sức tích cực và phòng hồi tỉnh',
      'Trạng thái không đánh giá được khi hôn mê hoặc an thần sâu là trạng thái riêng kèm lý do, không gộp vào âm tính',
      'Điểm sàng lọc dương tính chỉ mở chuỗi tìm nguyên nhân và xử trí, không tự sinh chẩn đoán mê sảng',
      'Phòng ngừa đa thành phần không dùng thuốc chấm theo thực thi từng thành phần từng ca, không chấm ô tích gói chung',
      'Thuốc chống loạn thần và an thần chấm theo chỉ định kích động nguy hiểm hoặc đau khổ nặng, liều thấp, ngắn ngày, có ngày ngừng',
      'Cố định thể chất là lựa chọn cuối phải có chỉ định, biện pháp thay thế đã thử, thời hạn, theo dõi và gỡ sớm',
      'MRQC chỉ kiểm tra và đối soát hồ sơ mê sảng, không kê đơn, không ra y lệnh cố định',
    ]) expect(doc).toContain(s);
    const decisions = doc.match(/^\d+\. /gm) ?? [];
    expect(decisions.length).toBeGreaterThanOrEqual(9);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng đối soát chuỗi mê sảng theo đợt điều trị',
      'Quần thể nguy cơ và nhận thức nền',
      'Sàng lọc theo bối cảnh',
      'Tìm nguyên nhân thúc đẩy',
      'Cảnh báo ca nghi bỏ sót',
      'Phòng ngừa đa thành phần',
      'Rà soát thuốc gây mê sảng',
      'Cố định thể chất',
      'Kết cục và bàn giao',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[A5]','[A6]','[A7]','[A8]','[A9]','[A10]','[A11]','[A12]','[B1]','[B2]','[B3]','[B4]','[C1]','[C2]','[C3]','[C4]','[C5]','[C6]','[C7]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ mê sảng trong bệnh viện');
    expect(doc.length).toBeGreaterThan(12000);
  });
});
