import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3239 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * 9b8077b78, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3236 chưa
 * residual nào đóng, chốt GO có điều kiện và NO-GO năm tuyên bố
 * dot-3231, rà soát ZZFAKE dot-3232 đã bịt mười chín dạng phá hoại
 * hình thức nữa nhưng tồn đọng synonym, view, hàm ngoài sổ, số
 * đếm viết cứng và nội dung RS2_SQL còn chặn chạy thật, Nghị định
 * 05/2019/NĐ-CP kiểm toán nội bộ, Luật Phòng, chống tham nhũng
 * 36/2018/QH14, Luật Thanh tra 11/2022/QH15, Luật Khiếu nại
 * 02/2011/QH13, Luật Tố cáo 25/2018/QH14, Luật Tiếp cận thông tin
 * 104/2016/QH13, Luật Khám bệnh, chữa bệnh 15/2023/QH15, Luật Đấu
 * thầu 22/2023/QH15 và mẫu VNPT HIS, Viettel HIS, FPT eHospital,
 * Epic, Oracle Health)
 * → Review (senior tự phê duyệt chi tiết giai đoạn 17 quản trị rủi
 * ro, tuân thủ, kiểm toán và đạo đức, minh bạch bệnh viện)
 * → Development (chỉ tài liệu planning và khóa này, không sửa mã
 * sản phẩm) → Testing (khóa này: số pilot khớp sổ, đủ sáu bước
 * 17.1 đến 17.6 gắn toàn bộ P0/P1/P2, DOD đo được, rủi ro pháp lý
 * Việt Nam từng bước, cổng vào/ra, cấm bịa số liệu thị trường,
 * giá bán, tuân thủ và khách hàng, tiếng Việt có dấu; không đăng
 * nhập, không gửi dữ liệu ghi, không dựng bản mới)
 * → Review (pilot không thay UAT, nghiệm thu P1/P2 và điều kiện
 * thoát giai đoạn 4 đến 16, PASS* không nâng thành PASS sạch,
 * degrade không thành dữ liệu thật, bịt dạng phá hoại hình thức
 * ZZFAKE không thành lần dọn thật, sổ rủi ro không thành không
 * còn rủi ro, một kỳ không phát hiện vi phạm không thành không
 * gian lận) → Publishing (ghi nhận trên nhánh riêng chờ parent;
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
const residual = read('docs/pilot-residual-production-dot3236.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3231.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3232.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase17Start = doc.indexOf('### Giai đoạn 17');
const section6Start = doc.indexOf('## 6. Tiêu chí hoàn thành đo được');
const phase17 = phase17Start >= 0 && section6Start > phase17Start
  ? doc.slice(phase17Start, section6Start)
  : '';

describe('dot3239 đồng bộ pilot và chi tiết giai đoạn 17 quản trị rủi ro, tuân thủ, kiểm toán, đạo đức, minh bạch bệnh viện', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3239',
      'Nền `V2.2` tại `9b8077b78`',
      'nhánh `dot-3239-business-planning`',
      'chỉ tài liệu và khóa kiểm thử dot3239 (`tests/unit/dot3239-business-planning-phase17.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3239-business-planning-phase17.test.ts',
      '461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3236.md',
      'docs/demo-gonogo-screenshots-dot3231.md',
      'docs/zzfake-verify-readonly-dot3232.md',
      'docs/decisions-vn-group34.md',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
    expect(existsSync(join(appRoot, 'tests/unit/dot3239-business-planning-phase17.test.ts'))).toBe(true);
  });

  it('số pilot 99+1+0 khớp sổ, residual, chốt GO/NO-GO và rà soát ZZFAKE, không mở khóa tuyên bố', () => {
    expect(tracker).toContain('99+1+0 = 100');
    expect(norm(residual)).toContain('chưa residual nào đóng');
    expect(gonogo).toContain('99+1+0 = 100');
    expect(gonogo).toContain('GO có điều kiện');
    expect(gonogo).toContain('NO-GO');
    expect(zzfake).toContain('ZZFAKE');
    for (const needle of [
      'sổ pilot hiện hành vẫn là 99+1+0 = 100',
      '99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc `xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp',
      'Residual dot-3236 kết luận chưa residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `9b8077b78` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3231, đồng thời NO-GO năm tuyên bố',
      'tuyên bố bản của cơ sở `4b37c4faf` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final21 là ảnh của chính cơ sở `4b37c4faf`',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 17, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12, giai đoạn 13, giai đoạn 14, giai đoạn 15 hay giai đoạn 16',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh sổ rủi ro, tuân thủ pháp lý, kiểm toán nội bộ, phòng chống gian lận, tham nhũng, khiếu nại, tố cáo hay minh bạch, giải trình đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3232 đã bịt mười chín dạng phá hoại hình thức nữa nhưng tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng và nội dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ quản trị rủi ro, hồ sơ tuân thủ và thanh tra, hồ sơ kiểm toán nội bộ và phòng chống gian lận, hồ sơ đạo đức, khiếu nại và tố cáo, hồ sơ minh bạch và giải trình hay hồ sơ đo lường và văn hóa tuân thủ ở bất kỳ bước giai đoạn 17 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase17), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 17 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    expect(phase17).not.toBe('');
    for (const step of [
      '17.1 Quản trị rủi ro doanh nghiệp, khẩu vị rủi ro, sổ rủi ro và kế hoạch ứng phó',
      '17.2 Tuân thủ pháp lý, theo dõi nghĩa vụ, thanh tra, kiểm tra và khắc phục kiến nghị',
      '17.3 Kiểm toán nội bộ, kiểm soát nội bộ, phòng chống gian lận, tham nhũng, lãng phí và xung đột lợi ích',
      '17.4 Đạo đức nghề nghiệp, y đức, khiếu nại, tố cáo và bảo vệ người tố cáo',
      '17.5 Minh bạch, công khai, trách nhiệm giải trình, quan hệ cơ quan quản lý và truyền thông khủng hoảng',
      '17.6 Đo lường rủi ro, tuân thủ, bảo đảm độc lập, cải tiến và văn hóa tuân thủ',
    ]) {
      expect(norm(phase17), step).toContain(step);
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
      'Giai đoạn 17 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu VNPT HIS báo cáo cho các cấp quản lý và thống kê bảo hiểm y tế, Viettel HIS quản lý tổng thể và báo cáo tổng hợp, FPT eHospital báo cáo cho nhà quản lý, Epic danh sách công việc cá nhân cho việc ứng phó rủi ro',
      'mẫu VNPT HIS hạn chế gian lận và cảnh báo trùng thẻ bảo hiểm y tế, Viettel HIS quản lý tổng thể và báo cáo tổng hợp, FPT eHospital quản lý tài chính chặt chẽ qua hệ thống báo cáo, Epic không gian làm việc theo vai trò',
      'không phải cam kết ngày tháng',
      'không hứa ngày không còn rủi ro, ngày không gian lận, ngày không tham nhũng hay ngày đạt chuẩn quản trị nào khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 17 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0',
      'Cổng vào giai đoạn 17 (điều kiện bắt đầu, thiếu một mục là chưa mở quản trị rủi ro, tuân thủ và kiểm toán)',
      'Điều kiện thoát giai đoạn: quản trị rủi ro doanh nghiệp, khẩu vị rủi ro, sổ rủi ro và kế hoạch ứng phó, tuân thủ pháp lý, theo dõi nghĩa vụ, thanh tra, kiểm tra và khắc phục kiến nghị, kiểm toán nội bộ, kiểm soát nội bộ, phòng chống gian lận, tham nhũng, lãng phí và xung đột lợi ích, đạo đức nghề nghiệp, y đức, khiếu nại, tố cáo và bảo vệ người tố cáo, minh bạch, công khai, trách nhiệm giải trình, quan hệ cơ quan quản lý và truyền thông khủng hoảng, đo lường rủi ro, tuân thủ, bảo đảm độc lập, cải tiến và văn hóa tuân thủ đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase17), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3239 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho quản trị rủi ro, tuân thủ và kiểm toán giai đoạn 17',
      'không bán một sổ rủi ro đẹp đứng một mình',
      'bán năng lực quản trị rủi ro, tuân thủ và kiểm toán khép kín từ sổ rủi ro, kiểm soát nội bộ, kiểm toán độc lập, khiếu nại, tố cáo đến minh bạch và khắc phục kiến nghị dựa trên hồ sơ thật đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 17 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'rủi ro vượt khẩu vị rủi ro đã phê duyệt có quyết định xử lý của cấp có thẩm quyền chứ không tự hạ mức lặng lẽ',
      'kiến nghị quá hạn vẫn ghi quá hạn chứ không ghi đã khắc phục',
      'người làm kiểm toán nội bộ không kiểm toán công việc mình kiêm nhiệm',
      'trường hợp kiêm nhiệm không tách được có kiểm soát bù trừ được phê duyệt',
      'danh tính người tố cáo và nội dung tố cáo chỉ truy cập theo vai trò được phân công',
      'số liệu công khai đối chiếu khớp báo cáo nguồn kỳ tương ứng, sai lệch được đính chính công khai chứ không sửa lặng lẽ',
      'chưa đo được văn hóa tuân thủ, hiệu quả phòng chống gian lận hay mức giảm vi phạm thì ghi chưa đo, không suy từ một kỳ không phát hiện vi phạm',
      'Cổng vào giai đoạn 17',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở quản trị rủi ro, tuân thủ và kiểm toán',
      'Cổng ra giai đoạn 17',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 17', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai không gian lận, không tham nhũng, tuân thủ tuyệt đối hay kiểm toán độc lập chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành năng lực quản trị rủi ro, không khai residual chưa đóng thành tính năng đã có',
      'Nghị định 05/2019/NĐ-CP về kiểm toán nội bộ trong đơn vị sự nghiệp công lập và doanh nghiệp: độc lập, khách quan, người làm kiểm toán nội bộ không kiêm nhiệm công việc thuộc đối tượng kiểm toán',
      'Luật Phòng, chống tham nhũng 36/2018/QH14 về công khai, minh bạch, kiểm soát xung đột lợi ích, kê khai tài sản, thu nhập theo đối tượng và xử lý hành vi tham nhũng',
      'Luật Thanh tra 11/2022/QH15 về hoạt động thanh tra, kết luận thanh tra và xử lý sau thanh tra theo thẩm quyền: không cản trở thanh tra, không sửa hồ sơ để đối phó thanh tra',
      'Luật Khiếu nại 02/2011/QH13 về trình tự, thẩm quyền và thời hạn giải quyết khiếu nại, Luật Tố cáo 25/2018/QH14 về giải quyết tố cáo, bảo vệ người tố cáo và xử lý hành vi trả thù, trù dập theo văn bản còn hiệu lực',
      'Luật Tiếp cận thông tin 104/2016/QH13 về công khai thông tin của cơ quan nhà nước theo phạm vi áp dụng',
      'không khai sổ rủi ro hay quy chế tuân thủ chưa đối chiếu thành năng lực đã chứng minh',
    ]) {
      expect(norm(phase17) + ' ' + norm(doc), needle).toContain(needle);
    }
    for (const needle of [
      'Quản trị rủi ro và khẩu vị rủi ro bệnh viện',
      'Tuân thủ, thanh tra và khắc phục kiến nghị',
      'Kiểm toán nội bộ, kiểm soát nội bộ và phòng, chống tham nhũng',
      'Đạo đức nghề nghiệp, khiếu nại, tố cáo và bảo vệ người tố cáo',
      'Minh bạch, công khai và trách nhiệm giải trình',
      'Đo lường rủi ro, tuân thủ và văn hóa tuân thủ',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng tuyên bố quản trị rủi ro qua hệ thống khi rủi ro vượt ngưỡng vẫn vận hành không quyết định, sổ rủi ro không có chủ sở hữu và hạn rà soát, sự cố nghiêm trọng không ghi vào sổ, hoặc dữ liệu sổ rủi ro còn dòng ZZFAKE',
      'dừng tuyên bố tuân thủ qua hệ thống khi nghĩa vụ quá hạn không có trạng thái xử lý, kiến nghị cơ quan có thẩm quyền quá hạn vẫn ghi đã khắc phục, hồ sơ bị sửa ngược trước thanh tra, hoặc dữ liệu tuân thủ còn dòng ZZFAKE',
      'dừng tuyên bố kiểm toán, kiểm soát qua hệ thống khi người kiểm toán kiêm nhiệm đơn vị được kiểm toán, một người vừa tạo vừa phê duyệt giao dịch trọng yếu không kiểm soát bù trừ, xung đột lợi ích chưa khai báo vẫn tham gia quyết định mua sắm, hoặc dữ liệu kiểm toán còn dòng ZZFAKE',
      'dừng tuyên bố đạo đức, khiếu nại qua hệ thống khi danh tính người tố cáo bị lộ ngoài vai trò được phân công, hồ sơ quá hạn vẫn ghi đã giải quyết, người bị tố cáo tự giải quyết hồ sơ của mình, hoặc dữ liệu khiếu nại, tố cáo còn dòng ZZFAKE',
      'dừng tuyên bố minh bạch qua hệ thống khi số liệu công khai lệch báo cáo nguồn chưa đính chính, thông tin chưa kiểm chứng được phát ngôn thành sự thật, nội dung công khai lộ dữ liệu người bệnh, hoặc dữ liệu công khai còn dòng ZZFAKE',
      'dừng mở rộng quản trị rủi ro, tuân thủ khi chỉ số không rõ định nghĩa và mẫu số, kiến nghị quá hạn vẫn ghi đã đóng, một kỳ không phát hiện vi phạm vẫn tuyên bố không gian lận, hoặc tranh chấp trách nhiệm vi phạm chưa xử lý vẫn tuyên bố bệnh viện tuân thủ tuyệt đối',
      'Giai đoạn 17 không tạo quyền tuyên bố mới',
      'một kỳ không phát hiện vi phạm không thành cam kết văn hóa tuân thủ',
    ]) {
      expect(norm(phase17), needle).toContain(needle);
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
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 17',
      'quản trị rủi ro',
      'kiểm toán nội bộ',
      'xung đột lợi ích',
      'bảo vệ người tố cáo',
      'trách nhiệm giải trình',
      'văn hóa tuân thủ',
      'nghiệm thu',
      'Phê duyệt đồng bộ dot-3239',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
