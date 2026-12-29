import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3127 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * 30791e4e1, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3123, chốt GO
 * có điều kiện và NO-GO bốn tuyên bố dot-3124, preflight ZZFAKE
 * dot-3125 và mẫu VNPT HIS, Viettel HIS, FPT eHospital, Epic) →
 * Review (senior tự phê duyệt chi tiết giai đoạn 4 thương mại hóa)
 * → Development (chỉ tài liệu planning và khóa này, không sửa mã
 * sản phẩm) → Testing (khóa này: số pilot khớp sổ, đủ sáu bước
 * 4.1 đến 4.6 gắn toàn bộ P0/P1/P2, DOD đo được, rủi ro pháp lý
 * Việt Nam từng bước, cổng vào/ra, cấm bịa số liệu thị trường và
 * giá bán, tiếng Việt có dấu; không đăng nhập, không gửi dữ liệu
 * ghi, không dựng bản mới) → Review (pilot không thay UAT và
 * nghiệm thu P1/P2, PASS* không nâng thành PASS sạch, degrade
 * không thành dữ liệu thật, preflight ZZFAKE không thành lần dọn
 * thật) → Publishing (ghi nhận trên nhánh riêng chờ parent; không
 * tự hợp nhất, không tự đẩy, không sang cổng khác).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3123.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3124.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3125.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase4Start = doc.indexOf('### Giai đoạn 4');
const section6Start = doc.indexOf('## 6. Tiêu chí hoàn thành đo được');
const phase4 = phase4Start >= 0 && section6Start > phase4Start
  ? doc.slice(phase4Start, section6Start)
  : '';

describe('dot3127 đồng bộ pilot và chi tiết giai đoạn 4 thương mại hóa', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3127',
      'Nền `V2.2` tại `30791e4e1`',
      'nhánh `dot-3127-business-planning`',
      'chỉ tài liệu và khóa kiểm thử dot3127 của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3127-business-planning-phase4.test.ts',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3123.md',
      'docs/demo-gonogo-screenshots-dot3124.md',
      'docs/zzfake-verify-readonly-dot3125.md',
      'docs/decisions-vn-group34.md',
      'tests/unit/dot3127-business-planning-phase4.test.ts',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
  });

  it('số pilot 99+1+0 khớp sổ, residual, chốt GO/NO-GO và preflight ZZFAKE, không mở khóa tuyên bố', () => {
    expect(tracker).toContain('99+1+0 = 100');
    expect(residual).toContain('99+1+0 = 100');
    expect(residual).toContain('PASS* không phải PASS sạch');
    expect(gonogo).toContain('99+1+0 = 100');
    expect(gonogo).toContain('GO có điều kiện');
    expect(gonogo).toContain('NO-GO');
    expect(zzfake).toContain('ZZFAKE');
    for (const needle of [
      'sổ pilot hiện hành vẫn là 99+1+0 = 100',
      '99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc `xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp',
      'Kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng, đồng thời NO-GO bốn tuyên bố',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 4, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Preflight ZZFAKE dot-3125 chỉ là lớp an toàn cho bước dọn dữ liệu mẫu trước vận hành thật, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ chào hàng, gói sản phẩm hay cam kết mức dịch vụ ở bất kỳ bước giai đoạn 4 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase4), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 4 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    expect(phase4).not.toBe('');
    for (const step of [
      '4.1 Hồ sơ chào hàng và kiểm kê bản quyền',
      '4.2 Đóng gói sản phẩm và cấu trúc chi phí minh bạch',
      '4.3 Triển khai chuẩn theo khảo sát, thử nghiệm và đánh giá',
      '4.4 Hỗ trợ, cam kết mức dịch vụ và cập nhật pháp lý, danh mục',
      '4.5 Quản trị thay đổi, đào tạo liên tục và đo hài lòng',
      '4.6 Mở rộng có kiểm soát, đối tác và chấm dứt bàn giao',
    ]) {
      expect(norm(phase4), step).toContain(step);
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
      'Giai đoạn 4 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu VNPT HIS giới thiệu sản phẩm rồi khảo sát trước khi thống nhất tính năng, FPT eHospital triển khai nhiều giai đoạn từ cơ bản đến nâng cao',
      'mẫu VNPT HIS nhiều mô hình cơ sở, Viettel HIS phù hợp nhiều quy mô bệnh viện, FPT eHospital tùy biến quy trình theo từng bệnh viện',
      'mẫu VNPT HIS khảo sát, thống nhất quy trình, kế hoạch hạ tầng, đào tạo và thử nghiệm, đánh giá rồi triển khai chính thức, Epic không gian làm việc theo vai trò',
      'mẫu Epic danh sách công việc cá nhân và bảng tóm tắt đối tượng cho đào tạo theo vai trò',
      'không phải cam kết ngày tháng',
      'không hứa ngày ký hợp đồng, ngày vận hành thật hay ngày mở rộng khi bệnh viện chưa cung cấp dữ liệu thật, chứng thư số thật, hạ tầng và nhân sự nghiệm thu',
      'Cổng vào giai đoạn 4 (điều kiện bắt đầu, thiếu một mục là chưa chào hàng vận hành thật)',
      'Điều kiện thoát giai đoạn: hồ sơ chào hàng, ba gói P0, P1, P2, quy trình triển khai chuẩn, báo cáo cam kết mức dịch vụ hằng tháng, đào tạo liên tục và biên bản chấm dứt bàn giao mẫu đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase4), needle).toContain(needle);
    }
    // Mẫu triển khai VNPT HIS rút từ nguồn công khai, chỉ định tính.
    for (const needle of [
      'VNPT HIS công bố các bước giới thiệu sản phẩm, khảo sát và tập hợp dữ liệu bệnh viện',
      'triển khai thử nghiệm, đánh giá và điều chỉnh, rồi lập kế hoạch và triển khai chính thức',
      'bán một lộ trình triển khai có khảo sát, thử nghiệm, đánh giá và đào tạo đi kèm, không bán một tệp cài đặt đứng một mình',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 4 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      '100% tính năng trong hồ sơ chào hàng có mã P0, P1 hoặc P2, trạng thái bằng chứng và điều kiện tiên quyết phía bệnh viện; 0 tính năng chưa nghiệm thu bị ghi là đã vận hành',
      'cấu trúc chi phí tách bạch phí bản quyền hoặc phí sử dụng, phí triển khai và đào tạo, phí bảo trì và hỗ trợ, chi phí đối tác tích hợp và hạ tầng',
      'tài liệu này không nêu giá bán cụ thể vì chưa có cơ sở chi phí kiểm chứng trong kho mã',
      'triển khai chính thức chỉ sau khi đủ điều kiện thoát giai đoạn tương ứng ở mục 5',
      'cơ sở thứ hai dùng lại gói cài đặt và tài liệu chuẩn, mọi khác biệt quy trình ghi thành cấu hình, không sửa mã riêng cho từng khách hàng',
      'Yêu cầu hỗ trợ được ghi nhận 100% với mức ưu tiên, thời gian phản hồi và thời gian xử lý để đối chiếu cam kết mức dịch vụ đã ký theo tháng',
      'nhân viên mới và nhân viên đổi ca đạt bài kiểm tra trước khi được cấp quyền ghi',
      'Cơ sở tiếp theo chỉ mở khi cơ sở trước đã nghiệm thu giai đoạn tương ứng và báo cáo vận hành tháng không còn sự cố mức chặn chưa xử lý',
      'bệnh viện truy xuất được hồ sơ đã ký sau bàn giao trong bộ ca thử; không khóa nhà cung cấp bằng định dạng dữ liệu riêng không xuất được',
      'Cổng vào giai đoạn 4',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa chào hàng vận hành thật',
      'Cổng ra giai đoạn 4',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 4', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai tính năng P1 hoặc P2 chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành nghiệm thu vận hành thật, không khai residual chưa đóng thành tính năng đã có',
      'bản quyền mã nguồn và thư viện chưa rõ quyền phân phối thì không bán thành phần đó',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP',
      'không hứa kèm P1 hoặc P2 trong giá gói P0 rồi cắt bỏ khi triển khai',
      'Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 32/2023/TT-BYT',
      'số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành trước ngày vận hành thật theo preflight dot-3125',
      'Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP',
      'tối thiểu cấp độ 3 theo quyết định đã ghi trong kho mã',
      'Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP và Quyết định 130/QĐ-BYT',
      'Thông tư 33/2025/TT-BYT: hỗ trợ vận hành không xóa hoặc mất hồ sơ trước hạn lưu trữ',
      'Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23 cùng Thông tư 13/2025/TT-BYT và Thông tư 33/2025/TT-BYT: hồ sơ đã ký phải truy xuất và lưu trữ đúng hạn cả sau khi chấm dứt hợp đồng',
    ]) {
      expect(norm(phase4), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng chào hàng vận hành thật khi còn thành phần không rõ bản quyền, còn tính năng chưa nghiệm thu bị ghi là đã có, hoặc residual bị che khỏi hồ sơ',
      'dừng báo cấu trúc chi phí khi phạm vi gói còn lẫn tính năng chưa nghiệm thu hoặc điều kiện tiên quyết phía bệnh viện chưa ghi rõ',
      'dừng triển khai chính thức khi chưa có đánh giá thử nghiệm, còn lỗi mức chặn, hoặc còn dòng ZZFAKE chưa dọn trên dữ liệu vận hành',
      'dừng hứa cam kết mức dịch vụ cho tính năng còn residual chưa đóng, đặc biệt thông báo thời gian thực khi hub chưa có xác thực phía backend và chưa chứng minh trực tiếp',
      'dừng cấp quyền ghi cho vai trò trọng yếu chưa đạt bài kiểm tra thực hành',
      'dừng mở rộng khi cơ sở trước còn sự cố mức chặn chưa xử lý, còn rò dữ liệu giữa các cơ sở, hoặc bàn giao dữ liệu khi chấm dứt chưa kiểm thử được',
      'Giai đoạn 4 không tạo quyền tuyên bố mới',
    ]) {
      expect(norm(phase4), needle).toContain(needle);
    }
  });

  it('không bịa số liệu thị trường, không giá bán, không CJK, tiếng Việt có dấu', () => {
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
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 4',
      'thương mại hóa',
      'hồ sơ chào hàng',
      'cam kết mức dịch vụ',
      'chấm dứt bàn giao',
      'bảo hiểm y tế',
      'nghiệm thu',
      'Phê duyệt đồng bộ dot-3127',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
