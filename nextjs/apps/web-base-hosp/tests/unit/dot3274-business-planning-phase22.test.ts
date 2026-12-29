import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3274 planning kinh doanh giai đoạn 22 trên nền V2.2
 * cedfe23c8, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu hai mươi mốt giai đoạn để chọn chủ đề chưa
 * trùng là cấp cứu và hồi sức tích cực khép kín, đối chiếu sổ pilot
 * 99+1+0, residual dot-3270 chưa residual nào đóng, chốt GO có điều
 * kiện và NO-GO năm tuyên bố dot-3271, rà soát ZZFAKE dot-3251 đã
 * bịt bốn mươi bảy dạng phá hoại hình thức nữa nhưng tồn đọng
 * synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo
 * và nội dung RS2_SQL còn chặn chạy thật, Quyết định 01/2008/QĐ-BYT
 * quy chế cấp cứu, hồi sức tích cực và chống độc, Thông tư
 * 51/2017/TT-BYT phản vệ, Thông tư 14/2014/TT-BYT chuyển tuyến,
 * Luật Khám bệnh, chữa bệnh 15/2023/QH15, Thông tư 16/2018/TT-BYT
 * kiểm soát nhiễm khuẩn, Thông tư 43/2018/TT-BYT phòng ngừa sự cố y
 * khoa, Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và mẫu VNPT HIS,
 * Viettel HIS, FPT eHospital, Epic, Oracle Health, Bahmni; căn cứ
 * pháp lý phải kiểm chứng lại văn bản còn hiệu lực khi triển khai)
 * → Review (senior tự phê duyệt chi tiết giai đoạn 22 cấp cứu và hồi
 * sức tích cực khép kín) → Development (chỉ tài liệu planning giai
 * đoạn 22, một dòng chỉ mục đồng bộ trong planning dot-3102 và khóa
 * này, không sửa mã sản phẩm) → Testing (khóa này: số pilot khớp sổ,
 * đủ sáu bước 22.1 đến 22.6 gắn toàn bộ P0/P1/P2, DOD đo được, rủi
 * ro pháp lý Việt Nam từng bước, cổng vào/ra, cấm bịa số liệu thị
 * trường, giá bán, tuân thủ và khách hàng, tiếng Việt có dấu; không
 * đăng nhập, không gửi dữ liệu ghi, không dựng bản mới)
 * → Review (pilot không thay UAT, nghiệm thu P1/P2 và điều kiện
 * thoát giai đoạn 4 đến 21, PASS* không nâng thành PASS sạch,
 * degrade không thành dữ liệu thật, bịt dạng phá hoại hình thức
 * ZZFAKE không thành lần dọn thật, bảng theo dõi cấp cứu không
 * thành người bệnh đã được cấp cứu kịp thời, phiếu theo dõi hồi sức
 * ghi đủ không thành người bệnh nguy kịch đã hồi phục)
 * → Publishing (ghi nhận trên nhánh riêng chờ parent; không tự hợp
 * nhất, không tự đẩy, không sang cổng khác khi người dùng chưa đồng
 * ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-phase22-dot3274.md');
const index = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3270.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3271.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3251.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

describe('dot3274 đồng bộ pilot và chi tiết giai đoạn 22 cấp cứu và hồi sức tích cực khép kín', () => {
  it('nền đồng bộ, phạm vi một cổng, tài liệu nền và dòng chỉ mục tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3274',
      'Nền `V2.2` tại `cedfe23c8`',
      'nhánh `dot-3274-business-planning`',
      'chỉ tài liệu planning và khóa kiểm thử dot3274 (`tests/unit/dot3274-business-planning-phase22.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      '461/461 mục',
      'docs/planning-kinh-doanh-dot3102.md',
      'docs/planning-kinh-doanh-phase21-dot3267.md',
      'cổng quản trị chưa phải phân hệ cấp cứu, hồi sức tích cực lâm sàng, chưa có phân loại ưu tiên cấp cứu, bảng theo dõi khoa cấp cứu hay phiếu theo dõi hồi sức điện tử đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3270.md',
      'docs/demo-gonogo-screenshots-dot3271.md',
      'docs/zzfake-verify-readonly-dot3251.md',
      'docs/decisions-vn-group34.md',
      'docs/ux-redesign-senior-approve.md',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
    expect(existsSync(join(appRoot, 'tests/unit/dot3274-business-planning-phase22.test.ts'))).toBe(true);
    for (const needle of [
      'Đồng bộ dot-3274',
      'giai đoạn 22 cấp cứu và hồi sức tích cực khép kín',
      'docs/planning-kinh-doanh-phase22-dot3274.md',
      'tests/unit/dot3274-business-planning-phase22.test.ts',
    ]) {
      expect(norm(index), needle).toContain(needle);
    }
  });

  it('số pilot 99+1+0 khớp sổ, residual, chốt GO/NO-GO và rà soát ZZFAKE, không mở khóa tuyên bố', () => {
    expect(tracker).toContain('99+1+0 = 100');
    expect(norm(residual)).toContain('chưa residual nào đóng');
    expect(gonogo).toContain('GO có điều kiện');
    expect(gonogo).toContain('NO-GO');
    expect(zzfake).toContain('ZZFAKE');
    for (const needle of [
      'sổ pilot hiện hành vẫn là 99+1+0 = 100',
      '99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc `xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp',
      'Residual dot-3270 kết luận chưa residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `cedfe23c8` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3271, đồng thời NO-GO năm tuyên bố',
      'tuyên bố bản của cơ sở `cbbfe90d7` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final26 là ảnh của chính cơ sở `cbbfe90d7`',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 22, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12, giai đoạn 13, giai đoạn 14, giai đoạn 15, giai đoạn 16, giai đoạn 17, giai đoạn 18, giai đoạn 19, giai đoạn 20 hay giai đoạn 21',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh phân loại ưu tiên cấp cứu, bảng theo dõi khoa cấp cứu, phiếu theo dõi hồi sức điện tử, bàn giao chuyển khoa hay đo lường chất lượng cấp cứu đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3251 đã bịt bốn mươi bảy dạng phá hoại hình thức nữa nhưng tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ tổ chức cấp cứu và phân loại ưu tiên, hồ sơ ổn định ban đầu và hồi sức theo phác đồ, hồ sơ hồi sức tích cực và hỗ trợ cơ quan, hồ sơ an toàn hồi sức và kiểm soát nhiễm khuẩn, hồ sơ chuyển khoa, chuyển tuyến và bàn giao cấp cứu hay hồ sơ đo lường chất lượng cấp cứu, hồi sức tích cực ở bất kỳ bước giai đoạn 22 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 22 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    for (const step of [
      '22.1 Tổ chức cấp cứu, phân loại ưu tiên theo mức độ nặng và tiếp nhận liên tục',
      '22.2 Ổn định ban đầu, hồi sức và xử trí cấp cứu theo phác đồ',
      '22.3 Hồi sức tích cực, hỗ trợ cơ quan và theo dõi liên tục người bệnh nguy kịch',
      '22.4 An toàn hồi sức: kiểm soát nhiễm khuẩn, an toàn thuốc nguy cơ cao và phòng ngừa biến chứng',
      '22.5 Chuyển khoa, chuyển tuyến, bàn giao cấp cứu và cấp cứu ngoại viện',
      '22.6 Đo lường chất lượng cấp cứu, hồi sức tích cực, kết cục và cải tiến',
    ]) {
      expect(norm(doc), step).toContain(step);
    }
    for (const code of [
      'P0-1 đến P0-10',
      'P1-1 đến P1-8',
      'P2-1 đến P2-5',
      'gói thí điểm gồm toàn bộ P0',
      'gói mở rộng gồm P1 sau khi giai đoạn 1 thoát thật',
      'gói trưởng thành gồm P2 sau khi giai đoạn 2 thoát thật',
    ]) {
      expect(norm(doc), code).toContain(code);
    }
    for (const needle of [
      'Giai đoạn 22 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu Viettel HIS quản lý khoa, phòng và báo cáo tổng hợp, FPT eHospital hàng đợi thông minh cho phân loại ưu tiên, VNPT HIS quản lý tổng thể tiếp nhận đến xuất viện, Oracle Health theo dõi khoa và báo cáo công suất khoa cấp cứu',
      'mẫu Epic hồi sức tích cực trên hồ sơ hợp nhất, Oracle Health dòng thời gian hợp nhất phiếu theo dõi, xét nghiệm, thuốc truyền, dữ liệu thiết bị và dịch vào ra, Viettel HIS báo cáo tổng hợp cho hoạt động hồi sức, Bahmni và OpenMRS thành phần dùng chung thống nhất cho phiếu theo dõi hồi sức',
      'không phải cam kết ngày tháng',
      'không hứa ngày không còn người bệnh cấp cứu chờ lâu, ngày không còn tử vong tại khoa cấp cứu, ngày đạt mức hài lòng nào hay ngày giảm thời gian nằm hồi sức nào khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 22 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0',
      'Cổng vào giai đoạn 22 (điều kiện bắt đầu, thiếu một mục là chưa mở cấp cứu và hồi sức tích cực khép kín)',
      'Điều kiện thoát giai đoạn: tổ chức cấp cứu, phân loại ưu tiên theo mức độ nặng và tiếp nhận liên tục, ổn định ban đầu, hồi sức và xử trí cấp cứu theo phác đồ, hồi sức tích cực, hỗ trợ cơ quan và theo dõi liên tục người bệnh nguy kịch, an toàn hồi sức từ kiểm soát nhiễm khuẩn, an toàn thuốc nguy cơ cao đến phòng ngừa biến chứng, chuyển khoa, chuyển tuyến, bàn giao cấp cứu và cấp cứu ngoại viện, đo lường chất lượng cấp cứu, hồi sức tích cực, kết cục và cải tiến đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3274 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho cấp cứu và hồi sức tích cực giai đoạn 22',
      'không bán một bảng theo dõi khoa cấp cứu đẹp đứng một mình',
      'bán năng lực cấp cứu và hồi sức tích cực khép kín từ phân loại ưu tiên có mốc thời gian, ổn định ban đầu và hồi sức theo phác đồ, theo dõi liên tục và hỗ trợ cơ quan tại khoa hồi sức tích cực, an toàn hồi sức và kiểm soát nhiễm khuẩn, chuyển khoa, chuyển tuyến và bàn giao có cấu trúc, đến đo lường chất lượng cấp cứu và hồi sức tích cực dựa trên hồ sơ thật đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 22 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'người bệnh mức nặng nhất chờ vượt ngưỡng bệnh viện phê duyệt ghi cảnh báo và xử trí của trưởng ca chứ không xếp lặng lẽ',
      'người bệnh chưa phân loại vẫn ghi chưa phân loại chứ không ghi đã tiếp nhận xong',
      'can thiệp chưa làm vẫn ghi chưa làm chứ không ghi đã hồi sức',
      'giá trị bất thường có xử trí và báo bác sĩ ghi nhật ký chứ không ghi bình thường',
      'biện pháp chưa thực hiện vẫn ghi chưa thực hiện chứ không ghi đã phòng ngừa',
      'bàn giao thiếu thông tin nguy kịch ghi cảnh báo chứ không ghi đã bàn giao đầy đủ',
      'chưa đo được mức cải thiện kết cục nhờ hệ thống thì ghi chưa đo',
      'Cổng vào giai đoạn 22',
      'đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở cấp cứu và hồi sức tích cực khép kín',
      'Cổng ra giai đoạn 22',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 22, ghi rõ kiểm chứng khi triển khai', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai phân loại ưu tiên tự động, bảng theo dõi khoa cấp cứu, phiếu theo dõi hồi sức điện tử hay đo lường chất lượng cấp cứu chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành năng lực cấp cứu, không khai residual chưa đóng thành tính năng đã có',
      'Quyết định 01/2008/QĐ-BYT ban hành Quy chế cấp cứu, hồi sức tích cực và chống độc cùng văn bản sửa đổi, bổ sung còn hiệu lực: tổ chức khoa cấp cứu, khoa hồi sức tích cực - chống độc theo hạng bệnh viện, cấp cứu liên tục 24/24 giờ và phân loại tình trạng người bệnh theo mức độ ưu tiên cấp cứu đúng quy chế, kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký và triển khai',
      'đánh giá, phân loại và thực hiện biện pháp cấp cứu thích hợp theo mức độ ưu tiên đến khi người bệnh qua khỏi tình trạng nguy kịch, kiểm chứng lại nguyên văn điều khoản tại thời điểm triển khai, không suy diễn điều khoản chưa đối chiếu',
      'Thông tư 51/2017/TT-BYT hướng dẫn phòng, chẩn đoán và xử trí phản vệ cùng văn bản sửa đổi, bổ sung còn hiệu lực: phát hiện sớm, xử trí khẩn cấp tại chỗ, adrenalin là thuốc thiết yếu hàng đầu và theo dõi liên tục sau xử trí đúng hướng dẫn, hộp thuốc cấp cứu phản vệ sẵn có tại nơi sử dụng thuốc',
      'Thông tư 14/2014/TT-BYT quy định việc chuyển tuyến giữa các cơ sở khám bệnh, chữa bệnh cùng văn bản sửa đổi, bổ sung còn hiệu lực và Thông tư 01/2025/TT-BYT về phiếu chuyển cơ sở khám bệnh, chữa bệnh bảo hiểm y tế: điều kiện, thủ tục và biểu mẫu chuyển tuyến đúng quy định, kiểm chứng lại văn bản còn hiệu lực tại thời điểm triển khai',
      'Thông tư 16/2018/TT-BYT về kiểm soát nhiễm khuẩn trong các cơ sở khám bệnh, chữa bệnh cùng văn bản sửa đổi, bổ sung còn hiệu lực: vệ sinh tay, phòng ngừa chuẩn, chăm sóc ống thông và phòng ngừa nhiễm khuẩn liên quan thiết bị xâm lấn đúng quy trình kiểm soát nhiễm khuẩn',
      'Thông tư 43/2018/TT-BYT hướng dẫn phòng ngừa sự cố y khoa trong các cơ sở khám bệnh, chữa bệnh: nhận diện, báo cáo và phân tích sự cố hồi sức đúng quy định, không giấu sự cố',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: dữ liệu theo dõi người bệnh nguy kịch là dữ liệu sức khỏe nhạy cảm, chỉ hiện cho vai trò điều trị',
      'Mọi căn cứ pháp lý nêu trong tài liệu này phải kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký và triển khai, không suy diễn điều khoản chưa đối chiếu nguyên văn',
      'không áp dụng văn bản đã bị thay thế như còn hiệu lực',
      'không khai quy chế cấp cứu chưa đối chiếu thành năng lực đã chứng minh',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const needle of [
      'Quy chế cấp cứu, hồi sức tích cực và chống độc',
      'Hành nghề và phạm vi cấp cứu',
      'Phản vệ và thuốc cấp cứu',
      'Hồ sơ bệnh án và phiếu theo dõi hồi sức điện tử',
      'Chuyển tuyến và bảo hiểm y tế cấp cứu',
      'Kiểm soát nhiễm khuẩn trong hồi sức',
      'Sự cố y khoa liên quan cấp cứu, hồi sức',
      'Quản lý chất lượng cấp cứu, hồi sức tích cực',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng tuyên bố phân loại ưu tiên qua hệ thống khi người bệnh đến cấp cứu không có mốc thời gian và mức độ nặng vẫn ghi đã tiếp nhận, người bệnh nặng nhất chờ vượt ngưỡng không cảnh báo vẫn ghi đạt, hoặc dữ liệu phân loại còn dòng ZZFAKE',
      'dừng tuyên bố hồi sức theo phác đồ qua hệ thống khi can thiệp chưa làm vẫn ghi đã hồi sức, mốc thời gian cấp cứu ghi lùi không dấu vết, phản vệ không ghi thời điểm tiêm adrenalin vẫn ghi đạt, hoặc dữ liệu hồi sức còn dòng ZZFAKE',
      'dừng tuyên bố phiếu theo dõi hồi sức điện tử qua hệ thống khi chỉ số bất thường không xử trí vẫn ghi bình thường, thuốc vận mạch điều chỉnh không ghi người điều chỉnh, ghi chép sửa xóa mất bản gốc, hoặc dữ liệu hồi sức tích cực còn dòng ZZFAKE',
      'dừng tuyên bố an toàn hồi sức qua hệ thống khi biện pháp phòng ngừa chưa làm vẫn ghi đã phòng ngừa, thuốc nguy cơ cao không đối chiếu vẫn ghi an toàn, sự cố hồi sức không báo cáo vẫn tuyên bố an toàn, hoặc dữ liệu an toàn hồi sức còn dòng ZZFAKE',
      'dừng tuyên bố bàn giao cấp cứu qua hệ thống khi bàn giao thiếu thông tin nguy kịch vẫn ghi đầy đủ, chuyển tuyến không liên hệ cơ sở nhận vẫn ghi đã chuyển, lý do chuyển tuyến ghi sai sự thật, hoặc dữ liệu chuyển tuyến còn dòng ZZFAKE',
      'dừng mở rộng cấp cứu và hồi sức tích cực khép kín khi sự cố cấp cứu nghiêm trọng chưa báo cáo vẫn tuyên bố an toàn cấp cứu, chỉ số không rõ định nghĩa và mẫu số, sự cố lặp lại không hành động khắc phục, hoặc khiếu nại cấp cứu chưa xử lý vẫn tuyên bố chất lượng cấp cứu tốt',
      'Giai đoạn 22 không tạo quyền tuyên bố mới',
      'một kỳ chỉ số chất lượng cấp cứu đẹp không thành cam kết mọi ca cấp cứu đều đạt',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('không bịa số liệu thị trường, giá bán, tuân thủ, khách hàng, không CJK, tiếng Việt có dấu', () => {
    expect(doc).not.toMatch(/\d+\s*%\s*thị phần/);
    expect(doc).not.toMatch(/doanh thu\s+(đạt|khoảng|hơn)?\s*\d/);
    expect(doc).not.toMatch(/\d+\s*bệnh viện (khách hàng|đang dùng|đã triển khai)/);
    expect(doc).not.toMatch(/giá bán\s+(là|khoảng|chỉ)?\s*\d/);
    for (const banned of [
      'pilot đạt 100/100',
      'đã vận hành thật tại bệnh viện khách hàng',
      'đã ký hợp đồng với bệnh viện',
      'cam kết ngày ký hợp đồng là',
      'cam kết mức dịch vụ đã đạt',
      'đã đạt chứng nhận an toàn thông tin',
      'đã nối VNeID thành công',
      'đã đạt kiểm định chất lượng bệnh viện',
      'cam kết không còn tử vong tại khoa cấp cứu bệnh viện khách hàng',
      'cam kết không còn người bệnh cấp cứu chờ lâu tại bệnh viện khách hàng',
      'cam kết giảm thời gian nằm hồi sức tại bệnh viện khách hàng',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 22',
      'cấp cứu và hồi sức tích cực khép kín',
      'phân loại ưu tiên',
      'ổn định ban đầu',
      'hồi sức tích cực',
      'phiếu theo dõi hồi sức điện tử',
      'chuyển tuyến',
      'bàn giao cấp cứu',
      'chất lượng cấp cứu',
      'Phê duyệt đồng bộ dot-3274',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
