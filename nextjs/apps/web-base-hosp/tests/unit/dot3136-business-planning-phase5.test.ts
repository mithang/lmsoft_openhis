import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3136 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * 257b68b74, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3130 chưa
 * residual nào đóng, chốt GO có điều kiện và NO-GO bốn tuyên bố
 * dot-3131, rà soát ZZFAKE chỉ đọc dot-3133 và mẫu VNPT HIS,
 * Viettel HIS, FPT eHospital, Epic) → Review (senior tự phê duyệt
 * chi tiết giai đoạn 5 chuẩn hóa, chứng nhận và tăng trưởng) →
 * Development (chỉ tài liệu planning và khóa này, không sửa mã
 * sản phẩm) → Testing (khóa này: số pilot khớp sổ, đủ sáu bước
 * 5.1 đến 5.6 gắn toàn bộ P0/P1/P2, DOD đo được, rủi ro pháp lý
 * Việt Nam từng bước, cổng vào/ra, cấm bịa số liệu thị trường,
 * giá bán, chứng nhận và khách hàng, tiếng Việt có dấu; không
 * đăng nhập, không gửi dữ liệu ghi, không dựng bản mới) → Review
 * (pilot không thay UAT, nghiệm thu P1/P2 và điều kiện thoát giai
 * đoạn 4, PASS* không nâng thành PASS sạch, degrade không thành
 * dữ liệu thật, rà soát ZZFAKE chỉ đọc không thành lần dọn thật)
 * → Publishing (ghi nhận trên nhánh riêng chờ parent; không tự
 * hợp nhất, không tự đẩy, không sang cổng khác).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3130.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3131.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3133.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase5Start = doc.indexOf('### Giai đoạn 5');
const section6Start = doc.indexOf('## 6. Tiêu chí hoàn thành đo được');
const phase5 = phase5Start >= 0 && section6Start > phase5Start
  ? doc.slice(phase5Start, section6Start)
  : '';

describe('dot3136 đồng bộ pilot và chi tiết giai đoạn 5 chuẩn hóa, chứng nhận, tăng trưởng', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3136',
      'Nền `V2.2` tại `257b68b74`',
      'nhánh `dot-3136-business-planning`',
      'chỉ tài liệu và khóa kiểm thử dot3136 của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3136-business-planning-phase5.test.ts',
      '461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3130.md',
      'docs/demo-gonogo-screenshots-dot3131.md',
      'docs/zzfake-verify-readonly-dot3133.md',
      'docs/decisions-vn-group34.md',
      'tests/unit/dot3136-business-planning-phase5.test.ts',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
  });

  it('số pilot 99+1+0 khớp sổ, residual, chốt GO/NO-GO và rà soát ZZFAKE, không mở khóa tuyên bố', () => {
    expect(tracker).toContain('99+1+0 = 100');
    expect(residual).toContain('99+1+0 = 100');
    expect(residual).toContain('chưa residual nào đóng');
    expect(gonogo).toContain('99+1+0 = 100');
    expect(gonogo).toContain('GO có điều kiện');
    expect(gonogo).toContain('NO-GO');
    expect(zzfake).toContain('ZZFAKE');
    for (const needle of [
      'sổ pilot hiện hành vẫn là 99+1+0 = 100',
      '99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc `xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp',
      'Residual dot-3130 kết luận chưa residual nào đóng tại nền `257b68b74`',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3131, đồng thời NO-GO bốn tuyên bố',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 5, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3133 chỉ là lớp an toàn chỉ đọc cho bước dọn dữ liệu mẫu trước vận hành thật, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong lộ trình phiên bản, hồ sơ chứng nhận, thỏa thuận đối tác hay kế hoạch nhân bản ở bất kỳ bước giai đoạn 5 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase5), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 5 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    expect(phase5).not.toBe('');
    for (const step of [
      '5.1 Quản trị lộ trình sản phẩm và phiên bản',
      '5.2 Đánh giá an toàn thông tin, cấp độ và kiểm định độc lập',
      '5.3 Hệ sinh thái đối tác tích hợp được cấp phép',
      '5.4 Trung tâm đào tạo, chuyển giao và hỗ trợ theo vùng',
      '5.5 Đo lường vận hành, hài lòng và giữ chân khách hàng',
      '5.6 Nhân bản chuỗi cơ sở và quản trị danh mục sản phẩm',
    ]) {
      expect(norm(phase5), step).toContain(step);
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
      'Giai đoạn 5 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu Epic không gian làm việc theo vai trò và danh sách công việc cá nhân cho hội đồng sản phẩm, VNPT HIS thống nhất tính năng và quy trình nghiệp vụ trước khi triển khai',
      'mẫu Viettel HIS quản lý chặt dữ liệu người bệnh và bảo hiểm y tế, FPT eHospital chữ ký số và bệnh án điện tử cho nhà quản lý',
      'mẫu VNPT HIS kết nối xét nghiệm và chẩn đoán hình ảnh, FPT eHospital bảo hiểm xã hội và bảo hiểm y tế cho nhà quản lý',
      'mẫu VNPT HIS nhiều mô hình cơ sở, Viettel HIS phù hợp nhiều quy mô bệnh viện, FPT eHospital tùy biến quy trình theo từng bệnh viện',
      'không phải cam kết ngày tháng',
      'không hứa ngày đạt chứng nhận, ngày ký đối tác hay ngày mở chuỗi cơ sở khi chưa có cơ sở vận hành thật nghiệm thu',
      'Cổng vào giai đoạn 5 (điều kiện bắt đầu, thiếu một mục là chưa tăng trưởng sau cơ sở đầu tiên)',
      'Điều kiện thoát giai đoạn: lộ trình và chính sách hỗ trợ phiên bản, hồ sơ đánh giá an toàn thông tin, thỏa thuận đối tác tích hợp, chương trình đào tạo chuyển giao, báo cáo đo lường vận hành và gói nhân bản chuỗi cơ sở đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase5), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 5 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'Mỗi phiên bản có ghi chú thay đổi tiếng Việt có dấu, danh sách tính năng theo mã P0, P1, P2, hướng dẫn nâng cấp và quay lui đã diễn tập',
      '100% yêu cầu thay đổi từ khách hàng được ghi nhận, phân loại và trả lời trạng thái',
      'tính năng thử nghiệm ghi rõ là thử nghiệm, không ghi là đã vận hành',
      'kiểm thử xâm nhập trên môi trường không chứa dữ liệu người bệnh thật, lỗi mức cao có biên bản khắc phục và kiểm tra lại',
      'chưa đạt đánh giá thì không tuyên bố đã đạt cấp độ hay chứng nhận',
      'lỗi tích hợp tra cứu được tới từng bản ghi và gửi lại không tạo trùng; thu hồi khóa đối tác kiểm chứng được trong bộ ca thử',
      'giảng viên nội bộ của bệnh viện được chuyển giao và tự đào tạo được nhân viên mới trong buổi đánh giá',
      'tài liệu này không nêu tỷ lệ giữ chân, doanh thu hay số khách hàng vì chưa có cơ sở kiểm chứng trong kho mã',
      'phân tách dữ liệu và quyền giữa các cơ sở đạt 100% ca thử, báo cáo hợp nhất đối chiếu khớp báo cáo từng cơ sở',
      'Cổng vào giai đoạn 5',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa tăng trưởng sau cơ sở đầu tiên',
      'Cổng ra giai đoạn 5',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 5', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai chứng nhận chưa đạt như đã đạt, không khai số pilot 99+1+0 thành nghiệm thu vận hành thật, không khai residual chưa đóng thành tính năng đã có',
      'bản quyền mã nguồn và thư viện chưa rõ quyền phân phối thì không đưa thành phần đó vào phiên bản bán',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP',
      'Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP',
      'tối thiểu cấp độ 3 theo quyết định đã ghi trong kho mã',
      'Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23: chỉ tích hợp nhà cung cấp dịch vụ chữ ký số được cấp phép thuộc P0-5',
      'Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP và Quyết định 130/QĐ-BYT',
      'hóa đơn điện tử chỉ qua nhà cung cấp được cấp phép thuộc P0-6 theo quy định thuế hiện hành',
      'Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 32/2023/TT-BYT',
      'số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành theo rà soát chỉ đọc dot-3133 trước vận hành thật',
      'Thông tư 13/2025/TT-BYT và Thông tư 33/2025/TT-BYT: hồ sơ bệnh án điện tử từng cơ sở phải đúng biểu mẫu, ký xác nhận và lưu trữ đúng hạn cả sau chấm dứt',
    ]) {
      expect(norm(phase5), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng phát hành phiên bản khi chưa diễn tập quay lui, còn lỗi mức chặn, hoặc ghi chú thay đổi che residual chưa đóng',
      'dừng tuyên bố cấp độ hoặc chứng nhận khi chưa có kết quả đánh giá chính thức',
      'dừng nối vận hành thật khi đối tác chưa rõ giấy phép, chưa có thỏa thuận dữ liệu, hoặc bộ ca thử tích hợp còn lỗi mức chặn',
      'dừng cấp quyền ghi cho vai trò trọng yếu chưa đạt bài kiểm tra thực hành, dừng đào tạo trên dữ liệu người bệnh thật chưa ẩn danh',
      'dừng công bố chỉ số khi số liệu chưa đối chiếu nguồn, còn dòng ZZFAKE trong dữ liệu đo',
      'dừng nhân bản khi còn rò dữ liệu giữa các cơ sở, cơ sở trước còn sự cố mức chặn chưa xử lý, hoặc bàn giao dữ liệu khi chấm dứt chưa kiểm thử được',
      'Giai đoạn 5 không tạo quyền tuyên bố mới',
    ]) {
      expect(norm(phase5), needle).toContain(needle);
    }
  });

  it('không bịa số liệu thị trường, giá bán, chứng nhận, khách hàng, không CJK, tiếng Việt có dấu', () => {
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
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 5',
      'chuẩn hóa sản phẩm',
      'chứng nhận',
      'giữ chân khách hàng',
      'nhân bản chuỗi cơ sở',
      'bảo hiểm y tế',
      'nghiệm thu',
      'Phê duyệt đồng bộ dot-3136',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
