import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3178 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * bef37a360, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3173 chưa
 * residual nào đóng, chốt GO có điều kiện và NO-GO năm tuyên bố
 * dot-3174, rà soát ZZFAKE chỉ đọc dot-3176 còn khe hở chưa đóng,
 * Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 53, Nghị định
 * 96/2023/NĐ-CP Điều 87, Thông tư 30/2023/TT-BYT về khám chữa bệnh
 * từ xa, Nghị định 98/2021/NĐ-CP về thiết bị y tế và mẫu VNPT HIS,
 * Viettel HIS, FPT eHospital, Epic, Oracle Health) → Review (senior
 * tự phê duyệt chi tiết giai đoạn 10 chăm sóc tại nhà, bệnh viện ảo
 * và liên tục chăm sóc ngoài cơ sở) → Development (chỉ tài liệu
 * planning và khóa này, không sửa mã sản phẩm) → Testing (khóa này:
 * số pilot khớp sổ, đủ sáu bước 10.1 đến 10.6 gắn toàn bộ P0/P1/P2,
 * DOD đo được, rủi ro pháp lý Việt Nam từng bước, cổng vào/ra, cấm
 * bịa số liệu thị trường, giá bán, tuân thủ và khách hàng, tiếng
 * Việt có dấu; không đăng nhập, không gửi dữ liệu ghi, không dựng
 * bản mới) → Review (pilot không thay UAT, nghiệm thu P1/P2 và điều
 * kiện thoát giai đoạn 4 đến 9, PASS* không nâng thành PASS sạch,
 * degrade không thành dữ liệu thật, rà soát ZZFAKE chỉ đọc không
 * thành lần dọn thật, theo dõi từ xa không thành giám sát cấp cứu,
 * khám từ xa không thành khám mọi bệnh ngoài danh mục) →
 * Publishing (ghi nhận trên nhánh riêng chờ parent; không tự hợp
 * nhất, không tự đẩy, không sang cổng khác khi người dùng chưa
 * đồng ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3173.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3174.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3176.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase10Start = doc.indexOf('### Giai đoạn 10');
const section6Start = doc.indexOf('## 6. Tiêu chí hoàn thành đo được');
const phase10 = phase10Start >= 0 && section6Start > phase10Start
  ? doc.slice(phase10Start, section6Start)
  : '';

describe('dot3178 đồng bộ pilot và chi tiết giai đoạn 10 chăm sóc tại nhà, bệnh viện ảo, liên tục chăm sóc ngoài cơ sở', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3178',
      'Nền `V2.2` tại `bef37a360`',
      'nhánh `dot-3178-business-planning`',
      'chỉ tài liệu và khóa kiểm thử dot3178 (`tests/unit/dot3178-business-planning-phase10.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3178-business-planning-phase10.test.ts',
      '461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3173.md',
      'docs/demo-gonogo-screenshots-dot3174.md',
      'docs/zzfake-verify-readonly-dot3176.md',
      'docs/decisions-vn-group34.md',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
    expect(existsSync(join(appRoot, 'tests/unit/dot3178-business-planning-phase10.test.ts'))).toBe(true);
  });

  it('số pilot 99+1+0 khớp sổ, residual, chốt GO/NO-GO và rà soát ZZFAKE, không mở khóa tuyên bố', () => {
    expect(tracker).toContain('99+1+0 = 100');
    expect(norm(residual)).toContain('99+1+0');
    expect(norm(residual)).toContain('chưa residual nào đóng');
    expect(gonogo).toContain('99+1+0 = 100');
    expect(gonogo).toContain('GO có điều kiện');
    expect(gonogo).toContain('NO-GO');
    expect(zzfake).toContain('ZZFAKE');
    for (const needle of [
      'sổ pilot hiện hành vẫn là 99+1+0 = 100',
      '99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc `xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp',
      'Residual dot-3173 kết luận chưa residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `bef37a360` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3174, đồng thời NO-GO năm tuyên bố',
      'tuyên bố final12 đạt toàn bộ hay bản của cơ sở `e39095e47` đã được kiểm tra trực tiếp trọn vòng',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 10, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn 8 hay giai đoạn 9',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh chăm sóc tại nhà, bệnh viện ảo, theo dõi chỉ số từ xa hay điều phối cấp cứu đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3176 chỉ là lớp an toàn chỉ đọc cho bước dọn dữ liệu mẫu trước vận hành thật, còn khe hở hình thức chưa đóng, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ kế hoạch chăm sóc sau xuất viện, hồ sơ theo dõi từ xa, hồ sơ bệnh viện ảo, hồ sơ phục hồi chức năng và chăm sóc giảm nhẹ tại nhà, hồ sơ điều phối chuyển tuyến và cấp cứu hay hồ sơ an toàn chăm sóc ngoài cơ sở ở bất kỳ bước giai đoạn 10 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase10), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 10 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    expect(phase10).not.toBe('');
    for (const step of [
      '10.1 Kế hoạch chăm sóc sau xuất viện và liên tục chăm sóc có chủ sở hữu',
      '10.2 Theo dõi chỉ số từ xa bằng thiết bị y tế kết nối đạt chuẩn lưu hành',
      '10.3 Khám chữa bệnh từ xa và hội chẩn từ xa trong danh mục được phép',
      '10.4 Phục hồi chức năng, chăm sóc giảm nhẹ và chăm sóc cuối đời tại nhà',
      '10.5 Điều phối chuyển tuyến, cấp cứu và vận chuyển liên tục hồ sơ',
      '10.6 An toàn chăm sóc ngoài cơ sở, sự cố và kiểm toán chất lượng tại nhà',
    ]) {
      expect(norm(phase10), step).toContain(step);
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
      'Giai đoạn 10 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu VNPT HIS ứng dụng người bệnh đặt lịch, nhắc lịch và thông báo kết quả, Viettel HIS lịch hẹn khám và hàng đợi, FPT eHospital đăng ký khám qua ứng dụng, Epic danh sách công việc theo vai trò cho việc cần xử lý sau xuất viện',
      'mẫu Epic và Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, FPT eHospital cổng dữ liệu mở và hỗ trợ quyết định lâm sàng, Viettel HIS lộ trình trí tuệ nhân tạo và dữ liệu lớn, VNPT HIS chia sẻ dữ liệu giữa các bệnh viện trong cùng hệ thống',
      'không phải cam kết ngày tháng',
      'không hứa ngày mở bệnh viện ảo, ngày nối thiết bị đo tại nhà, ngày chăm sóc tại nhà hay ngày thanh toán bảo hiểm y tế cho chăm sóc ngoài cơ sở khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 10 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0',
      'Cổng vào giai đoạn 10 (điều kiện bắt đầu, thiếu một mục là chưa mở chăm sóc tại nhà và bệnh viện ảo)',
      'Điều kiện thoát giai đoạn: kế hoạch chăm sóc sau xuất viện có chủ sở hữu, theo dõi chỉ số từ xa bằng thiết bị y tế kết nối đạt chuẩn lưu hành, khám chữa bệnh từ xa và hội chẩn từ xa trong danh mục được phép, phục hồi chức năng, chăm sóc giảm nhẹ và chăm sóc cuối đời tại nhà, điều phối chuyển tuyến, cấp cứu và vận chuyển liên tục hồ sơ, an toàn chăm sóc ngoài cơ sở và kiểm toán chất lượng tại nhà đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase10), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3178 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho chăm sóc ngoài cơ sở giai đoạn 10',
      'phạm vi từ xa bị giới hạn bởi danh mục và điều kiện cơ sở, không phải mọi lượt khám đều chuyển lên trực tuyến được',
      'bán năng lực liên tục chăm sóc ngoài cơ sở trên nền kế hoạch chăm sóc đã ký, thiết bị đạt chuẩn lưu hành và đường leo thang cấp cứu rõ ràng',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 10 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'Mỗi đợt chăm sóc sau xuất viện có kế hoạch ghi rõ chẩn đoán, thuốc, lịch tái khám, dấu hiệu cảnh báo, người chịu trách nhiệm và kênh liên lạc, được bác sĩ ký và người bệnh hoặc người chăm sóc xác nhận đã hiểu',
      'quá hạn chưa xử lý phải leo thang cho người phụ trách thay vì treo không chủ',
      'Chỉ nối thiết bị đo tại nhà đã rõ phân loại rủi ro, số lưu hành và mục đích sử dụng, thử trên dữ liệu giả đánh dấu ZZFAKE hoặc dữ liệu ẩn danh trước khi chạm số đo thật',
      'mất kết nối thiết bị phải hiển thị trạng thái mất dữ liệu, không nội suy thành chỉ số bình thường và số dòng ZZFAKE trong dữ liệu số đo bằng 0',
      'Chỉ mở lượt khám chữa bệnh từ xa cho bệnh thuộc danh mục được phép và cơ sở đáp ứng điều kiện tổ chức, định danh người bệnh và người hành nghề được xác thực trước lượt khám',
      'lượt khám từ xa phát hiện dấu hiệu cần thăm khám trực tiếp phải chuyển khám trực tiếp hoặc cấp cứu, không cố giữ trên trực tuyến',
      'thuốc kiểm soát đặc biệt không kê qua khám từ xa khi quy định còn hiệu lực yêu cầu thăm khám trực tiếp',
      'Mỗi chương trình phục hồi chức năng, chăm sóc giảm nhẹ hay chăm sóc cuối đời tại nhà có mục tiêu chăm sóc được người bệnh và gia đình thống nhất',
      'nguyện vọng chăm sóc cuối đời ghi rõ người quyết định thay thế khi người bệnh không còn khả năng quyết định',
      'Mỗi lần chuyển tuyến hoặc cấp cứu có phiếu chuyển cơ sở ký số kèm tóm tắt hồ sơ, lý do chuyển, tình trạng khi chuyển và cơ sở tiếp nhận đã xác nhận',
      'diễn tập chuyển cấp cứu từ nhà người bệnh đạt quy trình đã ký trước khi vận hành thật',
      'Mọi sự cố chăm sóc ngoài cơ sở như cảnh báo bỏ sót, thiết bị mất kết nối kéo dài, buổi thăm tại nhà bị lỡ, chuyển cấp cứu chậm đều ghi nhận, phân loại mức độ và có người chịu trách nhiệm xử lý, khắc phục',
      'chưa đủ dữ liệu thật thì ghi chưa đo, không nội suy thành đạt',
      'Cổng vào giai đoạn 10',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở chăm sóc tại nhà và bệnh viện ảo',
      'Cổng ra giai đoạn 10',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 10', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai chăm sóc tại nhà, bệnh viện ảo, theo dõi từ xa hay điều phối cấp cứu chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành kết quả liên tục chăm sóc, không khai residual chưa đóng thành tính năng đã có',
      'Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 53 về khám bệnh, chữa bệnh từ xa, Nghị định 96/2023/NĐ-CP Điều 87 về điều kiện tổ chức khám bệnh, chữa bệnh từ xa và Thông tư 30/2023/TT-BYT về danh mục bệnh, bệnh lý được khám bệnh, chữa bệnh từ xa',
      'thanh toán bảo hiểm y tế cho lượt khám từ xa chỉ khi cơ chế thanh toán còn hiệu lực cho phép, không tự khai lượt khám từ xa thành lượt khám được quỹ chi trả',
      'Nghị định 98/2021/NĐ-CP về quản lý thiết bị y tế, được sửa đổi bởi Nghị định 07/2023/NĐ-CP: thiết bị đo tại nhà và phần mềm kèm theo phải đúng phân loại mức độ rủi ro, công bố tiêu chuẩn áp dụng hoặc đăng ký lưu hành theo loại thiết bị, dùng đúng mục đích sử dụng đã lưu hành',
      'số đo sức khỏe tại nhà là dữ liệu cá nhân nhạy cảm, thu thập tối thiểu cần thiết, đúng mục đích và kiểm soát truy cập',
      'số đo từ xa không thay thăm khám trực tiếp khi dấu hiệu cảnh báo xuất hiện và không tự điều chỉnh thuốc khi chưa có chỉ định của bác sĩ',
      'phục hồi chức năng, chăm sóc giảm nhẹ tại nhà phải đúng phạm vi chuyên môn của cơ sở và người hành nghề, tôn trọng quyền của người bệnh và người đại diện hợp pháp',
      'phiếu chuyển cơ sở, tóm tắt hồ sơ bệnh án điện tử phải đúng biểu mẫu, ký xác nhận và không làm sai lệch hồ sơ gốc',
      'chuyển tuyến đúng tuyến, đúng thủ tục để quyền lợi bảo hiểm y tế của người bệnh không bị mất vì lỗi điều phối của hệ thống',
      'sự cố y khoa và an toàn người bệnh ngoài cơ sở vẫn thuộc trách nhiệm quản lý chất lượng của cơ sở tổ chức chăm sóc, không đẩy trách nhiệm cho người bệnh hay gia đình vì chăm sóc diễn ra tại nhà',
    ]) {
      expect(norm(phase10), needle).toContain(needle);
    }
    for (const needle of [
      'Khám chữa bệnh từ xa và bệnh viện ảo',
      'Thiết bị y tế kết nối và phần mềm theo dõi tại nhà',
      'Chăm sóc tại nhà, chuyển tuyến và cấp cứu ngoài cơ sở',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng đưa người bệnh vào chăm sóc tại nhà khi chưa có người chịu trách nhiệm, kế hoạch chưa được bác sĩ ký, người bệnh chưa hiểu dấu hiệu cảnh báo, hoặc danh sách đợt chăm sóc còn dòng ZZFAKE',
      'dừng theo dõi từ xa khi thiết bị chưa rõ lưu hành, ngưỡng cảnh báo chưa phê duyệt, cảnh báo vượt ngưỡng không có người trực nhận, hoặc số đo mất kết nối bị hiển thị như chỉ số bình thường',
      'dừng mở bệnh viện ảo khi bệnh ngoài danh mục được phép, cơ sở chưa đủ điều kiện tổ chức, định danh chưa xác thực, hoặc lượt khám có dấu hiệu cấp cứu vẫn giữ trên trực tuyến',
      'dừng mở chương trình tại nhà khi chưa có đội chịu trách nhiệm, mục tiêu chăm sóc chưa thống nhất với gia đình, thuốc kiểm soát đặc biệt tại nhà chưa rõ điều kiện bảo quản, hoặc nguyện vọng của người bệnh chưa được ghi nhận',
      'dừng điều phối chuyển tuyến qua hệ thống khi cơ sở tiếp nhận chưa xác nhận, phiếu chuyển chưa ký số, tóm tắt hồ sơ lệch nguồn, hoặc diễn tập cấp cứu chưa đạt quy trình đã ký',
      'dừng mở rộng chăm sóc ngoài cơ sở khi sự cố mức chặn chưa xử lý, chỉ số an toàn chưa đo bị ghi là đạt, kiểm toán phát hiện chọn lọc người bệnh, hoặc quyền truy cập dữ liệu tại nhà chưa thu hồi của người đã hết vai trò',
      'Giai đoạn 10 không tạo quyền tuyên bố mới',
      'theo dõi chỉ số từ xa không thành giám sát cấp cứu hai mươi bốn giờ khi chưa có đội trực nhận cảnh báo',
    ]) {
      expect(norm(phase10), needle).toContain(needle);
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
      'đã đạt cấp độ 3',
      'đã nối VNeID thành công',
      'bệnh viện ảo đã vận hành tại cơ sở',
      'chăm sóc tại nhà đã vận hành tại cơ sở',
      'theo dõi chỉ số từ xa đã vận hành tại cơ sở',
      'giám sát cấp cứu hai mươi bốn giờ đã vận hành',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 10',
      'chăm sóc tại nhà',
      'bệnh viện ảo',
      'liên tục chăm sóc',
      'khám chữa bệnh từ xa',
      'thiết bị y tế',
      'chăm sóc giảm nhẹ',
      'chuyển tuyến',
      'bảo hiểm y tế',
      'nghiệm thu',
      'Phê duyệt đồng bộ dot-3178',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
