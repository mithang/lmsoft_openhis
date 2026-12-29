import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3283 planning kinh doanh giai đoạn 23 trên nền V2.2
 * aede682b5, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu hai mươi hai giai đoạn để chọn chủ đề chưa
 * trùng là sản khoa, sơ sinh và nhi khoa khép kín, đối chiếu sổ pilot
 * 99+1+0, residual dot-3277 chưa residual nào đóng, chốt GO có điều
 * kiện và NO-GO năm tuyên bố dot-3280, rà soát ZZFAKE dot-3251 đã
 * bịt bốn mươi bảy dạng phá hoại hình thức nữa nhưng tồn đọng
 * synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo
 * và nội dung RS2_SQL còn chặn chạy thật, Quyết định 4620/QĐ-BYT
 * hướng dẫn quốc gia chăm sóc sức khỏe sinh sản, Luật Khám bệnh,
 * chữa bệnh 15/2023/QH15, Nghị định 104/2016/NĐ-CP và Thông tư
 * 34/2018/TT-BYT tiêm chủng, Luật Trẻ em 102/2016/QH13, Nghị định
 * 100/2014/NĐ-CP bảo vệ nuôi con bằng sữa mẹ, Thông tư
 * 16/2018/TT-BYT kiểm soát nhiễm khuẩn, Thông tư 43/2018/TT-BYT
 * phòng ngừa sự cố y khoa, Luật Bảo vệ dữ liệu cá nhân
 * 91/2025/QH15 và mẫu VNPT HIS, Viettel HIS, FPT eHospital, Epic,
 * Oracle Health, Bahmni; căn cứ pháp lý phải kiểm chứng lại văn bản
 * còn hiệu lực khi triển khai)
 * → Review (senior tự phê duyệt chi tiết giai đoạn 23 sản khoa, sơ
 * sinh và nhi khoa khép kín) → Development (chỉ tài liệu planning
 * giai đoạn 23 và khóa này, không sửa mã sản phẩm) → Testing (khóa
 * này: số pilot khớp sổ, đủ sáu bước 23.1 đến 23.6 gắn toàn bộ
 * P0/P1/P2, DOD đo được, rủi ro pháp lý Việt Nam từng bước, cổng
 * vào/ra, cấm bịa số liệu thị trường, giá bán, tuân thủ và khách
 * hàng, tiếng Việt có dấu; không đăng nhập, không gửi dữ liệu ghi,
 * không dựng bản mới)
 * → Review (pilot không thay UAT, nghiệm thu P1/P2 và điều kiện
 * thoát giai đoạn 4 đến 22, PASS* không nâng thành PASS sạch,
 * degrade không thành dữ liệu thật, bịt dạng phá hoại hình thức
 * ZZFAKE không thành lần dọn thật, hồ sơ quản lý thai kỳ ghi đủ
 * không thành thai phụ đã được quản lý an toàn, biểu đồ chuyển dạ
 * vẽ đẹp không thành cuộc đẻ an toàn, sổ tiêm chủng điện tử không
 * thành trẻ đã được tiêm chủng đầy đủ)
 * → Publishing (ghi nhận trên nhánh riêng chờ parent; không tự hợp
 * nhất, không tự đẩy, không sang cổng khác khi người dùng chưa đồng
 * ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-phase23-dot3283.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3277.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3280.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3251.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

describe('dot3283 đồng bộ pilot và chi tiết giai đoạn 23 sản khoa, sơ sinh và nhi khoa khép kín', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3283',
      'Nền `V2.2` tại `aede682b5`',
      'nhánh `dot-3283-business-planning`',
      'chỉ tài liệu planning và khóa kiểm thử dot3283 (`tests/unit/dot3283-business-planning-phase23.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      '461/461 mục',
      'docs/planning-kinh-doanh-dot3102.md',
      'docs/planning-kinh-doanh-phase22-dot3274.md',
      'cổng quản trị chưa phải phân hệ sản khoa, sơ sinh hay nhi khoa lâm sàng, chưa có hồ sơ quản lý thai kỳ, biểu đồ chuyển dạ hay hồ sơ tiêm chủng trẻ em đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3277.md',
      'docs/demo-gonogo-screenshots-dot3280.md',
      'docs/zzfake-verify-readonly-dot3251.md',
      'docs/decisions-vn-group34.md',
      'docs/ux-redesign-senior-approve.md',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
    expect(existsSync(join(appRoot, 'tests/unit/dot3283-business-planning-phase23.test.ts'))).toBe(true);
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
      'Residual dot-3277 kết luận chưa residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `aede682b5` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3280, đồng thời NO-GO năm tuyên bố',
      'tuyên bố bản của cơ sở `cedfe23c8` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final27 là ảnh của chính cơ sở `cedfe23c8`',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 23, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12, giai đoạn 13, giai đoạn 14, giai đoạn 15, giai đoạn 16, giai đoạn 17, giai đoạn 18, giai đoạn 19, giai đoạn 20, giai đoạn 21 hay giai đoạn 22',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh hồ sơ quản lý thai kỳ, biểu đồ chuyển dạ, hồ sơ sơ sinh gắn mẹ, sổ tiêm chủng điện tử hay đo lường chất lượng sản nhi đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3251 đã bịt bốn mươi bảy dạng phá hoại hình thức nữa nhưng tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ quản lý thai kỳ và sàng lọc trước sinh, hồ sơ chuyển dạ, đỡ đẻ và xử trí tai biến sản khoa, hồ sơ chăm sóc sơ sinh và sàng lọc sơ sinh, hồ sơ nhi khoa, tiêm chủng và theo dõi tăng trưởng, hồ sơ an toàn mẹ và bé hay hồ sơ đo lường chất lượng sản nhi ở bất kỳ bước giai đoạn 23 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 23 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    for (const step of [
      '23.1 Quản lý thai kỳ, khám thai và sàng lọc trước sinh',
      '23.2 Chuyển dạ, đỡ đẻ, mổ lấy thai và xử trí tai biến sản khoa',
      '23.3 Chăm sóc sơ sinh, hồi sức sơ sinh và sàng lọc sơ sinh',
      '23.4 Nhi khoa: khám, điều trị, tiêm chủng và theo dõi tăng trưởng phát triển',
      '23.5 An toàn mẹ và bé: nhận dạng, phòng ngừa nhiễm khuẩn, dinh dưỡng và nuôi con bằng sữa mẹ',
      '23.6 Đo lường chất lượng sản nhi, tử vong mẹ và trẻ, báo cáo và cải tiến',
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
      'Giai đoạn 23 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu VNPT HIS quản lý tổng thể tiếp nhận đến xuất viện, FPT eHospital hàng đợi thông minh cho lịch khám thai, Oracle Health dòng thời gian hợp nhất thai kỳ, Epic danh sách công việc theo vai trò cho thai phụ nguy cơ cao',
      'mẫu Epic hồ sơ trẻ sơ sinh gắn với hồ sơ mẹ, Oracle Health phiếu theo dõi sơ sinh hợp nhất dòng thời gian, Viettel HIS báo cáo tổng hợp cho hoạt động sơ sinh, Bahmni và OpenMRS thành phần dùng chung thống nhất cho phiếu theo dõi sơ sinh',
      'không phải cam kết ngày tháng',
      'không hứa ngày không còn tử vong mẹ, ngày không còn tử vong sơ sinh, ngày đạt mức hài lòng nào hay ngày giảm tỷ lệ mổ lấy thai nào khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 23 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0',
      'Cổng vào giai đoạn 23 (điều kiện bắt đầu, thiếu một mục là chưa mở sản khoa, sơ sinh và nhi khoa khép kín)',
      'Điều kiện thoát giai đoạn: quản lý thai kỳ, khám thai và sàng lọc trước sinh, chuyển dạ, đỡ đẻ, mổ lấy thai và xử trí tai biến sản khoa, chăm sóc sơ sinh, hồi sức sơ sinh và sàng lọc sơ sinh, nhi khoa, tiêm chủng và theo dõi tăng trưởng phát triển, an toàn mẹ và bé từ nhận dạng, phòng ngừa nhiễm khuẩn đến dinh dưỡng và nuôi con bằng sữa mẹ, đo lường chất lượng sản nhi, tử vong mẹ và trẻ, báo cáo và cải tiến đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3283 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho sản khoa, sơ sinh và nhi khoa giai đoạn 23',
      'không bán một biểu đồ chuyển dạ đẹp đứng một mình',
      'bán năng lực sản khoa, sơ sinh và nhi khoa khép kín từ quản lý thai kỳ có phân loại nguy cơ, chuyển dạ và đỡ đẻ có biểu đồ chuyển dạ truy vết được, chăm sóc và sàng lọc sơ sinh gắn đúng mẹ, nhi khoa và tiêm chủng theo lịch, an toàn mẹ và bé từ nhận dạng đến nuôi con bằng sữa mẹ, đến đo lường chất lượng sản nhi dựa trên hồ sơ thật đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 23 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'thai phụ nguy cơ cao chưa có kế hoạch xử trí vẫn ghi chưa có kế hoạch chứ không ghi đã quản lý an toàn',
      'diễn biến chuyển dạ bất thường có xử trí và báo bác sĩ ghi nhật ký chứ không ghi bình thường',
      'trẻ chưa sàng lọc sơ sinh vẫn ghi chưa sàng lọc chứ không ghi đã sàng lọc',
      'trẻ chưa tiêm mũi đến hạn vẫn ghi chưa tiêm chứ không ghi đã tiêm đủ',
      'đối chiếu nhận dạng mẹ và bé không khớp ghi cảnh báo chứ không ghi đã bàn giao',
      'biện pháp phòng ngừa nhiễm khuẩn chưa thực hiện vẫn ghi chưa thực hiện chứ không ghi đã phòng ngừa',
      'chưa đo được mức cải thiện kết cục nhờ hệ thống thì ghi chưa đo',
      'Cổng vào giai đoạn 23',
      'đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở sản khoa, sơ sinh và nhi khoa khép kín',
      'Cổng ra giai đoạn 23',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 23, ghi rõ kiểm chứng khi triển khai', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai hồ sơ quản lý thai kỳ, biểu đồ chuyển dạ, hồ sơ sơ sinh gắn mẹ, sổ tiêm chủng điện tử hay đo lường chất lượng sản nhi chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành năng lực sản nhi, không khai residual chưa đóng thành tính năng đã có',
      'Quyết định 4620/QĐ-BYT ban hành Hướng dẫn quốc gia về các dịch vụ chăm sóc sức khỏe sinh sản cùng văn bản sửa đổi, bổ sung còn hiệu lực: khám thai, sàng lọc trước sinh và quản lý thai kỳ nguy cơ cao đúng hướng dẫn quốc gia, kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký và triển khai, không áp dụng văn bản đã bị thay thế như còn hiệu lực',
      'dịch vụ phá thai, hỗ trợ sinh sản chỉ thực hiện khi cơ sở đủ điều kiện và được cấp phép đúng phạm vi, không khai dịch vụ ngoài giấy phép thành tính năng đã có',
      'Quy định cấp giấy chứng sinh và giấy báo tử còn hiệu lực: giấy chứng sinh cấp đúng trẻ, đúng mẹ, đúng thời điểm sinh, kiểm chứng lại văn bản còn hiệu lực tại thời điểm triển khai, không suy diễn điều khoản chưa đối chiếu',
      'Nghị định 104/2016/NĐ-CP quy định về hoạt động tiêm chủng và Thông tư 34/2018/TT-BYT quy định chi tiết một số điều của nghị định này cùng văn bản sửa đổi, bổ sung còn hiệu lực: khám sàng lọc trước tiêm, theo dõi sau tiêm, ghi chép và báo cáo phản ứng sau tiêm chủng đúng quy định, kiểm chứng lại văn bản còn hiệu lực tại thời điểm triển khai',
      'Nghị định 100/2014/NĐ-CP về kinh doanh, sử dụng các sản phẩm dinh dưỡng dùng cho trẻ nhỏ, bình bú và vú giả cùng văn bản sửa đổi, bổ sung còn hiệu lực: không quảng cáo, tiếp thị sữa thay thế sữa mẹ trái quy định tại cơ sở, bảo vệ nuôi con bằng sữa mẹ đúng quy định',
      'Thông tư 16/2018/TT-BYT về kiểm soát nhiễm khuẩn trong các cơ sở khám bệnh, chữa bệnh cùng văn bản sửa đổi, bổ sung còn hiệu lực: vệ sinh tay, phòng ngừa chuẩn, chăm sóc rốn trẻ sơ sinh, vết mổ lấy thai và phòng ngừa nhiễm khuẩn sau sinh đúng quy trình kiểm soát nhiễm khuẩn',
      'Thông tư 43/2018/TT-BYT hướng dẫn phòng ngừa sự cố y khoa trong các cơ sở khám bệnh, chữa bệnh: nhận diện, báo cáo và phân tích sự cố sản khoa, sơ sinh, nhi khoa đúng quy định, không giấu sự cố trao nhầm trẻ hay tai biến sản khoa',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: dữ liệu sức khỏe thai phụ, sản phụ và trẻ em là dữ liệu nhạy cảm, chỉ hiện cho vai trò điều trị và người đại diện hợp pháp',
      'Mọi căn cứ pháp lý nêu trong tài liệu này phải kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký và triển khai, không suy diễn điều khoản chưa đối chiếu nguyên văn',
      'không áp dụng văn bản đã bị thay thế như còn hiệu lực',
      'không khai quy chế sản nhi chưa đối chiếu thành năng lực đã chứng minh',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const needle of [
      'Chăm sóc sức khỏe sinh sản',
      'Hành nghề và phạm vi sản nhi',
      'Sàng lọc trước sinh và sơ sinh',
      'Giấy chứng sinh và hồ sơ mẹ bé',
      'Tiêm chủng',
      'Quyền trẻ em và dữ liệu trẻ em',
      'Nuôi con bằng sữa mẹ',
      'Kiểm soát nhiễm khuẩn sản nhi',
      'Sự cố y khoa liên quan sản nhi',
      'Chuyển tuyến và bảo hiểm y tế sản nhi',
      'Quản lý chất lượng sản nhi',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng tuyên bố quản lý thai kỳ qua hệ thống khi thai phụ nguy cơ cao không có kế hoạch xử trí vẫn ghi đã quản lý an toàn, kết quả sàng lọc bất thường không tư vấn vẫn ghi bình thường, tuổi thai ghi sai làm lệch mốc sàng lọc vẫn ghi đạt, hoặc dữ liệu thai kỳ còn dòng ZZFAKE',
      'dừng tuyên bố biểu đồ chuyển dạ qua hệ thống khi diễn biến bất thường không xử trí vẫn ghi bình thường, mổ lấy thai không ghi chỉ định và người quyết định vẫn ghi đạt, tai biến sản khoa không ghi thời điểm phát hiện và xử trí vẫn tuyên bố an toàn, hoặc dữ liệu chuyển dạ còn dòng ZZFAKE',
      'dừng tuyên bố hồ sơ sơ sinh qua hệ thống khi trẻ gắn sai hồ sơ mẹ vẫn ghi đúng, trẻ chưa sàng lọc vẫn ghi đã sàng lọc, kết quả sàng lọc bất thường không thông báo gia đình vẫn ghi bình thường, hoặc dữ liệu sơ sinh còn dòng ZZFAKE',
      'dừng tuyên bố sổ tiêm chủng điện tử qua hệ thống khi trẻ chưa tiêm vẫn ghi đã tiêm đủ, phản ứng sau tiêm không ghi và không báo cáo vẫn tuyên bố an toàn tiêm chủng, liều thuốc nhi không ghi căn cứ cân nặng vẫn ghi đạt, hoặc dữ liệu tiêm chủng còn dòng ZZFAKE',
      'dừng tuyên bố an toàn mẹ và bé qua hệ thống khi đối chiếu nhận dạng không khớp vẫn ghi đã bàn giao, biện pháp phòng ngừa nhiễm khuẩn chưa làm vẫn ghi đã phòng ngừa, tiếp thị sữa thay thế sữa mẹ trái quy định vẫn tuyên bố bảo vệ nuôi con bằng sữa mẹ, hoặc dữ liệu an toàn mẹ bé còn dòng ZZFAKE',
      'dừng mở rộng sản khoa, sơ sinh và nhi khoa khép kín khi tử vong mẹ chưa thẩm định vẫn tuyên bố an toàn sản khoa, chỉ số không rõ định nghĩa và mẫu số, sự cố lặp lại không hành động khắc phục, hoặc khiếu nại sản nhi chưa xử lý vẫn tuyên bố chất lượng sản nhi tốt',
      'Giai đoạn 23 không tạo quyền tuyên bố mới',
      'một kỳ chỉ số chất lượng sản nhi đẹp không thành cam kết mọi cuộc đẻ đều an toàn',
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
      'cam kết không còn tử vong mẹ tại bệnh viện khách hàng',
      'cam kết không còn tử vong sơ sinh tại bệnh viện khách hàng',
      'cam kết giảm tỷ lệ mổ lấy thai tại bệnh viện khách hàng',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 23',
      'sản khoa, sơ sinh và nhi khoa khép kín',
      'quản lý thai kỳ',
      'biểu đồ chuyển dạ',
      'sàng lọc sơ sinh',
      'sổ tiêm chủng điện tử',
      'nuôi con bằng sữa mẹ',
      'chất lượng sản nhi',
      'Phê duyệt đồng bộ dot-3283',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
