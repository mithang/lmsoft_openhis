import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3246 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * 7f3379bbf, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3242 chưa
 * residual nào đóng, chốt GO có điều kiện và NO-GO năm tuyên bố
 * dot-3243, rà soát ZZFAKE dot-3244 đã bịt hai mươi bốn dạng phá
 * hoại hình thức nữa nhưng tồn đọng synonym, view, hàm ngoài sổ,
 * số đếm viết cứng, điều kiện giả mạo và nội dung RS2_SQL còn
 * chặn chạy thật, Luật Đầu tư công 58/2024/QH15, Luật Xây dựng
 * 50/2014/QH13, Nghị định 98/2021/NĐ-CP trang thiết bị y tế,
 * Luật Quản lý, sử dụng tài sản công 15/2017/QH14, Luật Đất đai
 * 31/2024/QH15, Luật Phòng cháy, chữa cháy và cứu nạn, cứu hộ
 * 55/2024/QH15, Luật Bảo vệ môi trường 72/2020/QH14, Luật Đo
 * lường 04/2011/QH12, Luật Đấu thầu 22/2023/QH15 và mẫu VNPT
 * HIS, Viettel HIS, FPT eHospital, Epic, Oracle Health)
 * → Review (senior tự phê duyệt chi tiết giai đoạn 18 chiến lược,
 * đầu tư, cơ sở vật chất, trang thiết bị y tế và hạ tầng bệnh
 * viện) → Development (chỉ tài liệu planning và khóa này, không
 * sửa mã sản phẩm) → Testing (khóa này: số pilot khớp sổ, đủ sáu
 * bước 18.1 đến 18.6 gắn toàn bộ P0/P1/P2, DOD đo được, rủi ro
 * pháp lý Việt Nam từng bước, cổng vào/ra, cấm bịa số liệu thị
 * trường, giá bán, tuân thủ và khách hàng, tiếng Việt có dấu;
 * không đăng nhập, không gửi dữ liệu ghi, không dựng bản mới)
 * → Review (pilot không thay UAT, nghiệm thu P1/P2 và điều kiện
 * thoát giai đoạn 4 đến 17, PASS* không nâng thành PASS sạch,
 * degrade không thành dữ liệu thật, bịt dạng phá hoại hình thức
 * ZZFAKE không thành lần dọn thật, danh mục đầu tư không thành
 * dự án hiệu quả, danh mục thiết bị không thành thiết bị luôn
 * sẵn sàng) → Publishing (ghi nhận trên nhánh riêng chờ parent;
 * không tự hợp nhất, không tự đẩy, không sang cổng khác khi
 * người dùng chưa đồng ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3242.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3243.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3244.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase18Start = doc.indexOf('### Giai đoạn 18');
const section6Start = doc.indexOf('## 6. Tiêu chí hoàn thành đo được');
const phase18 = phase18Start >= 0 && section6Start > phase18Start
  ? doc.slice(phase18Start, section6Start)
  : '';

describe('dot3246 đồng bộ pilot và chi tiết giai đoạn 18 chiến lược, đầu tư, cơ sở vật chất, trang thiết bị y tế, hạ tầng bệnh viện', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3246',
      'Nền `V2.2` tại `7f3379bbf`',
      'nhánh `dot-3246-business-planning`',
      'chỉ tài liệu và khóa kiểm thử dot3246 (`tests/unit/dot3246-business-planning-phase18.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3246-business-planning-phase18.test.ts',
      '461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3242.md',
      'docs/demo-gonogo-screenshots-dot3243.md',
      'docs/zzfake-verify-readonly-dot3244.md',
      'docs/decisions-vn-group34.md',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
    expect(existsSync(join(appRoot, 'tests/unit/dot3246-business-planning-phase18.test.ts'))).toBe(true);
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
      'Residual dot-3242 kết luận chưa residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `7f3379bbf` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3243, đồng thời NO-GO năm tuyên bố',
      'tuyên bố bản của cơ sở `9b8077b78` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final22 là ảnh của chính cơ sở `9b8077b78`',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 18, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12, giai đoạn 13, giai đoạn 14, giai đoạn 15, giai đoạn 16 hay giai đoạn 17',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh chiến lược, đầu tư, cơ sở vật chất, trang thiết bị y tế, hạ tầng kỹ thuật, tài sản công hay hiệu quả đầu tư đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3244 đã bịt hai mươi bốn dạng phá hoại hình thức nữa nhưng tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ chiến lược và danh mục đầu tư, hồ sơ dự án xây dựng, hồ sơ vòng đời trang thiết bị, hồ sơ hạ tầng kỹ thuật, hồ sơ tài sản công, đất đai và liên doanh, liên kết hay hồ sơ hiệu quả đầu tư và vòng đời tài sản ở bất kỳ bước giai đoạn 18 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase18), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 18 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    expect(phase18).not.toBe('');
    for (const step of [
      '18.1 Chiến lược, quy hoạch phát triển, danh mục đầu tư và thẩm định chủ trương',
      '18.2 Dự án đầu tư xây dựng, cải tạo, mở rộng cơ sở vật chất và an toàn công trình',
      '18.3 Trang thiết bị y tế: nhu cầu, mua sắm, tiếp nhận, kiểm định, hiệu chuẩn, bảo trì và thanh lý',
      '18.4 Hạ tầng kỹ thuật điện, nước, khí y tế, điều hòa, phòng cháy chữa cháy và môi trường',
      '18.5 Tài sản công, đất đai, liên doanh, liên kết và xã hội hóa',
      '18.6 Đo lường hiệu quả đầu tư, vòng đời tài sản, bảo đảm độc lập và cải tiến danh mục',
    ]) {
      expect(norm(phase18), step).toContain(step);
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
      'Giai đoạn 18 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu VNPT HIS báo cáo cho các cấp quản lý, Viettel HIS quản lý tổng thể và báo cáo tổng hợp, FPT eHospital báo cáo cho nhà quản lý, Epic danh sách công việc cá nhân cho việc thẩm định',
      'mẫu VNPT HIS quản lý khoa, phòng, nhân viên và danh mục dùng chung, Viettel HIS quản lý dược, vật tư, tài chính, FPT eHospital quản lý tài chính chặt chẽ qua hệ thống báo cáo, Epic không gian làm việc theo vai trò',
      'không phải cam kết ngày tháng',
      'không hứa ngày hoàn thành công trình, ngày thiết bị đưa vào sử dụng, ngày đạt chuẩn cơ sở vật chất hay ngày thu hồi vốn đầu tư nào khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 18 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0',
      'Cổng vào giai đoạn 18 (điều kiện bắt đầu, thiếu một mục là chưa mở chiến lược, đầu tư và hạ tầng)',
      'Điều kiện thoát giai đoạn: chiến lược, quy hoạch phát triển, danh mục đầu tư và thẩm định chủ trương, dự án đầu tư xây dựng, cải tạo, mở rộng cơ sở vật chất và an toàn công trình, trang thiết bị y tế từ nhu cầu, mua sắm, tiếp nhận, kiểm định, hiệu chuẩn, bảo trì đến thanh lý, hạ tầng kỹ thuật điện, nước, khí y tế, điều hòa, phòng cháy chữa cháy và môi trường, tài sản công, đất đai, liên doanh, liên kết và xã hội hóa, đo lường hiệu quả đầu tư, vòng đời tài sản, bảo đảm độc lập và cải tiến danh mục đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase18), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3246 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho chiến lược, đầu tư và hạ tầng giai đoạn 18',
      'không bán một danh mục thiết bị đẹp đứng một mình',
      'bán năng lực chiến lược, đầu tư và hạ tầng khép kín từ quy hoạch, danh mục đầu tư, dự án xây dựng, vòng đời trang thiết bị, hạ tầng kỹ thuật đến hiệu quả đầu tư và vòng đời tài sản dựa trên hồ sơ thật đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 18 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'dự án ngoài quy hoạch, danh mục đã phê duyệt có quyết định điều chỉnh của cấp có thẩm quyền chứ không tự thêm lặng lẽ',
      'hạng mục chưa nghiệm thu vẫn ghi chưa nghiệm thu chứ không ghi đã hoàn thành',
      'thiết bị hết hạn kiểm định, hiệu chuẩn hoặc đang hỏng vẫn ghi đúng trạng thái chứ không ghi sẵn sàng sử dụng',
      'hệ thống quá hạn kiểm tra, đo kiểm vẫn ghi quá hạn chứ không ghi đạt',
      'tài sản dùng sai mục đích, cho thuê, liên kết ngoài phê duyệt vẫn ghi đúng trạng thái chứ không ghi đúng quy định',
      'chưa đo được hiệu quả đầu tư, thời gian thu hồi vốn hay mức cải thiện chất lượng nhờ đầu tư thì ghi chưa đo, không suy từ việc thiết bị mới được mua',
      'Cổng vào giai đoạn 18',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở chiến lược, đầu tư và hạ tầng',
      'Cổng ra giai đoạn 18',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 18', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai dự án, thiết bị, hạ tầng hay hiệu quả đầu tư chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành năng lực đầu tư, không khai residual chưa đóng thành tính năng đã có',
      'Luật Đầu tư công 58/2024/QH15 và Luật Khám bệnh, chữa bệnh 15/2023/QH15 theo phạm vi áp dụng: chủ trương đầu tư, quy hoạch phát triển cơ sở phải đúng thẩm quyền và quy hoạch được phê duyệt',
      'Luật Xây dựng 50/2014/QH13 cùng văn bản sửa đổi, bổ sung còn hiệu lực và Luật Đầu tư công 58/2024/QH15 theo phạm vi áp dụng: thẩm định, phê duyệt, quản lý chất lượng, nghiệm thu và quyết toán dự án đúng trình tự, thẩm quyền',
      'Nghị định 98/2021/NĐ-CP cùng văn bản sửa đổi, bổ sung còn hiệu lực về quản lý trang thiết bị y tế: phân loại, lưu hành, nhập khẩu, sử dụng, bảo trì và thu hồi đúng quy định, không dùng thiết bị chưa đủ điều kiện lưu hành như đã đủ điều kiện',
      'Luật Đo lường 04/2011/QH12: phương tiện đo thuộc diện kiểm định phải kiểm định, hiệu chuẩn đúng hạn',
      'Luật Phòng cháy, chữa cháy và cứu nạn, cứu hộ 55/2024/QH15: kiểm tra, bảo dưỡng hệ thống phòng cháy chữa cháy và điều kiện an toàn cháy đúng quy định còn hiệu lực',
      'Luật Bảo vệ môi trường 72/2020/QH14: nước thải, chất thải y tế, khí thải phải xử lý, quan trắc theo giấy phép và quy định áp dụng',
      'Luật Quản lý, sử dụng tài sản công 15/2017/QH14 và Luật Đất đai 31/2024/QH15: quản lý, sử dụng, khai thác, cho thuê, liên doanh, liên kết tài sản công, đất đai đúng thẩm quyền, mục đích và trình tự',
      'không khai danh mục thiết bị hay quy chế đầu tư chưa đối chiếu thành năng lực đã chứng minh',
    ]) {
      expect(norm(phase18) + ' ' + norm(doc), needle).toContain(needle);
    }
    for (const needle of [
      'Chiến lược, quy hoạch và danh mục đầu tư bệnh viện',
      'Dự án xây dựng, cải tạo cơ sở vật chất',
      'Trang thiết bị y tế và đo lường',
      'Hạ tầng kỹ thuật, an toàn cháy và môi trường',
      'Tài sản công, đất đai, liên doanh, liên kết và xã hội hóa',
      'Hiệu quả đầu tư và vòng đời tài sản',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng tuyên bố chiến lược, đầu tư qua hệ thống khi dự án ngoài danh mục vẫn triển khai không quyết định, danh mục không có chủ sở hữu và nguồn vốn, nhu cầu đầu tư không có số liệu hiện trạng, hoặc dữ liệu danh mục đầu tư còn dòng ZZFAKE',
      'dừng tuyên bố cơ sở vật chất qua hệ thống khi hạng mục chưa nghiệm thu vẫn ghi đã hoàn thành, phát sinh không phê duyệt vẫn giải ngân, công trình chưa đủ điều kiện an toàn vẫn đưa vào sử dụng, hoặc dữ liệu dự án còn dòng ZZFAKE',
      'dừng tuyên bố trang thiết bị qua hệ thống khi thiết bị hết hạn kiểm định vẫn ghi sẵn sàng, thiết bị hỏng không có trạng thái và phương án thay thế, cảnh báo thu hồi chưa xử lý vẫn sử dụng, hoặc dữ liệu thiết bị còn dòng ZZFAKE',
      'dừng tuyên bố hạ tầng qua hệ thống khi hệ thống quá hạn kiểm tra vẫn ghi đạt, sự cố nghiêm trọng không ghi nhật ký, phương án dự phòng chưa diễn tập vẫn khai sẵn sàng, hoặc dữ liệu hạ tầng còn dòng ZZFAKE',
      'dừng tuyên bố tài sản, liên kết qua hệ thống khi tài sản dùng ngoài phê duyệt vẫn ghi đúng quy định, hợp đồng hết hạn vẫn thu, chi không phương án xử lý, phân chia thu, chi lệch hợp đồng chưa giải trình, hoặc dữ liệu tài sản còn dòng ZZFAKE',
      'dừng mở rộng đầu tư, hạ tầng khi chỉ số không rõ định nghĩa và mẫu số, thiết bị công suất thấp vẫn mua thêm cùng loại không giải trình, kiến nghị sau đầu tư quá hạn vẫn ghi đã đóng, hoặc tranh chấp tài sản, hợp đồng liên kết chưa xử lý vẫn tuyên bố đầu tư hiệu quả',
      'Giai đoạn 18 không tạo quyền tuyên bố mới',
      'một kỳ công suất sử dụng cao không thành cam kết thu hồi vốn đầu tư',
    ]) {
      expect(norm(phase18), needle).toContain(needle);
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
      'cam kết không gian lận tại bệnh viện khách hàng',
      'cam kết không tham nhũng tại bệnh viện khách hàng',
      'đã tuân thủ tuyệt đối tại bệnh viện khách hàng',
      'đã đạt chuẩn quản trị bệnh viện',
      'đã đạt chuẩn cơ sở vật chất tại bệnh viện khách hàng',
      'cam kết thu hồi vốn đầu tư tại bệnh viện khách hàng',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 18',
      'chiến lược',
      'danh mục đầu tư',
      'trang thiết bị y tế',
      'kiểm định, hiệu chuẩn',
      'phòng cháy chữa cháy',
      'tài sản công',
      'hiệu quả đầu tư',
      'nghiệm thu',
      'Phê duyệt đồng bộ dot-3246',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
