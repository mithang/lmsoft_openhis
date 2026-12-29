import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3170 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * e39095e47, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3165 chưa
 * residual nào đóng, chốt GO có điều kiện và NO-GO năm tuyên bố
 * dot-3166, rà soát ZZFAKE chỉ đọc dot-3158, Quyết định
 * 3622/QĐ-BYT, 3675/QĐ-BYT, 31/QĐ-BYT về Sổ sức khỏe điện tử và
 * mẫu VNPT HIS, Viettel HIS, FPT eHospital, Epic, Oracle Health)
 * → Review (senior tự phê duyệt chi tiết giai đoạn 9 sức khỏe dân
 * số, y tế dự phòng và chăm sóc theo giá trị gắn Sổ sức khỏe điện
 * tử) → Development (chỉ tài liệu planning và khóa này, không sửa
 * mã sản phẩm) → Testing (khóa này: số pilot khớp sổ, đủ sáu bước
 * 9.1 đến 9.6 gắn toàn bộ P0/P1/P2, DOD đo được, rủi ro pháp lý
 * Việt Nam từng bước, cổng vào/ra, cấm bịa số liệu thị trường,
 * giá bán, tuân thủ và khách hàng, tiếng Việt có dấu; không đăng
 * nhập, không gửi dữ liệu ghi, không dựng bản mới) → Review
 * (pilot không thay UAT, nghiệm thu P1/P2 và điều kiện thoát giai
 * đoạn 4, 5, 6, 7 và 8, PASS* không nâng thành PASS sạch, degrade
 * không thành dữ liệu thật, rà soát ZZFAKE chỉ đọc không thành lần
 * dọn thật, liên thông Sổ sức khỏe điện tử không thành đã nối
 * VNeID, phân tầng nguy cơ không thành chẩn đoán, hợp đồng dựa
 * trên kết quả không thành cam kết tiết kiệm) → Publishing (ghi
 * nhận trên nhánh riêng chờ parent; không tự hợp nhất, không tự
 * đẩy, không sang cổng khác khi người dùng chưa đồng ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3165.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3166.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3158.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase9Start = doc.indexOf('### Giai đoạn 9');
const section6Start = doc.indexOf('## 6. Tiêu chí hoàn thành đo được');
const phase9 = phase9Start >= 0 && section6Start > phase9Start
  ? doc.slice(phase9Start, section6Start)
  : '';

describe('dot3170 đồng bộ pilot và chi tiết giai đoạn 9 sức khỏe dân số, y tế dự phòng, chăm sóc theo giá trị', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3170',
      'Nền `V2.2` tại `e39095e47`',
      'nhánh `dot-3170-business-planning`',
      'chỉ tài liệu và khóa kiểm thử dot3170 của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3170-business-planning-phase9.test.ts',
      '461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3165.md',
      'docs/demo-gonogo-screenshots-dot3166.md',
      'docs/zzfake-verify-readonly-dot3158.md',
      'docs/decisions-vn-group34.md',
      'tests/unit/dot3170-business-planning-phase9.test.ts',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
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
      'Residual dot-3165 kết luận chưa residual nào đóng tại cơ sở `73ccf4323` và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `e39095e47` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3166, đồng thời NO-GO năm tuyên bố',
      'tuyên bố bản của cơ sở `73ccf4323` đã được kiểm tra trực tiếp trọn vòng',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 9, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7 hay giai đoạn 8',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh liên thông Sổ sức khỏe điện tử, quản lý bệnh mạn tính, phân tầng nguy cơ hay thanh toán theo giá trị đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3158 chỉ là lớp an toàn chỉ đọc cho bước dọn dữ liệu mẫu trước vận hành thật, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ liên thông Sổ sức khỏe điện tử, hồ sơ quản lý bệnh mạn tính, hồ sơ phân tầng nguy cơ, hồ sơ chỉ số chất lượng, hồ sơ hợp đồng dựa trên kết quả hay hồ sơ dữ liệu thứ cấp ở bất kỳ bước giai đoạn 9 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase9), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 9 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    expect(phase9).not.toBe('');
    for (const step of [
      '9.1 Liên thông Sổ sức khỏe điện tử và giấy tờ y tế điện tử qua cơ chế chính thức',
      '9.2 Quản lý bệnh mạn tính, sàng lọc, tiêm chủng và nhắc hẹn dự phòng',
      '9.3 Phân tầng nguy cơ dân số và danh sách can thiệp có quản trị',
      '9.4 Chỉ số chất lượng, kết quả điều trị và trải nghiệm người bệnh',
      '9.5 Hợp đồng dựa trên kết quả và thanh toán theo giá trị có điều kiện',
      '9.6 Quản trị dữ liệu thứ cấp, chia sẻ cấp vùng và nghiên cứu có đạo đức',
    ]) {
      expect(norm(phase9), step).toContain(step);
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
      'Giai đoạn 9 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu VNPT HIS ứng dụng người bệnh và chia sẻ bệnh án điện tử theo chuẩn HL7, Viettel HIS hồ sơ bệnh án điện tử và lịch hẹn khám, FPT eHospital bệnh án điện tử và trao đổi thông tin y tế, Epic giao diện chuẩn FHIR theo phê duyệt của từng cơ sở',
      'mẫu Epic phân tích dữ liệu và quản lý sức khỏe dân số, Oracle Health nền tảng dữ liệu y tế hợp nhất nhiều môi trường chăm sóc, FPT eHospital hỗ trợ quyết định lâm sàng, Viettel HIS lộ trình trí tuệ nhân tạo và dữ liệu lớn',
      'không phải cam kết ngày tháng',
      'không hứa ngày nối Sổ sức khỏe điện tử hay VNeID, ngày mở quản lý bệnh mạn tính, ngày phân tầng nguy cơ bằng trí tuệ nhân tạo hay ngày thanh toán theo giá trị khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 9 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0',
      'Cổng vào giai đoạn 9 (điều kiện bắt đầu, thiếu một mục là chưa mở sức khỏe dân số và chăm sóc theo giá trị)',
      'Điều kiện thoát giai đoạn: liên thông Sổ sức khỏe điện tử qua cơ chế chính thức, quản lý bệnh mạn tính, sàng lọc, tiêm chủng và nhắc hẹn dự phòng, phân tầng nguy cơ dân số có quản trị, chỉ số chất lượng, kết quả điều trị và trải nghiệm người bệnh, hợp đồng dựa trên kết quả có điều kiện và quản trị dữ liệu thứ cấp, chia sẻ cấp vùng, nghiên cứu có đạo đức đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase9), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3170 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho sức khỏe dân số giai đoạn 9',
      'không tự tuyên bố đã nối VNeID',
      'bán năng lực quản trị dân số, dự phòng và đo kết quả trên nền liên thông chính thức và dữ liệu thật đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 9 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'Chỉ liên thông qua cơ chế chính thức được cơ quan quản lý và bệnh viện phê duyệt, thử trên dữ liệu giả đánh dấu ZZFAKE hoặc dữ liệu ẩn danh trước khi chạm dữ liệu thật',
      'lỗi tra cứu được tới từng bản ghi và gửi lại không tạo trùng',
      'không tuyên bố đã nối VNeID khi cơ chế kết nối chính thức chưa ký và chưa nghiệm thu',
      'nhắc hẹn chỉ gửi qua kênh người bệnh đã đồng ý và ghi nhật ký, người bệnh từ chối nhắc thì dừng nhắc chương trình đó',
      'kết quả sàng lọc bất thường có đường chuyển khám và người chịu trách nhiệm theo dõi, không để kết quả treo không chủ',
      'Phân tầng nguy cơ chỉ hỗ trợ ưu tiên can thiệp, người có chuyên môn quyết định cuối cùng và ghi nhận chấp nhận hay bác bỏ gợi ý',
      'kiểm tra sai lệch theo nhóm tuổi, giới, khoa và cơ sở trên dữ liệu thật, chưa đo được thì ghi chưa đo',
      'số dòng ZZFAKE trong dữ liệu huấn luyện, dữ liệu đo bằng 0',
      'Mỗi chỉ số chất lượng, kết quả điều trị và trải nghiệm người bệnh có định nghĩa tử số, mẫu số, kỳ đo, nguồn dữ liệu và người phê duyệt',
      'chỉ số chưa đủ dữ liệu thật, chưa đủ dài hoặc chưa sạch thì ghi chưa đo, không nội suy thành đạt',
      'Hợp đồng dựa trên kết quả chỉ ký khi chỉ số kết quả ở bước 9.4 đã đo được trên dữ liệu thật đủ dài',
      'không hứa tiết kiệm, không hứa mức thanh toán và không ghi doanh thu dự kiến trong tài liệu này vì chưa có cơ sở kiểm chứng trong kho mã',
      'Dữ liệu thứ cấp chỉ cấp theo thỏa thuận ghi rõ mục đích, phạm vi, thời hạn, ẩn danh hoặc giả danh, cấm tái định danh và điều kiện thu hồi, hủy dữ liệu khi hết hạn',
      'nghiên cứu trên dữ liệu người bệnh chỉ chạy khi có phê duyệt đạo đức và căn cứ pháp lý theo quy định còn hiệu lực',
      'Cổng vào giai đoạn 9',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở sức khỏe dân số và chăm sóc theo giá trị',
      'Cổng ra giai đoạn 9',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 9', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai liên thông Sổ sức khỏe điện tử, quản lý bệnh mạn tính, phân tầng nguy cơ hay thanh toán theo giá trị chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành kết quả sức khỏe dân số, không khai residual chưa đóng thành tính năng đã có',
      'Quyết định 3622/QĐ-BYT ngày 23/11/2026 về Kế hoạch triển khai Nền tảng Sổ sức khỏe điện tử, Quyết định 3675/QĐ-BYT ngày 27/11/2026 về sử dụng Sổ sức khỏe điện tử và tiện ích y tế trên VNeID, Quyết định 31/QĐ-BYT ngày 06/01/2026 về khai thác dữ liệu Sổ sức khỏe điện tử thay giấy tờ',
      'sau khám chữa bệnh phải tạo lập, kiểm tra, ký số dữ liệu thuộc phạm vi phải ký, cập nhật và liên thông từ hệ thống nguồn',
      'Luật Phòng, chống bệnh truyền nhiễm 03/2007/QH12 và Nghị định 104/2016/NĐ-CP về tiêm chủng',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 Điều 30 và Nghị định 356/2025/NĐ-CP: xử lý dữ liệu sức khỏe bằng trí tuệ nhân tạo và dữ liệu lớn phải đúng mục đích, tối thiểu cần thiết, phân loại rủi ro, thông báo xử lý tự động và kiểm soát truy cập theo quy định còn hiệu lực',
      'điểm nguy cơ không thay chẩn đoán, không ghi vào hồ sơ như quyết định của bác sĩ khi chưa được bác sĩ xác nhận và không dùng để từ chối khám chữa bệnh',
      'Luật Dữ liệu 60/2024/QH15, Nghị định 165/2025/NĐ-CP và Quyết định 20/2025/QĐ-TTg: phân loại dữ liệu dân số thành dữ liệu cốt lõi, dữ liệu quan trọng hoặc dữ liệu khác theo danh mục và ngưỡng còn hiệu lực trước khi xử lý quy mô lớn',
      'Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP và Quyết định 130/QĐ-BYT: thanh toán bảo hiểm y tế vẫn theo định dạng, danh mục và cơ chế giám định còn hiệu lực, hợp đồng nội bộ không thay quy định thanh toán của quỹ',
      'cơ chế trả theo kết quả không được làm giảm chỉ định cần thiết, từ chối người bệnh nặng hay ghi hồ sơ sai lệch để đạt chỉ số',
      'dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm, dùng cho nghiên cứu, phân tích phải đúng mục đích, tối thiểu cần thiết, ẩn danh khi có thể và tôn trọng quyền của chủ thể dữ liệu',
    ]) {
      expect(norm(phase9), needle).toContain(needle);
    }
    for (const needle of [
      'Sổ sức khỏe điện tử và giấy tờ y tế điện tử',
      'Phân loại và quản trị dữ liệu dân số',
      'Y tế dự phòng, sàng lọc và tiêm chủng',
      'Nghiên cứu và dữ liệu thứ cấp',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng liên thông dữ liệu thật khi cơ chế chính thức chưa ký, đối chiếu lệch chưa giải thích, hồ sơ đã ký không truy xuất được, hoặc hồ sơ chào hàng tuyên bố đã nối VNeID chưa nghiệm thu',
      'dừng mở chương trình khi chưa có chủ sở hữu chuyên môn, danh sách quần thể còn dòng ZZFAKE, kết quả sàng lọc bất thường chưa có đường chuyển khám, hoặc nhắc hẹn gửi tới người bệnh chưa đồng ý',
      'dừng phân tầng khi chưa phê duyệt chuyên môn, sai lệch chưa đo, định danh người bệnh còn trùng chưa xử lý, hoặc điểm nguy cơ được trình bày như chẩn đoán đã xác nhận',
      'dừng công bố chỉ số khi định nghĩa chưa ký, số liệu chưa đối chiếu nguồn, nhóm báo cáo quá nhỏ lộ danh tính, hoặc chỉ số chưa đo bị ghi là đạt',
      'dừng ký hợp đồng dựa trên kết quả khi cơ chế thanh toán chưa cho phép, chỉ số chưa đo được, đường cơ sở chưa ký, hoặc điều khoản khuyến khích chọn lọc người bệnh nhẹ, bỏ người bệnh nặng',
      'dừng cấp dữ liệu thứ cấp khi mục đích chưa rõ, ẩn danh chưa kiểm chứng, phê duyệt đạo đức chưa có, phân loại dữ liệu chưa xong, hoặc bên nhận dữ liệu tái định danh, dùng ngoài mục đích đã ký',
      'Giai đoạn 9 không tạo quyền tuyên bố mới',
    ]) {
      expect(norm(phase9), needle).toContain(needle);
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
      'quản lý bệnh mạn tính đã vận hành tại cơ sở',
      'phân tầng nguy cơ đã vận hành tại cơ sở',
      'thanh toán theo giá trị đã vận hành tại cơ sở',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 9',
      'sức khỏe dân số',
      'y tế dự phòng',
      'chăm sóc theo giá trị',
      'Sổ sức khỏe điện tử',
      'bệnh mạn tính',
      'phân tầng nguy cơ',
      'dữ liệu thứ cấp',
      'bảo hiểm y tế',
      'nghiệm thu',
      'Phê duyệt đồng bộ dot-3170',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
