import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3253 planning kinh doanh giai đoạn 19 trên nền V2.2
 * 4d64fcd42, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu mười tám giai đoạn trong planning dot-3102 để
 * chọn chủ đề chưa trùng là cận lâm sàng khép kín, đối chiếu sổ
 * pilot 99+1+0, residual dot-3249 chưa residual nào đóng, chốt GO
 * có điều kiện và NO-GO năm tuyên bố dot-3250, rà soát ZZFAKE
 * dot-3251 đã bịt bốn mươi bảy dạng phá hoại hình thức nữa nhưng
 * tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều
 * kiện giả mạo và nội dung RS2_SQL còn chặn chạy thật, Luật Khám
 * bệnh, chữa bệnh 15/2023/QH15, Nghị định 98/2021/NĐ-CP trang
 * thiết bị y tế, Luật Đo lường 04/2011/QH12, Luật Năng lượng
 * nguyên tử 18/2008/QH12, Thông tư 26/2013/TT-BYT truyền máu,
 * Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Luật Bảo vệ dữ liệu cá
 * nhân 91/2025/QH15 và mẫu VNPT HIS, Viettel HIS, FPT eHospital,
 * Epic, Oracle Health, Bahmni)
 * → Review (senior tự phê duyệt chi tiết giai đoạn 19 cận lâm sàng
 * khép kín: xét nghiệm, chẩn đoán hình ảnh, giải phẫu bệnh và
 * ngân hàng máu) → Development (chỉ tài liệu planning giai đoạn
 * 19, một dòng chỉ mục đồng bộ trong planning dot-3102 và khóa
 * này, không sửa mã sản phẩm) → Testing (khóa này: số pilot khớp
 * sổ, đủ sáu bước 19.1 đến 19.6 gắn toàn bộ P0/P1/P2, DOD đo
 * được, rủi ro pháp lý Việt Nam từng bước, cổng vào/ra, cấm bịa
 * số liệu thị trường, giá bán, tuân thủ và khách hàng, tiếng Việt
 * có dấu; không đăng nhập, không gửi dữ liệu ghi, không dựng bản
 * mới) → Review (pilot không thay UAT, nghiệm thu P1/P2 và điều
 * kiện thoát giai đoạn 4 đến 18, PASS* không nâng thành PASS
 * sạch, degrade không thành dữ liệu thật, bịt dạng phá hoại hình
 * thức ZZFAKE không thành lần dọn thật, danh mục chỉ định không
 * thành kết quả đúng, ảnh lưu trữ được không thành chẩn đoán
 * đúng) → Publishing (ghi nhận trên nhánh riêng chờ parent; không
 * tự hợp nhất, không tự đẩy, không sang cổng khác khi người dùng
 * chưa đồng ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-phase19-dot3253.md');
const index = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3249.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3250.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3251.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

describe('dot3253 đồng bộ pilot và chi tiết giai đoạn 19 cận lâm sàng khép kín: xét nghiệm, chẩn đoán hình ảnh, giải phẫu bệnh và ngân hàng máu', () => {
  it('nền đồng bộ, phạm vi một cổng, tài liệu nền và dòng chỉ mục tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3253',
      'Nền `V2.2` tại `4d64fcd42`',
      'nhánh `dot-3253-business-planning`',
      'chỉ tài liệu planning và khóa kiểm thử dot3253 (`tests/unit/dot3253-business-planning-phase19.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      '461/461 mục',
      'docs/planning-kinh-doanh-dot3102.md',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3249.md',
      'docs/demo-gonogo-screenshots-dot3250.md',
      'docs/zzfake-verify-readonly-dot3251.md',
      'docs/decisions-vn-group34.md',
      'docs/ux-redesign-senior-approve.md',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
    expect(existsSync(join(appRoot, 'tests/unit/dot3253-business-planning-phase19.test.ts'))).toBe(true);
    for (const needle of [
      'Đồng bộ dot-3253',
      'giai đoạn 19 cận lâm sàng khép kín',
      'docs/planning-kinh-doanh-phase19-dot3253.md',
      'tests/unit/dot3253-business-planning-phase19.test.ts',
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
      'Residual dot-3249 kết luận chưa residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `4d64fcd42` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3250, đồng thời NO-GO năm tuyên bố',
      'tuyên bố bản của cơ sở `7f3379bbf` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final23 là ảnh của chính cơ sở `7f3379bbf`',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 19, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12, giai đoạn 13, giai đoạn 14, giai đoạn 15, giai đoạn 16, giai đoạn 17 hay giai đoạn 18',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh xét nghiệm, chẩn đoán hình ảnh, giải phẫu bệnh, ngân hàng máu, kết quả nguy kịch hay thời gian trả kết quả đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3251 đã bịt bốn mươi bảy dạng phá hoại hình thức nữa nhưng tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ chỉ định và truy vết mẫu, hồ sơ xét nghiệm và kiểm soát chất lượng, hồ sơ chẩn đoán hình ảnh và thăm dò chức năng, hồ sơ giải phẫu bệnh và ngân hàng máu, hồ sơ liên thông kết quả hay hồ sơ chất lượng và thời gian trả kết quả cận lâm sàng ở bất kỳ bước giai đoạn 19 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 19 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    for (const step of [
      '19.1 Chỉ định cận lâm sàng, tiếp nhận mẫu và người bệnh, định danh và truy vết mẫu',
      '19.2 Xét nghiệm: phân tích, kiểm soát chất lượng nội kiểm và ngoại kiểm, duyệt trả kết quả và kết quả nguy kịch',
      '19.3 Chẩn đoán hình ảnh và thăm dò chức năng: lịch thực hiện, an toàn bức xạ, đọc kết quả và lưu trữ ảnh y tế',
      '19.4 Giải phẫu bệnh, tế bào học và ngân hàng máu, truyền máu',
      '19.5 Liên thông kết quả vào hồ sơ bệnh án điện tử, bảo hiểm y tế, trả kết quả cho người bệnh và hội chẩn',
      '19.6 Chất lượng cận lâm sàng, an toàn, đo lường thời gian trả kết quả và cải tiến',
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
      'Giai đoạn 19 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu VNPT HIS kết nối xét nghiệm và chẩn đoán hình ảnh, FPT eHospital hàng đợi thông minh cho lịch chụp và lấy mẫu, Epic danh sách công việc cá nhân cho hàng đợi mẫu, Bahmni và OpenMRS tìm kiếm toàn cục không mất ngữ cảnh người bệnh',
      'mẫu VNPT HIS kết nối xét nghiệm, Viettel HIS quản lý vật tư và báo cáo tổng hợp cho hóa chất xét nghiệm, Epic cảnh báo có màu kèm chữ cho kết quả nguy kịch, Oracle Health xem và ghi trên cùng một màn hình cho duyệt kết quả',
      'không phải cam kết ngày tháng',
      'không hứa ngày kết nối máy xét nghiệm, ngày lưu trữ ảnh y tế vận hành, ngày đạt mức chất lượng phòng xét nghiệm hay ngày trả kết quả nhanh hơn nào khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 19 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0',
      'Cổng vào giai đoạn 19 (điều kiện bắt đầu, thiếu một mục là chưa mở cận lâm sàng khép kín)',
      'Điều kiện thoát giai đoạn: chỉ định cận lâm sàng, tiếp nhận mẫu và người bệnh, định danh và truy vết mẫu, xét nghiệm từ phân tích, kiểm soát chất lượng nội kiểm và ngoại kiểm, duyệt trả kết quả đến kết quả nguy kịch, chẩn đoán hình ảnh và thăm dò chức năng từ lịch thực hiện, an toàn bức xạ, đọc kết quả đến lưu trữ ảnh y tế, giải phẫu bệnh, tế bào học và ngân hàng máu, truyền máu, liên thông kết quả vào hồ sơ bệnh án điện tử, bảo hiểm y tế, trả kết quả cho người bệnh và hội chẩn, chất lượng cận lâm sàng, an toàn, đo lường thời gian trả kết quả và cải tiến đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3253 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho cận lâm sàng giai đoạn 19',
      'không bán một màn hình trả kết quả đẹp đứng một mình',
      'bán năng lực cận lâm sàng khép kín từ chỉ định, định danh mẫu, phân tích và kiểm soát chất lượng, đọc ảnh và bệnh phẩm, cấp phát máu, liên thông kết quả vào hồ sơ bệnh án điện tử đến đo lường thời gian trả kết quả dựa trên hồ sơ thật đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 19 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'mẫu không đạt tiêu chí tiếp nhận ghi rõ lý do từ chối và chỉ định lấy lại chứ không phân tích lặng lẽ',
      'kết quả ngoài khoảng kiểm soát chất lượng nội kiểm vẫn ghi đúng trạng thái chứ không ghi đạt',
      'ảnh chưa đọc, đọc sơ bộ và đọc chính thức ghi đúng trạng thái chứ không ghi đã có kết quả',
      'máu hết hạn hoặc không đạt sàng lọc vẫn ghi đúng trạng thái chứ không ghi sẵn sàng cấp phát',
      'kết quả chưa duyệt không hiện như kết quả chính thức cho người bệnh và bác sĩ ngoài khoa cận lâm sàng',
      'chưa đo được thời gian trả kết quả hay mức cải thiện chất lượng nhờ hệ thống thì ghi chưa đo, không suy từ việc máy mới được kết nối',
      'Cổng vào giai đoạn 19',
      'đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở cận lâm sàng khép kín',
      'Cổng ra giai đoạn 19',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 19', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai kết nối máy xét nghiệm, lưu trữ ảnh y tế, mức chất lượng phòng xét nghiệm, thời gian trả kết quả hay năng lực cận lâm sàng chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành năng lực cận lâm sàng, không khai residual chưa đóng thành tính năng đã có',
      'Luật Khám bệnh, chữa bệnh 15/2023/QH15 và Nghị định 96/2023/NĐ-CP cùng Thông tư 32/2023/TT-BYT: chỉ định, biểu mẫu và hồ sơ cận lâm sàng đúng quy định, người thực hiện đúng phạm vi hành nghề',
      'Quyết định 2429/QĐ-BYT cùng văn bản sửa đổi, bổ sung: phòng xét nghiệm chỉ khai mức chất lượng đã được đánh giá, không tự khai đạt mức cao hơn bằng chứng',
      'Nghị định 98/2021/NĐ-CP về quản lý trang thiết bị y tế và Luật Đo lường 04/2011/QH12: máy phân tích, hóa chất và phương tiện đo phải đủ điều kiện lưu hành, kiểm định và hiệu chuẩn đúng hạn',
      'Luật Năng lượng nguyên tử 18/2008/QH12 và quy định an toàn bức xạ còn hiệu lực: cơ sở, thiết bị và nhân viên bức xạ phải đủ điều kiện, liều chiếu và bảo vệ người bệnh, nhân viên đúng quy định',
      'Thông tư 26/2013/TT-BYT cùng văn bản sửa đổi, bổ sung còn hiệu lực về hoạt động truyền máu: tuyển chọn người hiến, xét nghiệm sàng lọc, bảo quản, cấp phát và theo dõi phản ứng truyền máu đúng quy định, không cấp phát máu chưa đủ điều kiện sàng lọc như đã đủ điều kiện',
      'Luật Phòng, chống bệnh truyền nhiễm 03/2007/QH12: kết quả xét nghiệm bệnh truyền nhiễm thuộc diện báo cáo phải báo cáo đúng quy định, không giữ trong hệ thống nội bộ',
      'Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP và Quyết định 130/QĐ-BYT cùng văn bản sửa đổi về định dạng XML: sai danh mục, sai giá hoặc thiếu kết quả kèm chỉ định dẫn tới xuất toán',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: nhãn mẫu và màn hình hàng đợi chỉ hiện thông tin tối thiểu, dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm',
      'không khai danh mục chỉ định hay quy chế cận lâm sàng chưa đối chiếu thành năng lực đã chứng minh',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const needle of [
      'Chỉ định, mẫu và kết quả cận lâm sàng',
      'Chất lượng xét nghiệm',
      'Trang thiết bị, hóa chất và đo lường',
      'An toàn bức xạ',
      'Truyền máu và giải phẫu bệnh',
      'Hồ sơ bệnh án điện tử và chữ ký số',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng tuyên bố truy vết mẫu qua hệ thống khi mẫu không mã định danh vẫn phân tích, mẫu nhầm người bệnh không có biên bản sự cố, chỉ định không bác sĩ vẫn thực hiện, hoặc dữ liệu chỉ định còn dòng ZZFAKE',
      'dừng tuyên bố xét nghiệm qua hệ thống khi kiểm soát chất lượng không đạt vẫn trả kết quả như đạt, kết quả nguy kịch không xác nhận đã nhận vẫn ghi đã thông báo, kết quả sửa không giữ bản gốc, hoặc dữ liệu xét nghiệm còn dòng ZZFAKE',
      'dừng tuyên bố chẩn đoán hình ảnh qua hệ thống khi ảnh nhầm người bệnh vẫn trả kết quả, thiết bị hết hạn kiểm định, kiểm xạ vẫn chụp như đạt, phiếu kết quả không bác sĩ đọc vẫn ghi đã duyệt, hoặc dữ liệu ảnh còn dòng ZZFAKE',
      'dừng tuyên bố giải phẫu bệnh, truyền máu qua hệ thống khi bệnh phẩm nhầm người bệnh vẫn kết luận, máu hết hạn hoặc chưa sàng lọc vẫn cấp phát, phản ứng truyền máu không ghi nhật ký và báo cáo, hoặc dữ liệu bệnh phẩm và máu còn dòng ZZFAKE',
      'dừng tuyên bố liên thông kết quả qua hệ thống khi kết quả chưa duyệt đã trả người bệnh như chính thức, kết quả vào nhầm hồ sơ người bệnh không có biên bản khắc phục, dữ liệu giám định lệch chỉ định chưa giải trình vẫn gửi, hoặc dữ liệu liên thông còn dòng ZZFAKE',
      'dừng mở rộng cận lâm sàng khi chỉ số không rõ định nghĩa và mẫu số, sự cố nhầm mẫu hoặc nhầm ảnh lặp lại không hành động khắc phục, kiến nghị chất lượng quá hạn vẫn ghi đã đóng, hoặc tranh chấp kết quả với người bệnh chưa xử lý vẫn tuyên bố cận lâm sàng an toàn',
      'Giai đoạn 19 không tạo quyền tuyên bố mới',
      'một kỳ thời gian trả kết quả nhanh không thành cam kết mọi kết quả đều đúng hẹn',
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
      'đã đạt chuẩn cận lâm sàng tại bệnh viện khách hàng',
      'cam kết kết quả xét nghiệm luôn chính xác',
      'cam kết luôn đủ máu an toàn tại bệnh viện khách hàng',
      'cam kết trả kết quả đúng hẹn tại bệnh viện khách hàng',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 19',
      'cận lâm sàng khép kín',
      'truy vết mẫu',
      'kiểm soát chất lượng nội kiểm và ngoại kiểm',
      'kết quả nguy kịch',
      'an toàn bức xạ',
      'giải phẫu bệnh',
      'ngân hàng máu',
      'thời gian trả kết quả',
      'Phê duyệt đồng bộ dot-3253',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
