import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3198 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * bebe193d9, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3194 chưa
 * residual nào đóng, chốt GO có điều kiện và NO-GO năm tuyên bố
 * dot-3195, rà soát ZZFAKE dot-3193 đã bịt chín dạng phá hoại hình
 * thức nhưng tồn đọng synonym và nội dung RS2_SQL còn chặn chạy
 * thật, Thông tư 19/2013/TT-BYT, Quyết định 6858/QĐ-BYT gồm 83
 * tiêu chí, Thông tư 43/2018/TT-BYT về sự cố y khoa, Luật Dược
 * 105/2016/QH13, Thông tư 16/2018/TT-BYT kiểm soát nhiễm khuẩn và
 * mẫu VNPT HIS, Viettel HIS, FPT eHospital, Epic, Oracle Health)
 * → Review (senior tự phê duyệt chi tiết giai đoạn 12 chất lượng
 * lâm sàng, an toàn người bệnh, kiểm định chất lượng và trải
 * nghiệm người bệnh) → Development (chỉ tài liệu planning và khóa
 * này, không sửa mã sản phẩm) → Testing (khóa này: số pilot khớp
 * sổ, đủ sáu bước 12.1 đến 12.6 gắn toàn bộ P0/P1/P2, DOD đo
 * được, rủi ro pháp lý Việt Nam từng bước, cổng vào/ra, cấm bịa
 * số liệu thị trường, giá bán, tuân thủ và khách hàng, tiếng Việt
 * có dấu; không đăng nhập, không gửi dữ liệu ghi, không dựng bản
 * mới) → Review (pilot không thay UAT, nghiệm thu P1/P2 và điều
 * kiện thoát giai đoạn 4 đến 11, PASS* không nâng thành PASS
 * sạch, degrade không thành dữ liệu thật, bịt dạng phá hoại hình
 * thức ZZFAKE không thành lần dọn thật, tự đánh giá chất lượng
 * không thành chứng nhận kiểm định, báo cáo sự cố không thành cam
 * kết không còn sự cố) → Publishing (ghi nhận trên nhánh riêng
 * chờ parent; không tự hợp nhất, không tự đẩy, không sang cổng
 * khác khi người dùng chưa đồng ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3194.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3195.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3193.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase12Start = doc.indexOf('### Giai đoạn 12');
const section6Start = doc.indexOf('## 6. Tiêu chí hoàn thành đo được');
const phase12 = phase12Start >= 0 && section6Start > phase12Start
  ? doc.slice(phase12Start, section6Start)
  : '';

describe('dot3198 đồng bộ pilot và chi tiết giai đoạn 12 chất lượng lâm sàng, an toàn người bệnh, kiểm định chất lượng, trải nghiệm người bệnh', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3198',
      'Nền `V2.2` tại `bebe193d9`',
      'nhánh `dot-3198-business-planning`',
      'chỉ tài liệu và khóa kiểm thử dot3198 (`tests/unit/dot3198-business-planning-phase12.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3198-business-planning-phase12.test.ts',
      '461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3194.md',
      'docs/demo-gonogo-screenshots-dot3195.md',
      'docs/zzfake-verify-readonly-dot3193.md',
      'docs/decisions-vn-group34.md',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
    expect(existsSync(join(appRoot, 'tests/unit/dot3198-business-planning-phase12.test.ts'))).toBe(true);
  });

  it('số pilot 99+1+0 khớp sổ, residual, chốt GO/NO-GO và rà soát ZZFAKE, không mở khóa tuyên bố', () => {
    expect(tracker).toContain('99+1+0 = 100');
    expect(norm(residual)).toContain('99 PASS + 1 PASS');
    expect(norm(residual)).toContain('chưa residual nào đóng');
    expect(gonogo).toContain('99+1+0 = 100');
    expect(gonogo).toContain('GO có điều kiện');
    expect(gonogo).toContain('NO-GO');
    expect(zzfake).toContain('ZZFAKE');
    for (const needle of [
      'sổ pilot hiện hành vẫn là 99+1+0 = 100',
      '99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc `xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp',
      'Residual dot-3194 kết luận chưa residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `bebe193d9` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3195, đồng thời NO-GO năm tuyên bố',
      'tuyên bố bản của cơ sở `2dddfa644` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final15 là ảnh của chính cơ sở `2dddfa644`',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 12, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9, giai đoạn 10 hay giai đoạn 11',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh quản trị chất lượng, báo cáo sự cố y khoa, an toàn thuốc, kiểm soát nhiễm khuẩn, kiểm toán hồ sơ hay kiểm định chất lượng đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3193 đã bịt chín dạng phá hoại hình thức của dot-3180 nhưng tồn đọng synonym và nội dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ quản trị chất lượng, hồ sơ sự cố y khoa, hồ sơ an toàn thuốc và nhiễm khuẩn, hồ sơ kiểm toán lâm sàng, hồ sơ trải nghiệm người bệnh hay hồ sơ kiểm định chất lượng ở bất kỳ bước giai đoạn 12 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase12), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 12 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    expect(phase12).not.toBe('');
    for (const step of [
      '12.1 Quản trị chất lượng và tự đánh giá theo bộ tiêu chí chất lượng bệnh viện',
      '12.2 Báo cáo sự cố y khoa, tình huống suýt xảy ra và phân tích nguyên nhân gốc',
      '12.3 An toàn thuốc, kiểm soát nhiễm khuẩn và an toàn phẫu thuật, thủ thuật',
      '12.4 Đường lâm sàng, hướng dẫn chuyên môn và kiểm toán hồ sơ bệnh án',
      '12.5 Trải nghiệm người bệnh, khiếu nại, khảo sát hài lòng và đồng thiết kế dịch vụ',
      '12.6 Kiểm định chất lượng, công khai chỉ số và cải tiến liên tục có kiểm chứng',
    ]) {
      expect(norm(phase12), step).toContain(step);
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
      'Giai đoạn 12 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu VNPT HIS báo cáo thống kê theo mô hình cơ sở, Viettel HIS quản lý khoa/phòng, FPT eHospital báo cáo cho nhà quản lý, Epic phân tích dữ liệu quanh hồ sơ bệnh án điện tử',
      'mẫu Epic phân tích dữ liệu quanh hồ sơ bệnh án điện tử, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, FPT eHospital báo cáo cho nhà quản lý, VNPT HIS báo cáo thống kê theo mô hình cơ sở',
      'không phải cam kết ngày tháng',
      'không hứa ngày đạt kiểm định chất lượng, ngày giảm sự cố y khoa, ngày đạt mức chất lượng nào hay ngày tăng hài lòng người bệnh khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 12 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0',
      'Cổng vào giai đoạn 12 (điều kiện bắt đầu, thiếu một mục là chưa mở chất lượng lâm sàng, an toàn người bệnh và kiểm định chất lượng)',
      'Điều kiện thoát giai đoạn: quản trị chất lượng và tự đánh giá theo bộ tiêu chí chất lượng bệnh viện, báo cáo sự cố y khoa, tình huống suýt xảy ra và phân tích nguyên nhân gốc, an toàn thuốc, kiểm soát nhiễm khuẩn và an toàn phẫu thuật, thủ thuật, đường lâm sàng, hướng dẫn chuyên môn và kiểm toán hồ sơ bệnh án, trải nghiệm người bệnh, khiếu nại, khảo sát hài lòng và đồng thiết kế dịch vụ, kiểm định chất lượng, công khai chỉ số và cải tiến liên tục có kiểm chứng đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase12), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3198 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho chất lượng lâm sàng giai đoạn 12',
      'không bán một điểm chất lượng đẹp đứng một mình',
      'bán năng lực quản trị chất lượng và an toàn dựa trên bằng chứng tự đánh giá, báo cáo sự cố và kiểm toán hồ sơ thật đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 12 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'Mỗi tiêu chí chất lượng có mức tự đánh giá, minh chứng truy vết được tới hồ sơ, văn bản hoặc số đo nguồn, người chấm và người kiểm tra chéo khác nhau, tiêu chí chấm cao không có minh chứng bị hạ về chưa đạt minh chứng chứ không giữ điểm đẹp',
      'số sự cố bằng 0 kéo dài ở khoa đông người bệnh bị đánh dấu nghi ngờ báo cáo thiếu chứ không khen thưởng',
      'tuân thủ vệ sinh tay, dự phòng kháng sinh phẫu thuật và bảng kiểm an toàn phẫu thuật đo theo kỳ trên quan sát và hồ sơ thật, chưa đo được thì ghi chưa đo, không suy từ biểu mẫu đã điền',
      'thuốc nguy cơ cao, thuốc kiểm soát đặc biệt đối chiếu khớp sổ theo dõi và tồn thực tế theo kỳ, lệch sổ bị điều tra chứ không điều chỉnh lặng lẽ',
      'lệch đường lâm sàng có lý do lâm sàng ghi trong hồ sơ chứ không tự động coi là sai phạm',
      'khảo sát hài lòng công bố kèm cỡ mẫu, tỷ lệ phản hồi, cách chọn mẫu và kỳ khảo sát, mẫu chọn lọc người bệnh hài lòng bị đánh dấu không đại diện chứ không công bố thành mức hài lòng toàn cơ sở',
      'kết luận kiểm định của tổ chức có thẩm quyền mới được công bố là kết quả kiểm định, tự đánh giá không ghi thành chứng nhận',
      'Mỗi chỉ số chất lượng và an toàn có định nghĩa tử số, mẫu số, kỳ đo, nguồn dữ liệu, chủ sở hữu và điều chỉnh theo đặc điểm người bệnh khi so sánh giữa các khoa, đối chiếu được với báo cáo nguồn kỳ mẫu, chưa đủ dữ liệu thật thì ghi chưa đo, không nội suy thành đạt',
      'Cổng vào giai đoạn 12',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở chất lượng lâm sàng, an toàn người bệnh và kiểm định chất lượng',
      'Cổng ra giai đoạn 12',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 12', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai kiểm định chất lượng, giảm sự cố y khoa, an toàn phẫu thuật hay hài lòng người bệnh chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành kết quả chất lượng, không khai residual chưa đóng thành tính năng đã có',
      'Thông tư 19/2013/TT-BYT về quản lý chất lượng dịch vụ khám, chữa bệnh tại bệnh viện và Quyết định 6858/QĐ-BYT ban hành Bộ tiêu chí chất lượng bệnh viện Việt Nam gồm 83 tiêu chí',
      'Thông tư 43/2018/TT-BYT hướng dẫn phòng ngừa sự cố y khoa trong các cơ sở khám bệnh, chữa bệnh: báo cáo tự nguyện, báo cáo bắt buộc và sự cố nghiêm trọng đúng danh mục, phân tích, phản hồi, khuyến cáo và khắc phục để phòng ngừa, không nhằm mục đích khác ngoài nâng cao chất lượng và an toàn người bệnh',
      'Luật Dược 105/2016/QH13 và quy định dược cảnh giác còn hiệu lực: theo dõi, báo cáo phản ứng có hại của thuốc và quản lý thuốc kiểm soát đặc biệt đúng điều kiện',
      'Thông tư 16/2018/TT-BYT về kiểm soát nhiễm khuẩn trong các cơ sở khám bệnh, chữa bệnh: tổ chức, giám sát và phòng ngừa nhiễm khuẩn liên quan chăm sóc y tế đúng quy định còn hiệu lực',
      'đường lâm sàng không thay phán đoán lâm sàng của bác sĩ điều trị từng người bệnh',
      'Luật Bảo vệ quyền lợi người tiêu dùng 19/2023/QH15 và quy định còn hiệu lực: thông tin dịch vụ, giá dịch vụ và giải quyết tranh chấp trung thực theo phạm vi áp dụng',
      'hồ sơ sự cố chỉ truy cập theo vai trò, báo cáo tổng hợp ẩn danh tính người bệnh và nhân viên khi không cần thiết',
      'không khai mức chất lượng, giảm sự cố hay hài lòng chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng',
    ]) {
      expect(norm(phase12), needle).toContain(needle);
    }
    for (const needle of [
      'Quản trị chất lượng và bộ tiêu chí chất lượng bệnh viện',
      'Sự cố y khoa và an toàn người bệnh',
      'An toàn thuốc, kiểm soát nhiễm khuẩn và an toàn phẫu thuật',
      'Trải nghiệm, khiếu nại và công khai chỉ số chất lượng',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng mở quản trị chất lượng qua hệ thống khi tiêu chí chưa có minh chứng truy vết, người chấm tự kiểm tra chính mình, kế hoạch cải tiến chưa có chủ sở hữu, hoặc dữ liệu tự đánh giá còn dòng ZZFAKE',
      'dừng tuyên bố an toàn người bệnh qua hệ thống khi sự cố nghiêm trọng báo cáo quá hạn, phân tích chưa có khuyến cáo và chủ sở hữu, người báo cáo bị xử lý kỷ luật vì báo cáo trung thực, hoặc dữ liệu sự cố còn dòng ZZFAKE',
      'dừng tuyên bố an toàn thuốc, nhiễm khuẩn, phẫu thuật qua hệ thống khi phản ứng có hại chưa báo cáo theo quy định, số đo tuân thủ chưa đo bị ghi là đạt, thuốc kiểm soát đặc biệt lệch sổ chưa điều tra, hoặc dữ liệu an toàn còn dòng ZZFAKE',
      'dừng tuyên bố tuân thủ đường lâm sàng qua hệ thống khi hướng dẫn chưa phê duyệt, mẫu hồ sơ chưa truy vết được tới hồ sơ đã ký, lệch đường lâm sàng bị xử lý tự động không xét lý do lâm sàng, hoặc mẫu kiểm toán còn dòng ZZFAKE',
      'dừng tuyên bố trải nghiệm người bệnh qua hệ thống khi khiếu nại quá hạn chưa trả lời, khảo sát không công bố cỡ mẫu và cách chọn mẫu, người bệnh khiếu nại bị đối xử bất lợi, hoặc dữ liệu trải nghiệm còn dòng ZZFAKE',
      'dừng mở rộng chất lượng lâm sàng khi chỉ số chưa đo bị ghi là đạt, tự đánh giá bị công bố thành chứng nhận kiểm định, kiểm toán phát hiện sửa số lặng lẽ, hoặc quyền truy cập dữ liệu chất lượng chưa thu hồi của người đã hết vai trò',
      'Giai đoạn 12 không tạo quyền tuyên bố mới',
      'tự đánh giá chất lượng không thành chứng nhận kiểm định',
    ]) {
      expect(norm(phase12), needle).toContain(needle);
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
      'đã đạt kiểm định chất lượng bệnh viện',
      'đã cam kết không còn sự cố y khoa',
      'đã cam kết không nhiễm khuẩn',
      'mọi người bệnh đều hài lòng đã chứng minh',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 12',
      'chất lượng lâm sàng',
      'an toàn người bệnh',
      'sự cố y khoa',
      'kiểm soát nhiễm khuẩn',
      'đường lâm sàng',
      'khảo sát hài lòng',
      'kiểm định chất lượng',
      'nghiệm thu',
      'Phê duyệt đồng bộ dot-3198',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
