import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3267 planning kinh doanh giai đoạn 21 trên nền V2.2
 * cbbfe90d7, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu hai mươi giai đoạn để chọn chủ đề chưa trùng
 * là điều dưỡng và chăm sóc người bệnh khép kín, đối chiếu sổ pilot
 * 99+1+0, residual dot-3263 chưa residual nào đóng, chốt GO có điều
 * kiện và NO-GO năm tuyên bố dot-3264, rà soát ZZFAKE dot-3251 đã
 * bịt bốn mươi bảy dạng phá hoại hình thức nữa nhưng tồn đọng
 * synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo
 * và nội dung RS2_SQL còn chặn chạy thật, Thông tư 31/2021/TT-BYT
 * hoạt động điều dưỡng thay thế Thông tư 07/2011/TT-BYT, Luật Khám
 * bệnh, chữa bệnh 15/2023/QH15, Thông tư 16/2018/TT-BYT kiểm soát
 * nhiễm khuẩn, Thông tư 43/2018/TT-BYT phòng ngừa sự cố y khoa,
 * Thông tư 18/2020/TT-BYT dinh dưỡng bệnh viện, Luật Bảo vệ dữ liệu
 * cá nhân 91/2025/QH15 và mẫu VNPT HIS, Viettel HIS, FPT eHospital,
 * Epic, Oracle Health, Bahmni; căn cứ pháp lý phải kiểm chứng lại
 * văn bản còn hiệu lực khi triển khai)
 * → Review (senior tự phê duyệt chi tiết giai đoạn 21 điều dưỡng và
 * chăm sóc người bệnh khép kín) → Development (chỉ tài liệu planning
 * giai đoạn 21, một dòng chỉ mục đồng bộ trong planning dot-3102 và
 * khóa này, không sửa mã sản phẩm) → Testing (khóa này: số pilot
 * khớp sổ, đủ sáu bước 21.1 đến 21.6 gắn toàn bộ P0/P1/P2, DOD đo
 * được, rủi ro pháp lý Việt Nam từng bước, cổng vào/ra, cấm bịa số
 * liệu thị trường, giá bán, tuân thủ và khách hàng, tiếng Việt có
 * dấu; không đăng nhập, không gửi dữ liệu ghi, không dựng bản mới)
 * → Review (pilot không thay UAT, nghiệm thu P1/P2 và điều kiện
 * thoát giai đoạn 4 đến 20, PASS* không nâng thành PASS sạch,
 * degrade không thành dữ liệu thật, bịt dạng phá hoại hình thức
 * ZZFAKE không thành lần dọn thật, bảng phân công chăm sóc không
 * thành chăm sóc đã thực hiện, phiếu chăm sóc ghi đủ không thành
 * người bệnh đã được chăm sóc tốt)
 * → Publishing (ghi nhận trên nhánh riêng chờ parent; không tự hợp
 * nhất, không tự đẩy, không sang cổng khác khi người dùng chưa đồng
 * ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-phase21-dot3267.md');
const index = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3263.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3264.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3251.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

describe('dot3267 đồng bộ pilot và chi tiết giai đoạn 21 điều dưỡng và chăm sóc người bệnh khép kín', () => {
  it('nền đồng bộ, phạm vi một cổng, tài liệu nền và dòng chỉ mục tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3267',
      'Nền `V2.2` tại `cbbfe90d7`',
      'nhánh `dot-3267-business-planning`',
      'chỉ tài liệu planning và khóa kiểm thử dot3267 (`tests/unit/dot3267-business-planning-phase21.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      '461/461 mục',
      'docs/planning-kinh-doanh-dot3102.md',
      'docs/planning-kinh-doanh-phase20-dot3260.md',
      'cổng quản trị chưa phải phân hệ điều dưỡng lâm sàng, chưa có phiếu chăm sóc điện tử, bảng phân công chăm sóc hay bàn giao ca điện tử đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3263.md',
      'docs/demo-gonogo-screenshots-dot3264.md',
      'docs/zzfake-verify-readonly-dot3251.md',
      'docs/decisions-vn-group34.md',
      'docs/ux-redesign-senior-approve.md',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
    expect(existsSync(join(appRoot, 'tests/unit/dot3267-business-planning-phase21.test.ts'))).toBe(true);
    for (const needle of [
      'Đồng bộ dot-3267',
      'giai đoạn 21 điều dưỡng và chăm sóc người bệnh khép kín',
      'docs/planning-kinh-doanh-phase21-dot3267.md',
      'tests/unit/dot3267-business-planning-phase21.test.ts',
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
      'Residual dot-3263 kết luận chưa residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `cbbfe90d7` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3264, đồng thời NO-GO năm tuyên bố',
      'tuyên bố bộ ảnh final25 đã PASS trọn vòng gồm phiên rảnh hay là ảnh của chính cơ sở `cbbfe90d7`',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 21, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12, giai đoạn 13, giai đoạn 14, giai đoạn 15, giai đoạn 16, giai đoạn 17, giai đoạn 18, giai đoạn 19 hay giai đoạn 20',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh phân công chăm sóc, kế hoạch chăm sóc, phiếu chăm sóc điện tử, bàn giao ca điện tử hay đo lường chất lượng chăm sóc đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3251 đã bịt bốn mươi bảy dạng phá hoại hình thức nữa nhưng tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ tổ chức điều dưỡng và phân công chăm sóc, hồ sơ nhận định và kế hoạch chăm sóc, hồ sơ thực hiện chăm sóc và theo dõi tại giường, hồ sơ an toàn chăm sóc và bàn giao ca, hồ sơ dinh dưỡng, giáo dục sức khỏe và xuất viện hay hồ sơ đo lường chất lượng chăm sóc ở bất kỳ bước giai đoạn 21 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 21 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    for (const step of [
      '21.1 Tổ chức điều dưỡng, phân công chăm sóc theo mức độ phụ thuộc và ca trực',
      '21.2 Nhận định điều dưỡng, chẩn đoán điều dưỡng và kế hoạch chăm sóc cá thể hóa',
      '21.3 Thực hiện chăm sóc, theo dõi dấu hiệu sinh tồn, y lệnh chăm sóc và ghi phiếu chăm sóc điện tử',
      '21.4 An toàn chăm sóc: phòng té ngã, loét tỳ đè, nhiễm khuẩn, nhận diện người bệnh và bàn giao ca có cấu trúc',
      '21.5 Chăm sóc dinh dưỡng, phục hồi chức năng, giáo dục sức khỏe và chuẩn bị xuất viện',
      '21.6 Đo lường chất lượng chăm sóc, sự cố liên quan chăm sóc, hài lòng và cải tiến',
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
      'Giai đoạn 21 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu Viettel HIS quản lý khoa, phòng và báo cáo tổng hợp, Epic danh sách công việc cá nhân cho điều dưỡng theo ca, VNPT HIS quản lý tổng thể tiếp nhận đến xuất viện, Oracle Health cấu hình sâu theo cơ sở cho đơn nguyên chăm sóc',
      'mẫu Epic danh sách công việc cá nhân cho nhiệm vụ chăm sóc đến hạn, Oracle Health dữ liệu hợp nhất cho y lệnh và ghi chép tại giường, Viettel HIS báo cáo tổng hợp cho thực hiện chăm sóc, Bahmni và OpenMRS thành phần dùng chung thống nhất cho phiếu chăm sóc',
      'không phải cam kết ngày tháng',
      'không hứa ngày không còn té ngã, ngày không còn loét tỳ đè, ngày đạt mức hài lòng nào hay ngày giảm thời gian nằm viện nào khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 21 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0',
      'Cổng vào giai đoạn 21 (điều kiện bắt đầu, thiếu một mục là chưa mở điều dưỡng khép kín)',
      'Điều kiện thoát giai đoạn: tổ chức điều dưỡng, phân công chăm sóc theo mức độ phụ thuộc và ca trực, nhận định điều dưỡng, chẩn đoán điều dưỡng và kế hoạch chăm sóc cá thể hóa, thực hiện chăm sóc, theo dõi dấu hiệu sinh tồn, y lệnh chăm sóc và ghi phiếu chăm sóc điện tử, an toàn chăm sóc từ phòng té ngã, loét tỳ đè, nhiễm khuẩn, nhận diện người bệnh đến bàn giao ca có cấu trúc, chăm sóc dinh dưỡng, phục hồi chức năng, giáo dục sức khỏe và chuẩn bị xuất viện, đo lường chất lượng chăm sóc, sự cố liên quan chăm sóc, hài lòng và cải tiến đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3267 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho điều dưỡng giai đoạn 21',
      'không bán một phiếu chăm sóc điện tử đẹp đứng một mình',
      'bán năng lực chăm sóc khép kín từ phân công điều dưỡng theo mức độ phụ thuộc của người bệnh, nhận định và kế hoạch chăm sóc cá thể hóa, thực hiện nhiệm vụ chăm sóc có đối chiếu người bệnh, theo dõi dấu hiệu sinh tồn và cảnh báo sớm, phòng ngừa té ngã, loét tỳ đè và nhiễm khuẩn, bàn giao ca có cấu trúc, dinh dưỡng và giáo dục sức khỏe, đến đo lường chất lượng chăm sóc dựa trên hồ sơ thật đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 21 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'phân công vượt định mức bệnh viện đã phê duyệt ghi cảnh báo và phê duyệt của điều dưỡng trưởng chứ không xếp lặng lẽ',
      'nhận định chưa làm vẫn ghi chưa làm chứ không ghi đã đánh giá',
      'nhiệm vụ chưa làm, làm muộn hoặc người bệnh từ chối ghi lý do chứ không ghi đã thực hiện',
      'giá trị bất thường có xử trí và báo bác sĩ ghi nhật ký chứ không ghi bình thường',
      'biện pháp chưa thực hiện vẫn ghi chưa thực hiện chứ không ghi đã phòng ngừa',
      'hướng dẫn chưa trao vẫn ghi chưa trao chứ không ghi đã giáo dục sức khỏe',
      'chưa đo được mức giảm sự cố hay cải thiện hài lòng nhờ hệ thống thì ghi chưa đo',
      'Cổng vào giai đoạn 21',
      'đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở điều dưỡng khép kín',
      'Cổng ra giai đoạn 21',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 21, ghi rõ kiểm chứng khi triển khai', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai phiếu chăm sóc điện tử, phân công chăm sóc tự động, cảnh báo sớm dấu hiệu sinh tồn hay đo lường chất lượng chăm sóc chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành năng lực điều dưỡng, không khai residual chưa đóng thành tính năng đã có',
      'Thông tư 31/2021/TT-BYT quy định hoạt động điều dưỡng trong bệnh viện, hiệu lực từ ngày 27/02/2022 và thay thế Thông tư 07/2011/TT-BYT, cùng văn bản sửa đổi, bổ sung còn hiệu lực: nhiệm vụ chuyên môn chăm sóc điều dưỡng, tổ chức hoạt động điều dưỡng và nhiệm vụ các chức danh đúng quy định, kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký và triển khai',
      'chăm sóc người bệnh theo quy trình điều dưỡng gồm nhận định, lập kế hoạch, thực hiện và đánh giá kết quả chăm sóc, kiểm chứng lại nguyên văn điều khoản tại thời điểm triển khai, không suy diễn điều khoản chưa đối chiếu',
      'Thông tư 16/2018/TT-BYT về kiểm soát nhiễm khuẩn trong các cơ sở khám bệnh, chữa bệnh cùng văn bản sửa đổi, bổ sung còn hiệu lực: vệ sinh tay, phòng ngừa chuẩn và chăm sóc ống thông, vết thương đúng quy trình kiểm soát nhiễm khuẩn',
      'Thông tư 43/2018/TT-BYT hướng dẫn phòng ngừa sự cố y khoa trong các cơ sở khám bệnh, chữa bệnh: nhận diện, báo cáo và phân tích sự cố liên quan chăm sóc đúng quy định, không giấu sự cố',
      'Thông tư 18/2020/TT-BYT quy định về hoạt động dinh dưỡng trong bệnh viện cùng văn bản sửa đổi, bổ sung còn hiệu lực: đánh giá tình trạng dinh dưỡng, chỉ định chế độ ăn và trách nhiệm phối hợp của điều dưỡng đúng quy định, kiểm chứng lại văn bản còn hiệu lực tại thời điểm triển khai',
      'Thông tư 19/2013/TT-BYT hướng dẫn quản lý chất lượng dịch vụ khám bệnh, chữa bệnh tại bệnh viện cùng văn bản sửa đổi, bổ sung còn hiệu lực: đo lường, đánh giá và cải tiến chất lượng chăm sóc đúng quy định, kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: nhận định chăm sóc là dữ liệu sức khỏe nhạy cảm, chỉ hiện cho vai trò điều trị',
      'Mọi căn cứ pháp lý nêu trong tài liệu này phải kiểm chứng lại văn bản còn hiệu lực tại thời điểm ký và triển khai, không suy diễn điều khoản chưa đối chiếu nguyên văn',
      'không áp dụng văn bản đã bị thay thế như còn hiệu lực',
      'không khai quy chế điều dưỡng chưa đối chiếu thành năng lực đã chứng minh',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const needle of [
      'Hoạt động điều dưỡng trong bệnh viện',
      'Hành nghề và phạm vi chăm sóc',
      'Hồ sơ bệnh án và phiếu chăm sóc điện tử',
      'Kiểm soát nhiễm khuẩn trong chăm sóc',
      'Sự cố y khoa liên quan chăm sóc',
      'Dinh dưỡng trong bệnh viện',
      'Quản lý chất lượng chăm sóc',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng tuyên bố phân công chăm sóc qua hệ thống khi người bệnh nội trú không có điều dưỡng chịu trách nhiệm vẫn ghi đã phân công, điều dưỡng ngoài phạm vi hành nghề vẫn nhận nhiệm vụ, hoặc dữ liệu phân công còn dòng ZZFAKE',
      'dừng tuyên bố kế hoạch chăm sóc qua hệ thống khi nhận định sao chép hàng loạt không cá thể hóa vẫn ghi đạt, người bệnh nguy cơ cao không kế hoạch phòng ngừa vẫn ghi an toàn, hoặc dữ liệu kế hoạch chăm sóc còn dòng ZZFAKE',
      'dừng tuyên bố phiếu chăm sóc điện tử qua hệ thống khi nhiệm vụ chưa làm vẫn ghi đã thực hiện, dấu hiệu sinh tồn bất thường không xử trí vẫn ghi bình thường, ghi chép sửa xóa mất bản gốc, hoặc dữ liệu phiếu chăm sóc còn dòng ZZFAKE',
      'dừng tuyên bố an toàn chăm sóc qua hệ thống khi biện pháp phòng ngừa chưa làm vẫn ghi đã phòng ngừa, bàn giao ca thiếu người bệnh nguy cơ cao vẫn ghi đầy đủ, sự cố chăm sóc không báo cáo vẫn tuyên bố an toàn, hoặc dữ liệu bàn giao ca còn dòng ZZFAKE',
      'dừng tuyên bố giáo dục sức khỏe, chuẩn bị xuất viện qua hệ thống khi hướng dẫn chưa trao vẫn ghi đã hướng dẫn, chế độ ăn lệch y lệnh không giải trình, người bệnh xuất viện không lịch tái khám vẫn ghi đầy đủ, hoặc dữ liệu xuất viện còn dòng ZZFAKE',
      'dừng mở rộng điều dưỡng khép kín khi sự cố chăm sóc nghiêm trọng chưa báo cáo vẫn tuyên bố an toàn chăm sóc, chỉ số không rõ định nghĩa và mẫu số, sự cố lặp lại không hành động khắc phục, hoặc khiếu nại chăm sóc chưa xử lý vẫn tuyên bố chất lượng chăm sóc tốt',
      'Giai đoạn 21 không tạo quyền tuyên bố mới',
      'một kỳ chỉ số chất lượng chăm sóc đẹp không thành cam kết mọi ca chăm sóc đều đạt',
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
      'cam kết không còn té ngã tại bệnh viện khách hàng',
      'cam kết không còn loét tỳ đè tại bệnh viện khách hàng',
      'cam kết giảm thời gian nằm viện tại bệnh viện khách hàng',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 21',
      'điều dưỡng và chăm sóc người bệnh khép kín',
      'phân công chăm sóc',
      'kế hoạch chăm sóc cá thể hóa',
      'dấu hiệu sinh tồn',
      'phiếu chăm sóc điện tử',
      'bàn giao ca có cấu trúc',
      'giáo dục sức khỏe',
      'chất lượng chăm sóc',
      'Phê duyệt đồng bộ dot-3267',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
