import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3120 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * a6b777cf2, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3117, chốt GO
 * có điều kiện dot-3118 và mẫu VNPT HIS, Viettel HIS, FPT
 * eHospital, Epic) → Review (senior tự phê duyệt chi tiết giai
 * đoạn 3) → Development (chỉ tài liệu planning và khóa này, không
 * sửa mã sản phẩm) → Testing (khóa này: số pilot khớp sổ, đủ P2-1
 * đến P2-5 trong giai đoạn 3, DOD đo được, rủi ro pháp lý Việt
 * Nam từng bước, cổng vào/ra, cấm bịa số liệu thị trường, tiếng
 * Việt có dấu; không đăng nhập, không gửi dữ liệu ghi, không dựng
 * bản mới) → Review (pilot không thay UAT và nghiệm thu P1, PASS*
 * không nâng thành PASS sạch, degrade không thành dữ liệu thật,
 * dữ liệu giả không thành dữ liệu dự báo) → Publishing (ghi nhận
 * trên nhánh riêng chờ parent; không tự hợp nhất, không tự đẩy,
 * không sang cổng khác).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3117.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3118.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase3Start = doc.indexOf('### Giai đoạn 3');
const section6Start = doc.indexOf('## 6. Tiêu chí hoàn thành đo được');
const phase3 = phase3Start >= 0 && section6Start > phase3Start
  ? doc.slice(phase3Start, section6Start)
  : '';

describe('dot3120 đồng bộ pilot và chi tiết giai đoạn 3', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3120',
      'Nền `V2.2` tại `a6b777cf2`',
      'nhánh `dot-3120-business-planning`',
      'chỉ tài liệu và khóa kiểm thử dot3120 của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3120-business-planning-phase3.test.ts',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3117.md',
      'docs/demo-gonogo-screenshots-dot3118.md',
      'docs/decisions-vn-group34.md',
      'tests/unit/dot3120-business-planning-phase3.test.ts',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
  });

  it('số pilot 99+1+0 khớp sổ, residual và chốt GO, không mở khóa tuyên bố', () => {
    expect(tracker).toContain('99+1+0 = 100');
    expect(residual).toContain('99+1+0 = 100');
    expect(residual).toContain('PASS* không phải PASS sạch');
    expect(gonogo).toContain('99+1+0 = 100');
    expect(gonogo).toContain('GO có điều kiện');
    for (const needle of [
      'sổ pilot hiện hành vẫn là 99+1+0 = 100',
      '99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc `xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp',
      'Kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp, không phải GO vận hành thật tại bệnh viện',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 3, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng ở bất kỳ bước giai đoạn 3 nào',
      'không dùng dữ liệu giả ZZFAKE làm dữ liệu huấn luyện, dự báo hay nghiệm thu tính năng P2',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase3), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 3 đủ năm bước, toàn bộ P2 và ánh xạ hệ thống tương tự', () => {
    expect(phase3).not.toBe('');
    for (const step of [
      '3.1 Khám chữa bệnh từ xa và hội chẩn trực tuyến',
      '3.2 Cảnh báo hỗ trợ quyết định lâm sàng',
      '3.3 Liên thông hồ sơ sức khỏe điện tử và định danh người bệnh',
      '3.4 Phân tích dữ liệu nâng cao và dự báo nhu cầu',
      '3.5 Thanh toán theo nhóm chẩn đoán và phân tích chi phí theo ca bệnh',
    ]) {
      expect(norm(phase3), step).toContain(step);
    }
    for (const code of ['P2-1', 'P2-2', 'P2-3', 'P2-4', 'P2-5']) {
      expect(phase3, code).toContain(code);
    }
    for (const needle of [
      'chỉ bắt đầu sau khi giai đoạn 2 thoát thật',
      'cơ sở thứ hai đã triển khai bằng gói cài đặt và tài liệu chuẩn mà không sửa mã riêng cho từng khách hàng',
      'tính năng nào chưa có căn cứ pháp lý hoặc dữ liệu vận hành thật thì giữ ở mức nghiên cứu',
      'mẫu FPT eHospital kênh người bệnh trực tuyến và Epic không gian làm việc theo vai trò',
      'mẫu Epic cảnh báo có màu kèm chữ và bảng tóm tắt đối tượng, Viettel HIS quản lý chặt dữ liệu người bệnh, dược và bảo hiểm y tế',
      'mẫu VNPT HIS kết nối theo quy định của cơ quan quản lý khám chữa bệnh',
      'mẫu Epic bảng tóm tắt đối tượng cho nhà quản lý và VNPT HIS báo cáo thống kê',
      'mẫu Viettel HIS quản lý chặt bảo hiểm y tế, viện phí và danh mục',
      'không phải cam kết ngày tháng',
      'không hứa ngày mở tính năng P2 khi chưa có căn cứ pháp lý còn hiệu lực',
      'Cổng vào giai đoạn 3 (điều kiện bắt đầu, thiếu một mục là chưa bắt đầu trên dữ liệu thật)',
      'hội đồng chuyên môn phê duyệt nội dung cảnh báo ở bước 3.2',
      'số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Điều kiện thoát giai đoạn: mỗi tính năng P2-1 đến P2-5 có căn cứ pháp lý còn hiệu lực',
      'biên bản nghiệm thu tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase3), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 3 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      '100% ca khám từ xa và hội chẩn trong bộ ca thử có xác thực người bệnh và người hành nghề, đồng ý của người bệnh ghi vào hồ sơ',
      'ca mất kết nối giữa chừng có trạng thái chờ rõ ràng, không mất nội dung đã ghi và không tạo hồ sơ trùng khi nối lại',
      'cảnh báo bị bỏ qua phải ghi lý do và người bỏ qua trong 100% ca thử',
      'tỷ lệ cảnh báo sai và cảnh báo bị bỏ qua đo được theo tháng trên dữ liệu vận hành thật',
      '100% bản ghi liên thông trong bộ ca thử truy vết được từ hồ sơ nguồn đến kết quả tiếp nhận của nền tảng đích',
      'ca trùng hoặc thiếu định danh vào hàng đợi xử lý thủ công có nhật ký, không tự gộp hồ sơ',
      'sai số dự báo đo được so với số thực tế theo kỳ đã ký và công bố kèm dự báo',
      'số dòng ZZFAKE trong dữ liệu phân tích bằng 0',
      'Phân nhóm chẩn đoán và chi phí theo ca bệnh đối chiếu khớp 100% với hồ sơ mẫu do bệnh viện ký xác nhận',
      'báo cáo chi phí theo ca bệnh truy vết được tới từng hạng mục phí và mã chẩn đoán nguồn',
      'Cổng vào giai đoạn 3',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa bắt đầu giai đoạn 3 trên dữ liệu thật',
      'Cổng ra giai đoạn 3',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 3', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai tính năng P2 chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành nghiệm thu vận hành thật',
      'Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 32/2023/TT-BYT',
      'chỉ mở phạm vi chuyên môn mà quy định còn hiệu lực và giấy phép của cơ sở cho phép',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP',
      'hình ảnh, âm thanh và nội dung hội chẩn là dữ liệu cá nhân nhạy cảm',
      'Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23 cùng Thông tư 13/2025/TT-BYT',
      'cảnh báo hỗ trợ quyết định không thay trách nhiệm chuyên môn của người hành nghề',
      'chỉ nạp dữ liệu dược chuẩn từ nguồn chính thức do bệnh viện hoặc cơ quan quản lý cung cấp, không tự chế danh mục tương tác thuốc',
      'thỏa thuận chia sẻ dữ liệu với cơ quan quản lý',
      'Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP',
      'tối thiểu cấp độ 3 theo quyết định đã ghi trong kho mã',
      'Thông tư 33/2025/TT-BYT về thời hạn lưu trữ hồ sơ',
      'không dùng dữ liệu người bệnh cho mục đích thương mại ngoài thỏa thuận',
      'dự báo chỉ hỗ trợ quyết định của nhà quản lý, không tự động thay đổi định mức hay lịch trực',
      'Luật Bảo hiểm y tế sửa đổi 51/2024/QH15 và Nghị định 188/2025/NĐ-CP cùng Quyết định 130/QĐ-BYT và các văn bản sửa đổi về định dạng XML',
      'thanh toán theo nhóm chẩn đoán chỉ áp dụng khi danh mục và quy tắc thanh toán chính thức được cơ quan quản lý ban hành áp dụng tại cơ sở',
      'không suy diễn mã để tối ưu thanh toán',
    ]) {
      expect(norm(phase3), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng mở kênh khi chưa rõ căn cứ pháp lý cho chuyên khoa đó',
      'dừng mở cảnh báo khi nguồn dữ liệu dược chưa rõ, hội đồng chuyên môn chưa phê duyệt nội dung',
      'dừng liên thông khi chưa có cơ chế kết nối chính thức',
      'dừng mở dự báo khi dữ liệu thật chưa đủ kỳ hoặc chưa đủ sạch',
      'dừng mở thanh toán theo nhóm chẩn đoán khi chưa có quy tắc chính thức áp dụng tại cơ sở',
      'không trình diễn tính năng P2 bằng dữ liệu giả như dữ liệu thật',
      'Mỗi tính năng P2 phải có bệnh viện dùng thật làm bằng chứng nghiệm thu tại cơ sở đang vận hành trước khi chào cho cơ sở tiếp theo',
      'không dùng kết quả nghiên cứu nội bộ thay nghiệm thu tại bệnh viện',
    ]) {
      expect(norm(phase3), needle).toContain(needle);
    }
  });

  it('không bịa số liệu thị trường, không CJK, tiếng Việt có dấu', () => {
    expect(doc).not.toMatch(/\d+\s*%\s*thị phần/);
    expect(doc).not.toMatch(/doanh thu\s+(đạt|khoảng|hơn)?\s*\d/);
    expect(doc).not.toMatch(/\d+\s*bệnh viện (khách hàng|đang dùng|đã triển khai)/);
    expect(doc).not.toMatch(/giá bán\s+(là|khoảng|chỉ)?\s*\d/);
    for (const banned of [
      'pilot đạt 100/100',
      'đã vận hành thật tại bệnh viện khách hàng',
      'đã có khám chữa bệnh từ xa thật',
      'đã liên thông hồ sơ sức khỏe điện tử thật',
      'cam kết ngày mở tính năng P2 là',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 3',
      'hội chẩn trực tuyến',
      'hồ sơ sức khỏe điện tử',
      'bảo hiểm y tế',
      'nghiệm thu',
      'tồn đọng',
      'Phê duyệt đồng bộ dot-3120',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
