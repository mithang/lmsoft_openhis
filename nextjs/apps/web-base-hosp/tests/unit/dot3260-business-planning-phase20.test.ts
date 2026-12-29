import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3260 planning kinh doanh giai đoạn 20 trên nền V2.2
 * ca78b5a3d, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu mười chín giai đoạn để chọn chủ đề chưa trùng
 * là dược khép kín và an toàn sử dụng thuốc, đối chiếu sổ pilot
 * 99+1+0, residual dot-3256 chưa residual nào đóng, chốt GO có điều
 * kiện và NO-GO năm tuyên bố dot-3257, rà soát ZZFAKE dot-3251 đã
 * bịt bốn mươi bảy dạng phá hoại hình thức nữa nhưng tồn đọng
 * synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo
 * và nội dung RS2_SQL còn chặn chạy thật, Luật Dược 105/2016/QH13
 * sửa đổi bởi Luật 44/2024/QH15, Nghị định 163/2025/NĐ-CP, Thông tư
 * 26/2025/TT-BYT kê đơn điện tử, Thông tư 18/2026/TT-BYT thuốc kiểm
 * soát đặc biệt, Thông tư 20/2022/TT-BYT thuốc bảo hiểm y tế, Luật
 * Bảo hiểm y tế sửa đổi 51/2024/QH15, Luật Bảo vệ dữ liệu cá nhân
 * 91/2025/QH15 và mẫu VNPT HIS, Viettel HIS, FPT eHospital, Epic,
 * Oracle Health, Bahmni)
 * → Review (senior tự phê duyệt chi tiết giai đoạn 20 dược khép kín
 * và an toàn sử dụng thuốc) → Development (chỉ tài liệu planning
 * giai đoạn 20, một dòng chỉ mục đồng bộ trong planning dot-3102 và
 * khóa này, không sửa mã sản phẩm) → Testing (khóa này: số pilot
 * khớp sổ, đủ sáu bước 20.1 đến 20.6 gắn toàn bộ P0/P1/P2, DOD đo
 * được, rủi ro pháp lý Việt Nam từng bước, cổng vào/ra, cấm bịa số
 * liệu thị trường, giá bán, tuân thủ và khách hàng, tiếng Việt có
 * dấu; không đăng nhập, không gửi dữ liệu ghi, không dựng bản mới)
 * → Review (pilot không thay UAT, nghiệm thu P1/P2 và điều kiện
 * thoát giai đoạn 4 đến 19, PASS* không nâng thành PASS sạch,
 * degrade không thành dữ liệu thật, bịt dạng phá hoại hình thức
 * ZZFAKE không thành lần dọn thật, danh mục thuốc không thành kê
 * đơn đúng, cảnh báo tương tác không thành đã ngăn sai sót thuốc)
 * → Publishing (ghi nhận trên nhánh riêng chờ parent; không tự hợp
 * nhất, không tự đẩy, không sang cổng khác khi người dùng chưa đồng
 * ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-phase20-dot3260.md');
const index = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3256.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3257.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3251.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

describe('dot3260 đồng bộ pilot và chi tiết giai đoạn 20 dược khép kín và an toàn sử dụng thuốc', () => {
  it('nền đồng bộ, phạm vi một cổng, tài liệu nền và dòng chỉ mục tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3260',
      'Nền `V2.2` tại `ca78b5a3d`',
      'nhánh `dot-3260-business-planning`',
      'chỉ tài liệu planning và khóa kiểm thử dot3260 (`tests/unit/dot3260-business-planning-phase20.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      '461/461 mục',
      'docs/planning-kinh-doanh-dot3102.md',
      'docs/planning-kinh-doanh-phase19-dot3253.md',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3256.md',
      'docs/demo-gonogo-screenshots-dot3257.md',
      'docs/zzfake-verify-readonly-dot3251.md',
      'docs/decisions-vn-group34.md',
      'docs/ux-redesign-senior-approve.md',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
    expect(existsSync(join(appRoot, 'tests/unit/dot3260-business-planning-phase20.test.ts'))).toBe(true);
    for (const needle of [
      'Đồng bộ dot-3260',
      'giai đoạn 20 dược khép kín và an toàn sử dụng thuốc',
      'docs/planning-kinh-doanh-phase20-dot3260.md',
      'tests/unit/dot3260-business-planning-phase20.test.ts',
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
      'Residual dot-3256 kết luận chưa residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `ca78b5a3d` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3257, đồng thời NO-GO năm tuyên bố',
      'tuyên bố bộ ảnh final23 đã PASS trọn vòng gồm phiên rảnh hay là ảnh của chính cơ sở `ca78b5a3d`',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 20, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12, giai đoạn 13, giai đoạn 14, giai đoạn 15, giai đoạn 16, giai đoạn 17, giai đoạn 18 hay giai đoạn 19',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh kê đơn điện tử, dược lâm sàng, cấp phát thuốc, thuốc kiểm soát đặc biệt, cảnh giác dược hay liên thông đơn thuốc quốc gia đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3251 đã bịt bốn mươi bảy dạng phá hoại hình thức nữa nhưng tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ danh mục thuốc và kê đơn, hồ sơ dược lâm sàng, hồ sơ cấp phát và dùng thuốc, hồ sơ thuốc kiểm soát đặc biệt, hồ sơ nhà thuốc và bảo hiểm y tế thuốc hay hồ sơ cảnh giác dược ở bất kỳ bước giai đoạn 20 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 20 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    for (const step of [
      '20.1 Danh mục thuốc bệnh viện, hội đồng thuốc và điều trị, phác đồ và kê đơn điện tử',
      '20.2 Dược lâm sàng: rà soát đơn, cảnh báo dị ứng, tương tác, liều và hội chẩn kháng sinh',
      '20.3 Cấp phát, pha chế, chia liều và dùng thuốc tại giường có đối chiếu',
      '20.4 Thuốc kiểm soát đặc biệt, thuốc nguy cơ cao, chuỗi lạnh, tồn kho và thu hồi thuốc',
      '20.5 Nhà thuốc bệnh viện, liên thông đơn thuốc quốc gia, bảo hiểm y tế thuốc, giá và mua sắm thuốc',
      '20.6 Cảnh giác dược, sai sót thuốc, đo lường sử dụng thuốc hợp lý và cải tiến',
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
      'Giai đoạn 20 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu VNPT HIS quản lý dược trong quy trình tiếp nhận đến xuất viện, FPT eHospital kênh người bệnh và chữ ký số, Epic danh sách công việc cá nhân cho đơn chờ ký, Bahmni và OpenMRS tìm kiếm toàn cục không mất ngữ cảnh người bệnh',
      'mẫu Epic cảnh báo có màu kèm chữ cho dị ứng và tương tác, Oracle Health xem và ghi trên cùng một màn hình cho rà soát đơn, VNPT HIS bệnh án điện tử cho tiền sử dùng thuốc, Viettel HIS báo cáo tổng hợp cho sử dụng kháng sinh',
      'không phải cam kết ngày tháng',
      'không hứa ngày liên thông đơn thuốc quốc gia vận hành, ngày không còn sai sót thuốc, ngày đạt mức thực hành tốt nhà thuốc hay ngày giảm chi phí thuốc nào khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 20 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0',
      'Cổng vào giai đoạn 20 (điều kiện bắt đầu, thiếu một mục là chưa mở dược khép kín)',
      'Điều kiện thoát giai đoạn: danh mục thuốc bệnh viện, hội đồng thuốc và điều trị, phác đồ và kê đơn điện tử, dược lâm sàng từ rà soát đơn, cảnh báo dị ứng, tương tác, liều đến hội chẩn kháng sinh, cấp phát, pha chế, chia liều và dùng thuốc tại giường có đối chiếu, thuốc kiểm soát đặc biệt, thuốc nguy cơ cao, chuỗi lạnh, tồn kho và thu hồi thuốc, nhà thuốc bệnh viện, liên thông đơn thuốc quốc gia, bảo hiểm y tế thuốc, giá và mua sắm thuốc, cảnh giác dược, sai sót thuốc, đo lường sử dụng thuốc hợp lý và cải tiến đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3260 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho dược giai đoạn 20',
      'không bán một màn hình kê đơn đẹp đứng một mình',
      'bán năng lực dược khép kín từ danh mục thuốc được hội đồng phê duyệt, kê đơn điện tử có kiểm tra dị ứng và tương tác, dược sĩ rà soát, cấp phát đúng lô, điều dưỡng dùng thuốc có đối chiếu, thuốc kiểm soát đặc biệt truy vết tới từng liều, đến cảnh giác dược và đo lường sử dụng thuốc hợp lý dựa trên hồ sơ thật đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 20 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'thuốc ngoài danh mục kê phải có lý do và phê duyệt ghi nhật ký chứ không kê lặng lẽ',
      'bác sĩ bỏ qua cảnh báo ghi lý do chứ không tắt lặng lẽ',
      'thuốc hết hạn hoặc lô bị thu hồi vẫn ghi đúng trạng thái chứ không ghi sẵn sàng cấp phát',
      'liều bỏ sót, liều từ chối và liều dùng muộn ghi lý do chứ không ghi đã dùng',
      'chênh lệch ghi biên bản chứ không điều chỉnh lặng lẽ',
      'đơn thuốc chưa ký số không liên thông như đơn hợp lệ',
      'chưa đo được mức giảm sai sót hay chi phí nhờ hệ thống thì ghi chưa đo',
      'Cổng vào giai đoạn 20',
      'đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở dược khép kín',
      'Cổng ra giai đoạn 20',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 20', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai kê đơn điện tử, liên thông đơn thuốc quốc gia, cảnh báo tương tác thuốc hay mức thực hành tốt chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành năng lực dược, không khai residual chưa đóng thành tính năng đã có',
      'Luật Dược 105/2016/QH13 sửa đổi bởi Luật 44/2024/QH15 và Nghị định 163/2025/NĐ-CP: đăng ký lưu hành, kê đơn, sử dụng thuốc và quản lý thuốc trong cơ sở khám bệnh, chữa bệnh đúng quy định, thuốc chưa đủ điều kiện lưu hành không đưa vào danh mục như đã đủ điều kiện',
      'Thông tư 26/2025/TT-BYT về đơn thuốc và kê đơn thuốc hóa dược, sinh phẩm trong điều trị ngoại trú: mẫu đơn, thẩm quyền kê đơn, đơn thuốc điện tử lập, hiển thị, ký số, chia sẻ, lưu trữ bằng phương thức điện tử có giá trị pháp lý như đơn giấy và liên thông Hệ thống đơn thuốc quốc gia đúng lộ trình',
      'Thông tư 31/2012/TT-BYT và Thông tư 23/2011/TT-BYT cùng văn bản sửa đổi, bổ sung: dược sĩ lâm sàng rà soát đơn, thông tin thuốc và giám sát phản ứng có hại đúng nhiệm vụ, rà soát lại văn bản còn hiệu lực tại thời điểm ký',
      'kháng sinh có ký hiệu dấu sao phải hội chẩn đúng quy trình mới được quỹ bảo hiểm y tế thanh toán',
      'Thông tư 18/2026/TT-BYT về thuốc và nguyên liệu làm thuốc phải kiểm soát đặc biệt cùng Nghị định 163/2025/NĐ-CP: bảo quản kho, tủ riêng có khóa chắc chắn, người quản lý đủ trình độ, ghi chép xuất, nhập, tồn và bàn giao tủ thuốc trực đúng quy định',
      'Thông tư 20/2022/TT-BYT về danh mục và tỷ lệ, điều kiện thanh toán thuốc bảo hiểm y tế cùng Luật Bảo hiểm y tế sửa đổi 51/2024/QH15 và Nghị định 188/2025/NĐ-CP: sai danh mục, sai điều kiện, thuốc đình chỉ lưu hành hoặc thu hồi dẫn tới không thanh toán, xuất toán',
      'Quyết định 29/QĐ-BYT cùng văn bản sửa đổi, bổ sung: báo cáo đúng mẫu, đúng hạn theo mức độ nghiêm trọng',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: tiền sử dị ứng và dùng thuốc là dữ liệu sức khỏe nhạy cảm, chỉ hiện cho vai trò điều trị',
      'không khai danh mục thuốc hay quy chế dược chưa đối chiếu thành năng lực đã chứng minh',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const needle of [
      'Luật Dược và quản lý thuốc trong bệnh viện',
      'Kê đơn và đơn thuốc điện tử',
      'Dược lâm sàng và sử dụng thuốc',
      'Thuốc kiểm soát đặc biệt',
      'Cảnh giác dược',
      'Bảo hiểm y tế thuốc',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng tuyên bố kê đơn điện tử qua hệ thống khi đơn không chữ ký số vẫn cấp phát như đơn hợp lệ, thuốc ngoài danh mục kê không phê duyệt, bác sĩ ngoài phạm vi hành nghề vẫn kê, hoặc dữ liệu đơn thuốc còn dòng ZZFAKE',
      'dừng tuyên bố dược lâm sàng qua hệ thống khi cảnh báo dị ứng bị tắt toàn cục không phê duyệt, kháng sinh hội chẩn dùng không biên bản vẫn ghi đạt, ý kiến dược sĩ không phản hồi vẫn ghi đã can thiệp, hoặc dữ liệu rà soát đơn còn dòng ZZFAKE',
      'dừng tuyên bố cấp phát, dùng thuốc qua hệ thống khi thuốc hết hạn vẫn cấp phát, liều chưa dùng vẫn ghi đã dùng, thuốc pha chế không nhãn vẫn đưa tới giường bệnh, hoặc dữ liệu cấp phát còn dòng ZZFAKE',
      'dừng tuyên bố thuốc kiểm soát đặc biệt qua hệ thống khi tồn sổ lệch tồn thực tế không biên bản, thuốc thu hồi vẫn cấp phát, nhiệt độ chuỗi lạnh vượt ngưỡng vẫn ghi đạt, hoặc dữ liệu tồn kho còn dòng ZZFAKE',
      'dừng tuyên bố liên thông đơn thuốc, bảo hiểm y tế thuốc qua hệ thống khi đơn chưa ký số đã gửi liên thông như đơn hợp lệ, chi phí thuốc lệch cấp phát chưa giải trình vẫn gửi giám định, giá bán lệch giá kê khai không biên bản, hoặc dữ liệu nhà thuốc còn dòng ZZFAKE',
      'dừng mở rộng dược khép kín khi phản ứng có hại nghiêm trọng chưa báo cáo vẫn tuyên bố an toàn thuốc, chỉ số không rõ định nghĩa và mẫu số, sai sót thuốc lặp lại không hành động khắc phục, hoặc tranh chấp thuốc với người bệnh chưa xử lý vẫn tuyên bố sử dụng thuốc hợp lý',
      'Giai đoạn 20 không tạo quyền tuyên bố mới',
      'một kỳ chỉ số sử dụng thuốc đẹp không thành cam kết mọi đơn thuốc đều hợp lý',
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
      'đã liên thông đơn thuốc quốc gia thành công tại bệnh viện khách hàng',
      'cam kết không còn sai sót thuốc tại bệnh viện khách hàng',
      'cam kết không thất thoát thuốc kiểm soát đặc biệt',
      'cam kết bảo hiểm y tế thanh toán mọi chi phí thuốc tại bệnh viện khách hàng',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 20',
      'dược khép kín',
      'kê đơn điện tử',
      'dược lâm sàng',
      'hội chẩn kháng sinh',
      'thuốc kiểm soát đặc biệt',
      'chuỗi lạnh',
      'cảnh giác dược',
      'sử dụng thuốc hợp lý',
      'Phê duyệt đồng bộ dot-3260',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
