import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3184 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * caef9ca54, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3181 chưa
 * residual nào đóng, chốt GO có điều kiện và NO-GO năm tuyên bố
 * dot-3182, rà soát ZZFAKE dot-3180 đã bịt sáu họ khe hở hình thức
 * nhưng tồn đọng synonym và nội dung RS2_SQL còn chặn chạy thật,
 * Luật Khám bệnh, chữa bệnh 15/2023/QH15, Luật An toàn, vệ sinh lao
 * động 84/2015/QH13, Luật Dược 105/2016/QH13, Nghị định
 * 98/2021/NĐ-CP về thiết bị y tế, Luật Bảo vệ môi trường
 * 72/2020/QH14 và mẫu VNPT HIS, Viettel HIS, FPT eHospital, Epic,
 * Oracle Health) → Review (senior tự phê duyệt chi tiết giai đoạn
 * 11 vận hành bệnh viện thông minh, trung tâm điều hành và bền
 * vững) → Development (chỉ tài liệu planning và khóa này, không
 * sửa mã sản phẩm) → Testing (khóa này: số pilot khớp sổ, đủ sáu
 * bước 11.1 đến 11.6 gắn toàn bộ P0/P1/P2, DOD đo được, rủi ro
 * pháp lý Việt Nam từng bước, cổng vào/ra, cấm bịa số liệu thị
 * trường, giá bán, tuân thủ và khách hàng, tiếng Việt có dấu;
 * không đăng nhập, không gửi dữ liệu ghi, không dựng bản mới) →
 * Review (pilot không thay UAT, nghiệm thu P1/P2 và điều kiện thoát
 * giai đoạn 4 đến 10, PASS* không nâng thành PASS sạch, degrade
 * không thành dữ liệu thật, bịt khe hở hình thức ZZFAKE không
 * thành lần dọn thật, trung tâm điều hành không thành cam kết hết
 * tắc nghẽn, đo năng lượng không thành chứng nhận bệnh viện xanh)
 * → Publishing (ghi nhận trên nhánh riêng chờ parent; không tự hợp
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
const residual = read('docs/pilot-residual-production-dot3181.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3182.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3180.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase11Start = doc.indexOf('### Giai đoạn 11');
const section6Start = doc.indexOf('## 6. Tiêu chí hoàn thành đo được');
const phase11 = phase11Start >= 0 && section6Start > phase11Start
  ? doc.slice(phase11Start, section6Start)
  : '';

describe('dot3184 đồng bộ pilot và chi tiết giai đoạn 11 vận hành bệnh viện thông minh, trung tâm điều hành, bền vững', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3184',
      'Nền `V2.2` tại `caef9ca54`',
      'nhánh `dot-3184-business-planning`',
      'chỉ tài liệu và khóa kiểm thử dot3184 (`tests/unit/dot3184-business-planning-phase11.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3184-business-planning-phase11.test.ts',
      '461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3181.md',
      'docs/demo-gonogo-screenshots-dot3182.md',
      'docs/zzfake-verify-readonly-dot3180.md',
      'docs/decisions-vn-group34.md',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
    expect(existsSync(join(appRoot, 'tests/unit/dot3184-business-planning-phase11.test.ts'))).toBe(true);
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
      'Residual dot-3181 kết luận chưa residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `caef9ca54` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3182, đồng thời NO-GO năm tuyên bố',
      'tuyên bố final12, final13 hay final14 đạt toàn bộ hay bản của cơ sở `bef37a360` đã được kiểm tra trực tiếp trọn vòng',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 11, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9 hay giai đoạn 10',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh trung tâm điều hành, điều phối nhân lực, chuỗi cung ứng, quản trị năng lượng hay ứng phó thảm họa đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3180 đã bịt sáu họ khe hở hình thức của dot-3176 nhưng tồn đọng synonym và nội dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ trung tâm điều hành, hồ sơ điều phối nhân lực, hồ sơ chuỗi cung ứng, hồ sơ năng lượng và môi trường, hồ sơ ứng phó thảm họa hay hồ sơ đo lường vận hành ở bất kỳ bước giai đoạn 11 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase11), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 11 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    expect(phase11).not.toBe('');
    for (const step of [
      '11.1 Trung tâm điều hành luồng người bệnh, giường bệnh và lịch thủ thuật',
      '11.2 Điều phối nhân lực, ca trực, năng lực hành nghề và an toàn lao động',
      '11.3 Chuỗi cung ứng dược, vật tư, thiết bị và bảo trì có kiểm soát',
      '11.4 Năng lượng, môi trường, chất thải y tế và bệnh viện bền vững',
      '11.5 Ứng phó thảm họa, dịch bệnh, gián đoạn và liên tục vận hành',
      '11.6 Đo lường vận hành, cải tiến luồng và kiểm toán niềm tin số',
    ]) {
      expect(norm(phase11), step).toContain(step);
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
      'Giai đoạn 11 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu FPT eHospital hàng đợi thông minh và báo cáo cho nhà quản lý, Viettel HIS hàng đợi và khoa/phòng, VNPT HIS báo cáo thống kê theo mô hình cơ sở, Epic danh sách công việc theo vai trò cho việc điều hành cần xử lý',
      'mẫu Epic phân tích dữ liệu quanh hồ sơ bệnh án điện tử, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, FPT eHospital báo cáo cho nhà quản lý, VNPT HIS báo cáo thống kê theo mô hình cơ sở',
      'không phải cam kết ngày tháng',
      'không hứa ngày mở trung tâm điều hành, ngày dự báo nhu cầu tự động, ngày đạt bệnh viện xanh hay ngày tiết kiệm chi phí vận hành khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 11 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0',
      'Cổng vào giai đoạn 11 (điều kiện bắt đầu, thiếu một mục là chưa mở vận hành bệnh viện thông minh và trung tâm điều hành)',
      'Điều kiện thoát giai đoạn: trung tâm điều hành luồng người bệnh, giường bệnh và lịch thủ thuật, điều phối nhân lực, ca trực và an toàn lao động, chuỗi cung ứng dược, vật tư, thiết bị và bảo trì có kiểm soát, năng lượng, môi trường, chất thải y tế và bệnh viện bền vững, ứng phó thảm họa, dịch bệnh, gián đoạn và liên tục vận hành, đo lường vận hành, cải tiến luồng và kiểm toán niềm tin số đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase11), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3184 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho vận hành bệnh viện thông minh giai đoạn 11',
      'không bán một màn hình tổng quan đẹp đứng một mình',
      'bán năng lực điều hành dựa trên dữ liệu vận hành thật đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 11 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'Mỗi điểm tắc nghẽn luồng người bệnh như chờ khám, chờ giường, chờ phòng mổ, chờ xuất viện có người chịu trách nhiệm, ngưỡng cảnh báo đã phê duyệt và nhật ký quyết định điều phối truy vết được tới hồ sơ nguồn',
      'giường trống hiển thị sai bị đánh dấu sự cố dữ liệu chứ không dùng để nhận bệnh',
      'Mỗi ca trực có danh sách nhân lực khớp giấy phép hành nghề, phạm vi chuyên môn và chứng chỉ còn hiệu lực, người hết hiệu lực bị chặn xếp ca độc lập và cảnh báo cho trưởng khoa',
      'Mỗi mặt hàng dược, vật tư và thiết bị truy vết được tới lô, hạn dùng, nhà cung cấp và khoa sử dụng, tồn kho đối chiếu khớp kiểm kê thật theo kỳ, lệch tồn kho bị đánh dấu sự cố chứ không tự điều chỉnh lặng lẽ',
      'thiết bị chưa rõ lưu hành, hết hạn kiểm định bị chặn đưa vào sử dụng lâm sàng',
      'chất thải y tế phân loại, thu gom, lưu giữ và bàn giao truy vết được tới từng đợt, lệch khối lượng giữa phát sinh và bàn giao bị điều tra',
      'mục tiêu tiết kiệm năng lượng và giảm chất thải chỉ công bố khi đã đo trên dữ liệu thật đủ kỳ, chưa đo được thì ghi chưa đo',
      'sao lưu phục hồi được kiểm chứng bằng diễn tập khôi phục thật, thời gian khôi phục và lượng dữ liệu mất tối đa đo trên diễn tập, chưa diễn tập thì ghi chưa đo',
      'hồ sơ giấy được nhập bù và đối chiếu không tạo trùng, không làm sai lệch hồ sơ gốc',
      'Mỗi chỉ số vận hành có định nghĩa tử số, mẫu số, kỳ đo, nguồn dữ liệu và chủ sở hữu, đối chiếu được với báo cáo nguồn kỳ mẫu, chưa đủ dữ liệu thật thì ghi chưa đo, không nội suy thành đạt',
      'Cổng vào giai đoạn 11',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở vận hành bệnh viện thông minh và trung tâm điều hành',
      'Cổng ra giai đoạn 11',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 11', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai trung tâm điều hành, dự báo nhu cầu, bệnh viện xanh hay liên tục vận hành chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành kết quả điều hành, không khai residual chưa đóng thành tính năng đã có',
      'Luật An toàn, vệ sinh lao động 84/2015/QH13 và quy định lao động còn hiệu lực: thời giờ làm việc, nghỉ ngơi, trực đêm và bảo hộ lao động phải đúng quy định, không dùng hệ thống để ép ca vượt giới hạn',
      'người hành nghề chỉ làm việc trong phạm vi chuyên môn và giấy phép còn hiệu lực, xếp ca sai phạm vi là rủi ro an toàn người bệnh',
      'Luật Dược 105/2016/QH13 và quy định quản lý dược còn hiệu lực: thuốc phải đúng nguồn gốc, điều kiện bảo quản, hạn dùng và sổ theo dõi, thuốc kiểm soát đặc biệt tuân thủ điều kiện riêng',
      'Nghị định 98/2021/NĐ-CP về quản lý thiết bị y tế, được sửa đổi bởi Nghị định 07/2023/NĐ-CP: thiết bị phải đúng phân loại, lưu hành, kiểm định và bảo trì theo quy định, dùng đúng mục đích sử dụng đã lưu hành',
      'Luật Bảo vệ môi trường 72/2020/QH14, Nghị định 08/2022/NĐ-CP và Thông tư 20/2021/TT-BYT về quản lý chất thải y tế: phân loại, thu gom, lưu giữ, vận chuyển và xử lý chất thải y tế đúng quy định, không để chất thải nguy hại lẫn chất thải thông thường',
      'Luật Phòng cháy và chữa cháy 27/2001/QH10, được sửa đổi bởi Luật 40/2013/QH13: hệ thống kỹ thuật tòa nhà, khí y tế và kho hóa chất phải đáp ứng điều kiện an toàn phòng cháy, chữa cháy',
      'Luật Phòng, chống bệnh truyền nhiễm 03/2007/QH12 và quy định phòng, chống thiên tai, tình trạng khẩn cấp còn hiệu lực: ứng phó dịch bệnh, thảm họa đúng thẩm quyền, báo cáo đúng cơ quan quản lý, không tự công bố thông tin dịch bệnh ngoài thẩm quyền',
      'màn hình điều hành chỉ hiển thị dữ liệu tối thiểu cần thiết theo vai trò, không lộ danh tính người bệnh trên màn hình công cộng',
      'không khai chỉ số vận hành, tiết kiệm hay bền vững chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng',
    ]) {
      expect(norm(phase11), needle).toContain(needle);
    }
    for (const needle of [
      'Vận hành thông minh, nhân lực và an toàn lao động',
      'Chuỗi cung ứng dược, vật tư và thiết bị',
      'Năng lượng, môi trường, chất thải y tế và phòng cháy',
      'Thảm họa, dịch bệnh và liên tục vận hành',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng mở trung tâm điều hành khi trạng thái giường bệnh chưa đối chiếu khớp nội trú thật, điểm tắc nghẽn chưa có người chịu trách nhiệm, ngưỡng cảnh báo chưa phê duyệt, hoặc dữ liệu điều hành còn dòng ZZFAKE',
      'dừng điều phối nhân lực qua hệ thống khi giấy phép hành nghề chưa đối chiếu, ca trực còn người hết hiệu lực xếp độc lập, định mức chưa phê duyệt, hoặc danh sách nhân lực còn dòng ZZFAKE',
      'dừng điều phối cung ứng qua hệ thống khi tồn kho chưa đối chiếu kiểm kê thật, thiết bị hết hạn kiểm định vẫn xếp lịch sử dụng, thuốc sắp hết hạn không có người xử lý, hoặc dữ liệu tồn kho còn dòng ZZFAKE',
      'dừng tuyên bố bệnh viện bền vững khi chỉ số năng lượng, chất thải chưa đo đủ kỳ, chất thải y tế chưa truy vết bàn giao, điểm đo mất kết nối bị hiển thị như bình thường, hoặc dữ liệu môi trường còn dòng ZZFAKE',
      'dừng tuyên bố liên tục vận hành khi chưa diễn tập khôi phục thật, phương án thủ công chưa ký, ngưỡng kích hoạt chưa rõ, hoặc dữ liệu diễn tập còn lẫn dòng ZZFAKE vào vận hành thật',
      'dừng mở rộng vận hành thông minh khi chỉ số chưa đo bị ghi là đạt, kiểm toán phát hiện sửa số lặng lẽ, cải tiến luồng làm tăng sự cố an toàn, hoặc quyền truy cập dữ liệu điều hành chưa thu hồi của người đã hết vai trò',
      'Giai đoạn 11 không tạo quyền tuyên bố mới',
      'trung tâm điều hành không thành cam kết hết tắc nghẽn hay hết chờ đợi',
    ]) {
      expect(norm(phase11), needle).toContain(needle);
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
      'trung tâm điều hành đã vận hành tại cơ sở',
      'bệnh viện xanh đã đạt chứng nhận',
      'đã cam kết không bao giờ đứt thuốc',
      'đã cam kết không gián đoạn vận hành',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 11',
      'vận hành bệnh viện thông minh',
      'trung tâm điều hành',
      'giường bệnh',
      'ca trực',
      'chuỗi cung ứng',
      'chất thải y tế',
      'liên tục vận hành',
      'kiểm toán niềm tin số',
      'nghiệm thu',
      'Phê duyệt đồng bộ dot-3184',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
