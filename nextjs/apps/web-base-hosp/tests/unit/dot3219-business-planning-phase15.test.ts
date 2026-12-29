import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3219 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * 54ca40746, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3214 chưa
 * residual nào đóng, chốt GO có điều kiện và NO-GO năm tuyên bố
 * dot-3216, rà soát ZZFAKE dot-3200 đã bịt chín dạng phá hoại hình
 * thức nhưng tồn đọng synonym và nội dung RS2_SQL còn chặn chạy
 * thật, Luật Khám bệnh, chữa bệnh 15/2023/QH15, Luật Viên chức
 * 58/2010/QH12 sửa đổi bởi Luật 52/2019/QH14, Nghị định
 * 115/2020/NĐ-CP tuyển dụng viên chức, Nghị định 90/2020/NĐ-CP
 * đánh giá xếp loại, Bộ luật Lao động 45/2019/QH14, Luật Bảo hiểm
 * xã hội 41/2024/QH15 hiệu lực 01/7/2025, Luật An toàn, vệ sinh
 * lao động 84/2015/QH13, Luật Công đoàn 50/2024/QH15 và mẫu VNPT
 * HIS, Viettel HIS, FPT eHospital, Epic, Oracle Health)
 * → Review (senior tự phê duyệt chi tiết giai đoạn 15 quản trị tổ
 * chức, nhân lực y tế, quan hệ lao động và văn hóa bệnh viện)
 * → Development (chỉ tài liệu planning và khóa này, không sửa mã
 * sản phẩm) → Testing (khóa này: số pilot khớp sổ, đủ sáu bước
 * 15.1 đến 15.6 gắn toàn bộ P0/P1/P2, DOD đo được, rủi ro pháp lý
 * Việt Nam từng bước, cổng vào/ra, cấm bịa số liệu thị trường,
 * giá bán, tuân thủ và khách hàng, tiếng Việt có dấu; không đăng
 * nhập, không gửi dữ liệu ghi, không dựng bản mới)
 * → Review (pilot không thay UAT, nghiệm thu P1/P2 và điều kiện
 * thoát giai đoạn 4 đến 14, PASS* không nâng thành PASS sạch,
 * degrade không thành dữ liệu thật, bịt dạng phá hoại hình thức
 * ZZFAKE không thành lần dọn thật, lịch trực đủ tên không thành
 * an toàn người bệnh, bảng lương khớp không thành đã đóng đủ bảo
 * hiểm xã hội) → Publishing (ghi nhận trên nhánh riêng chờ
 * parent; không tự hợp nhất, không tự đẩy, không sang cổng khác
 * khi người dùng chưa đồng ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3214.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3216.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3200.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase15Start = doc.indexOf('### Giai đoạn 15');
const section6Start = doc.indexOf('## 6. Tiêu chí hoàn thành đo được');
const phase15 = phase15Start >= 0 && section6Start > phase15Start
  ? doc.slice(phase15Start, section6Start)
  : '';

describe('dot3219 đồng bộ pilot và chi tiết giai đoạn 15 quản trị tổ chức, nhân lực y tế, quan hệ lao động, văn hóa bệnh viện', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3219',
      'Nền `V2.2` tại `54ca40746`',
      'nhánh `dot-3219-business-planning`',
      'chỉ tài liệu và khóa kiểm thử dot3219 (`tests/unit/dot3219-business-planning-phase15.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3219-business-planning-phase15.test.ts',
      '461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3214.md',
      'docs/demo-gonogo-screenshots-dot3216.md',
      'docs/zzfake-verify-readonly-dot3200.md',
      'docs/decisions-vn-group34.md',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
    expect(existsSync(join(appRoot, 'tests/unit/dot3219-business-planning-phase15.test.ts'))).toBe(true);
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
      'Residual dot-3214 kết luận chưa residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `54ca40746` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3216, đồng thời NO-GO năm tuyên bố',
      'tuyên bố bản của cơ sở `3a0bfb8f5` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final19 là ảnh của chính cơ sở `3a0bfb8f5`',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 15, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12, giai đoạn 13 hay giai đoạn 14',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh định biên, tuyển dụng, lịch trực, tiền lương, bảo hiểm xã hội hay đánh giá nhân viên đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3200 đã bịt chín dạng phá hoại hình thức của dot-3193 nhưng tồn đọng synonym và nội dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ cơ cấu tổ chức và vị trí việc làm, hồ sơ tuyển dụng, bổ nhiệm và luân chuyển, hồ sơ phân công, lịch trực và chấm công, hồ sơ tiền lương và bảo hiểm xã hội, hồ sơ đánh giá, thi đua khen thưởng và kỷ luật hay hồ sơ văn hóa, an toàn lao động và bàn giao ở bất kỳ bước giai đoạn 15 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase15), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 15 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    expect(phase15).not.toBe('');
    for (const step of [
      '15.1 Cơ cấu tổ chức, định biên, vị trí việc làm và mô tả công việc',
      '15.2 Tuyển dụng, bổ nhiệm, luân chuyển, quy hoạch cán bộ và hồ sơ nhân sự',
      '15.3 Phân công chuyên môn, lịch trực, chấm công, làm thêm giờ và nghỉ phép',
      '15.4 Tiền lương, phụ cấp đặc thù y tế, thu nhập tăng thêm và bảo hiểm xã hội',
      '15.5 Đánh giá, xếp loại, thi đua khen thưởng, kỷ luật và đạo đức nghề nghiệp',
      '15.6 Văn hóa tổ chức, an toàn lao động, quan hệ lao động, giữ chân nhân lực và bàn giao khi rời cơ sở',
    ]) {
      expect(norm(phase15), step).toContain(step);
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
      'Giai đoạn 15 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu VNPT HIS quản lý khoa/phòng, nhân viên và hoạch định nguồn lực bệnh viện, Viettel HIS quản lý khoa/phòng cho nhiều quy mô bệnh viện, FPT eHospital báo cáo cho nhà quản lý, Epic không gian làm việc theo vai trò',
      'mẫu Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc cho phân tích nhân lực, Epic phân công nhân lực quanh hồ sơ bệnh án điện tử, VNPT HIS hoạch định nguồn lực bệnh viện, Viettel HIS quản lý khoa/phòng cho nhiều quy mô bệnh viện',
      'không phải cam kết ngày tháng',
      'không hứa ngày đủ định biên nhân lực y tế, ngày giảm biến động nhân lực, ngày tăng năng suất lao động hay ngày đạt văn hóa an toàn nào khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 15 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0',
      'Cổng vào giai đoạn 15 (điều kiện bắt đầu, thiếu một mục là chưa mở quản trị tổ chức, nhân lực y tế và quan hệ lao động)',
      'Điều kiện thoát giai đoạn: cơ cấu tổ chức, định biên, vị trí việc làm và mô tả công việc, tuyển dụng, bổ nhiệm, luân chuyển, quy hoạch cán bộ và hồ sơ nhân sự, phân công chuyên môn, lịch trực, chấm công, làm thêm giờ và nghỉ phép, tiền lương, phụ cấp đặc thù y tế, thu nhập tăng thêm và bảo hiểm xã hội, đánh giá, xếp loại, thi đua khen thưởng, kỷ luật và đạo đức nghề nghiệp, văn hóa tổ chức, an toàn lao động, quan hệ lao động, giữ chân nhân lực và bàn giao khi rời cơ sở đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase15), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3219 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho quản trị tổ chức và nhân lực y tế giai đoạn 15',
      'không bán một sơ đồ tổ chức đẹp đứng một mình',
      'bán năng lực quản trị con người khép kín từ vị trí việc làm, tuyển dụng, phân công, lịch trực, lương và bảo hiểm xã hội đến đánh giá, kỷ luật và bàn giao khi rời cơ sở dựa trên hồ sơ nhân sự và quyết định thật đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 15 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'thay đổi cơ cấu có hiệu lực theo thời gian và không sửa ngược hồ sơ nhân sự, phân công, chấm công đã phát sinh',
      'người chưa đủ tiêu chuẩn chức danh hoặc chưa có giấy phép hành nghề phù hợp không được xếp vị trí hành nghề độc lập',
      'người hết hiệu lực giấy phép hoặc ngoài phạm vi chuyên môn bị chặn xếp ca độc lập',
      'giờ làm thêm vượt giới hạn quy định bị cảnh báo chứ không tự hợp thức hóa',
      'chậm đóng hoặc đóng thiếu có trạng thái xử lý chứ không ghi đã đóng đủ',
      'kết quả đánh giá không sửa ngược sau khi đã công bố mà không có quyết định điều chỉnh',
      'chưa đo được văn hóa an toàn hay hiệu quả giữ chân thì ghi chưa đo, không suy từ một kỳ thuận lợi',
      'người nghỉ việc, nghỉ hưu, chuyển công tác bàn giao hồ sơ, tài sản và bị thu hồi quyền truy cập, tài khoản, chữ ký số đúng thời điểm hiệu lực',
      'Cổng vào giai đoạn 15',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở quản trị tổ chức, nhân lực y tế và quan hệ lao động',
      'Cổng ra giai đoạn 15',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 15', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai đủ định biên, giảm biến động nhân lực, tăng năng suất lao động hay văn hóa an toàn chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành năng lực quản trị nhân lực, không khai residual chưa đóng thành tính năng đã có',
      'Luật Viên chức 58/2010/QH12 được sửa đổi, bổ sung bởi Luật 52/2019/QH14 và Nghị định 115/2020/NĐ-CP về tuyển dụng, sử dụng và quản lý viên chức, cùng văn bản sửa đổi, bổ sung còn hiệu lực tại thời điểm tuyển dụng',
      'Bộ luật Lao động 45/2019/QH14 về thời giờ làm việc, làm thêm giờ, nghỉ ngơi, nghỉ hằng năm và làm việc ban đêm theo văn bản còn hiệu lực',
      'Luật Bảo hiểm xã hội 41/2024/QH15 có hiệu lực từ ngày 01/7/2025 về đăng ký, quản lý thu, đóng và hưởng bảo hiểm xã hội bắt buộc',
      'Nghị định 90/2020/NĐ-CP về đánh giá, xếp loại chất lượng cán bộ, công chức, viên chức và quy định xử lý kỷ luật viên chức, người lao động còn hiệu lực tại thời điểm đánh giá, xử lý',
      'Luật An toàn, vệ sinh lao động 84/2015/QH13 về huấn luyện, khám sức khỏe, bảo hộ lao động và phòng ngừa tai nạn lao động, bệnh nghề nghiệp, Bộ luật Lao động 45/2019/QH14 về đối thoại, thương lượng tập thể, tranh chấp lao động và chấm dứt hợp đồng lao động, Luật Công đoàn 50/2024/QH15',
      'không khai sơ đồ tổ chức hay xếp loại nhân viên chưa đối chiếu thành năng lực đã chứng minh',
    ]) {
      expect(norm(phase15) + ' ' + norm(doc), needle).toContain(needle);
    }
    for (const needle of [
      'Tổ chức, vị trí việc làm và định biên',
      'Tuyển dụng, bổ nhiệm, luân chuyển viên chức và người lao động',
      'Lịch trực, thời giờ làm việc và nghỉ ngơi',
      'Tiền lương, phụ cấp đặc thù và bảo hiểm xã hội',
      'Đánh giá, thi đua khen thưởng và kỷ luật',
      'An toàn lao động, công đoàn và bàn giao khi rời cơ sở',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng tuyên bố quản trị tổ chức qua hệ thống khi khoa, phòng chưa có căn cứ phê duyệt vẫn phân công người bệnh, đổi cơ cấu sửa ngược hồ sơ cũ, định biên không đối chiếu được danh sách nhân viên thật, hoặc dữ liệu tổ chức còn dòng ZZFAKE',
      'dừng tuyên bố tuyển dụng, bổ nhiệm qua hệ thống khi quyết định không có căn cứ chỉ tiêu và tiêu chuẩn, người chưa đủ giấy phép vẫn xếp hành nghề độc lập, hồ sơ nhân sự không đối chiếu được văn bản gốc, hoặc dữ liệu nhân sự còn dòng ZZFAKE',
      'dừng tuyên bố phân công, lịch trực qua hệ thống khi người hết hiệu lực giấy phép vẫn trực độc lập, chấm công lệch lịch trực chưa giải trình, làm thêm giờ vượt giới hạn vẫn được duyệt lặng lẽ, hoặc dữ liệu lịch trực còn dòng ZZFAKE',
      'dừng tuyên bố tiền lương qua hệ thống khi bảng lương lệch chấm công chưa giải trình, phụ cấp chi sai đối tượng, bảo hiểm xã hội chậm đóng vẫn ghi đã đóng đủ, hoặc dữ liệu lương còn dòng ZZFAKE',
      'dừng tuyên bố đánh giá qua hệ thống khi xếp loại không có tiêu chí và sản phẩm công việc, khen thưởng không đối chiếu được thành tích, kỷ luật sai trình tự vẫn ghi đã xử lý, hoặc dữ liệu đánh giá còn dòng ZZFAKE',
      'dừng mở rộng quản trị nhân lực khi chỉ số biến động không rõ định nghĩa và mẫu số, tai nạn lao động không rõ nguyên nhân vẫn ghi đã khắc phục, người đã rời cơ sở còn quyền truy cập, hoặc tranh chấp lao động chưa xử lý vẫn tuyên bố quan hệ lao động hài hòa',
      'Giai đoạn 15 không tạo quyền tuyên bố mới',
      'lịch trực đủ tên không thành cam kết an toàn người bệnh',
    ]) {
      expect(norm(phase15), needle).toContain(needle);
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
      'đã đủ định biên tại bệnh viện khách hàng',
      'đã giảm biến động nhân lực tại bệnh viện khách hàng',
      'đã đạt văn hóa an toàn đã chứng minh',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 15',
      'vị trí việc làm',
      'định biên',
      'tuyển dụng',
      'lịch trực',
      'phụ cấp đặc thù',
      'bảo hiểm xã hội',
      'thi đua khen thưởng',
      'an toàn lao động',
      'nghiệm thu',
      'Phê duyệt đồng bộ dot-3219',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
