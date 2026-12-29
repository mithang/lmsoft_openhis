import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3237 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * 4b37c4faf, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3222 chưa
 * residual nào đóng, chốt GO có điều kiện và NO-GO năm tuyên bố
 * dot-3223, rà soát ZZFAKE dot-3225 đã bịt chín dạng phá hoại hình
 * thức nữa nhưng tồn đọng synonym, view, hàm ngoài sổ và nội dung
 * RS2_SQL còn chặn chạy thật, Luật An toàn thông tin mạng
 * 86/2015/QH13, Luật An ninh mạng 24/2018/QH14, Luật Bảo vệ dữ
 * liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP, Luật
 * Giao dịch điện tử 20/2023/QH15, Luật Khám bệnh, chữa bệnh
 * 15/2023/QH15, Luật Đấu thầu 22/2023/QH15 và mẫu VNPT HIS,
 * Viettel HIS, FPT eHospital, Epic, Oracle Health)
 * → Review (senior tự phê duyệt chi tiết giai đoạn 16 y tế số, an
 * toàn thông tin, bảo vệ dữ liệu và quản trị công nghệ bệnh viện)
 * → Development (chỉ tài liệu planning và khóa này, không sửa mã
 * sản phẩm) → Testing (khóa này: số pilot khớp sổ, đủ sáu bước
 * 16.1 đến 16.6 gắn toàn bộ P0/P1/P2, DOD đo được, rủi ro pháp lý
 * Việt Nam từng bước, cổng vào/ra, cấm bịa số liệu thị trường,
 * giá bán, tuân thủ và khách hàng, tiếng Việt có dấu; không đăng
 * nhập, không gửi dữ liệu ghi, không dựng bản mới)
 * → Review (pilot không thay UAT, nghiệm thu P1/P2 và điều kiện
 * thoát giai đoạn 4 đến 15, PASS* không nâng thành PASS sạch,
 * degrade không thành dữ liệu thật, bịt dạng phá hoại hình thức
 * ZZFAKE không thành lần dọn thật, sơ đồ kiến trúc không thành
 * cấp độ an toàn thông tin, bản sao lưu không thành phục hồi
 * được) → Publishing (ghi nhận trên nhánh riêng chờ parent;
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
const residual = read('docs/pilot-residual-production-dot3222.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3223.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3225.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase16Start = doc.indexOf('### Giai đoạn 16');
const section6Start = doc.indexOf('## 6. Tiêu chí hoàn thành đo được');
const phase16 = phase16Start >= 0 && section6Start > phase16Start
  ? doc.slice(phase16Start, section6Start)
  : '';

describe('dot3237 đồng bộ pilot và chi tiết giai đoạn 16 y tế số, an toàn thông tin, bảo vệ dữ liệu, quản trị công nghệ bệnh viện', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3237',
      'Nền `V2.2` tại `4b37c4faf`',
      'nhánh `dot-3237-business-planning`',
      'chỉ tài liệu và khóa kiểm thử dot3237 (`tests/unit/dot3237-business-planning-phase16.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3237-business-planning-phase16.test.ts',
      '461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3222.md',
      'docs/demo-gonogo-screenshots-dot3223.md',
      'docs/zzfake-verify-readonly-dot3225.md',
      'docs/decisions-vn-group34.md',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
    expect(existsSync(join(appRoot, 'tests/unit/dot3237-business-planning-phase16.test.ts'))).toBe(true);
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
      'Residual dot-3222 kết luận chưa residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `4b37c4faf` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3223, đồng thời NO-GO năm tuyên bố',
      'tuyên bố bản của cơ sở `54ca40746` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final20 là ảnh của chính cơ sở `54ca40746`',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 16, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12, giai đoạn 13, giai đoạn 14 hay giai đoạn 15',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh kiến trúc, danh tính, đặc quyền, bảo vệ dữ liệu, sao lưu, phục hồi hay ứng phó sự cố an toàn thông tin đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3225 đã bịt chín dạng phá hoại hình thức nữa nhưng tồn đọng synonym, view, hàm ngoài sổ và nội dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ kiến trúc và thay đổi công nghệ, hồ sơ danh tính, truy cập và đặc quyền, hồ sơ bảo vệ dữ liệu cá nhân và dữ liệu sức khỏe, hồ sơ sao lưu, phục hồi và ứng phó sự cố, hồ sơ tích hợp, giao diện lập trình ứng dụng và nhà cung cấp công nghệ hay hồ sơ đo lường, kiểm toán công nghệ ở bất kỳ bước giai đoạn 16 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase16), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 16 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    expect(phase16).not.toBe('');
    for (const step of [
      '16.1 Chiến lược y tế số, kiến trúc hệ thống, danh mục ứng dụng và quản trị thay đổi công nghệ',
      '16.2 An toàn thông tin, danh tính, truy cập, đặc quyền và nhật ký kiểm toán',
      '16.3 Bảo vệ dữ liệu cá nhân, dữ liệu sức khỏe, đồng ý và quyền của người bệnh, nhân viên',
      '16.4 Sao lưu, phục hồi, liên tục vận hành công nghệ và ứng phó sự cố an toàn thông tin',
      '16.5 Tích hợp, liên thông, quản trị giao diện lập trình ứng dụng và nhà cung cấp công nghệ',
      '16.6 Đo lường, kiểm toán công nghệ, cải tiến và văn hóa an toàn thông tin',
    ]) {
      expect(norm(phase16), step).toContain(step);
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
      'Giai đoạn 16 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu VNPT HIS quản lý tổng thể cho nhiều mô hình cơ sở, Viettel HIS quản lý khoa, phòng, dược, vật tư, tài chính cho nhiều quy mô bệnh viện, FPT eHospital bệnh án điện tử và báo cáo cho nhà quản lý, Epic không gian làm việc theo vai trò',
      'mẫu Oracle Health dữ liệu hợp nhất cho phân tích vận hành, Epic cảnh báo có màu kèm chữ và danh sách công việc cá nhân, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital báo cáo cho nhà quản lý',
      'không phải cam kết ngày tháng',
      'không hứa ngày đạt cấp độ an toàn thông tin, ngày không còn sự cố, ngày không rò rỉ dữ liệu hay ngày tích hợp toàn bộ đối tác nào khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 16 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0',
      'Cổng vào giai đoạn 16 (điều kiện bắt đầu, thiếu một mục là chưa mở y tế số, an toàn thông tin và bảo vệ dữ liệu)',
      'Điều kiện thoát giai đoạn: chiến lược y tế số, kiến trúc hệ thống, danh mục ứng dụng và quản trị thay đổi công nghệ, an toàn thông tin, danh tính, truy cập, đặc quyền và nhật ký kiểm toán, bảo vệ dữ liệu cá nhân, dữ liệu sức khỏe, đồng ý và quyền của người bệnh, nhân viên, sao lưu, phục hồi, liên tục vận hành công nghệ và ứng phó sự cố an toàn thông tin, tích hợp, liên thông, quản trị giao diện lập trình ứng dụng và nhà cung cấp công nghệ, đo lường, kiểm toán công nghệ, cải tiến và văn hóa an toàn thông tin đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase16), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3237 đối chiếu mẫu công khai đã ghi ở mục 2.1 ở mức định tính cho y tế số, an toàn thông tin và bảo vệ dữ liệu giai đoạn 16',
      'không bán một sơ đồ kiến trúc đẹp đứng một mình',
      'bán năng lực công nghệ đáng tin khép kín từ kiến trúc, danh tính, truy cập, bảo vệ dữ liệu, sao lưu, phục hồi, tích hợp đến kiểm toán và ứng phó sự cố dựa trên hồ sơ vận hành công nghệ thật đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 16 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'thay đổi kiến trúc, phiên bản, cấu hình trọng yếu có phê duyệt, kế hoạch quay lui và hiệu lực theo thời gian, không sửa ngược nhật ký vận hành đã phát sinh',
      'tài khoản dùng chung, tài khoản đặc quyền không có chủ sở hữu bị chặn hoặc thu hồi theo kỳ rà soát',
      'nhật ký kiểm toán không sửa, không xóa lặng lẽ và tra cứu được khi điều tra sự cố',
      'yêu cầu của chủ thể dữ liệu về truy cập, chỉnh sửa, hạn chế xử lý, rút đồng ý khi thuộc trường hợp áp dụng có trạng thái và hạn trả lời',
      'diễn tập phục hồi vào môi trường riêng đăng nhập và mở được hồ sơ mẫu, thời gian phục hồi và dữ liệu mất tối đa đo được so với cam kết đã thỏa thuận, chưa diễn tập thì ghi chưa đo',
      'lỗi liên thông tra cứu được tới từng bản ghi và gửi lại không tạo trùng, khóa sai, khóa hết hạn bị chặn và ghi nhật ký',
      'chưa đo được hiệu quả đào tạo, văn hóa an toàn thông tin hay giảm sự cố thì ghi chưa đo, không suy từ một kỳ không sự cố',
      'kiến nghị quá hạn vẫn ghi quá hạn chứ không ghi đã đóng',
      'Cổng vào giai đoạn 16',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở y tế số, an toàn thông tin và bảo vệ dữ liệu',
      'Cổng ra giai đoạn 16',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 16', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai cấp độ an toàn thông tin, không rò rỉ dữ liệu, phục hồi sau sự cố hay tích hợp đối tác chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành năng lực an toàn thông tin, không khai residual chưa đóng thành tính năng đã có',
      'Luật An toàn thông tin mạng 86/2015/QH13 và quy định xác định cấp độ an toàn thông tin còn hiệu lực: hệ thống phải được phân loại và bảo vệ theo cấp độ, không tự tuyên bố cấp độ khi chưa có hồ sơ và phê duyệt theo quy định',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: xử lý dữ liệu cá nhân đúng mục đích, đúng căn cứ, bảo đảm quyền của chủ thể dữ liệu và đánh giá tác động khi thuộc trường hợp quy định',
      'Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 về bảo vệ hệ thống, ứng phó và thông báo sự cố theo quy định còn hiệu lực',
      'Luật Giao dịch điện tử 20/2023/QH15: chữ ký điện tử và thông điệp dữ liệu phải kiểm tra được tính toàn vẹn và người ký',
      'không khai sơ đồ kiến trúc hay quy chế an toàn thông tin chưa đối chiếu thành năng lực đã chứng minh',
    ]) {
      expect(norm(phase16) + ' ' + norm(doc), needle).toContain(needle);
    }
    for (const needle of [
      'Kiến trúc, cấp độ an toàn thông tin và thay đổi công nghệ',
      'Danh tính, truy cập, đặc quyền và nhật ký kiểm toán',
      'Bảo vệ dữ liệu cá nhân và dữ liệu sức khỏe',
      'Sao lưu, phục hồi và ứng phó sự cố an toàn thông tin',
      'Tích hợp, giao diện lập trình ứng dụng và nhà cung cấp công nghệ',
      'Đo lường, kiểm toán công nghệ và văn hóa an toàn thông tin',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng tuyên bố quản trị kiến trúc qua hệ thống khi ứng dụng xử lý dữ liệu sức khỏe không có trong danh mục, thay đổi trọng yếu không có phê duyệt và quay lui, cấp độ an toàn thông tin tự khai không hồ sơ, hoặc dữ liệu danh mục ứng dụng còn dòng ZZFAKE',
      'dừng tuyên bố an toàn thông tin qua hệ thống khi tài khoản dùng chung vẫn truy cập dữ liệu sức khỏe, người đã rời cơ sở còn quyền, nhật ký kiểm toán sửa hoặc xóa được lặng lẽ, hoặc dữ liệu phân quyền còn dòng ZZFAKE',
      'dừng tuyên bố bảo vệ dữ liệu qua hệ thống khi dữ liệu sức khỏe chia sẻ ngoài cơ sở không thỏa thuận và không nhật ký, yêu cầu của chủ thể dữ liệu không có trạng thái xử lý, báo cáo nhóm nhỏ lộ danh tính vẫn công bố, hoặc dữ liệu bảo vệ dữ liệu còn dòng ZZFAKE',
      'dừng tuyên bố liên tục vận hành qua hệ thống khi bản sao lưu chưa từng diễn tập phục hồi, sự cố rò rỉ dữ liệu chưa rõ phạm vi vẫn ghi đã xử lý xong, hồ sơ đã ký không truy xuất được sau phục hồi, hoặc dữ liệu sự cố còn dòng ZZFAKE',
      'dừng tuyên bố tích hợp qua hệ thống khi đối tác chưa có thỏa thuận vẫn nhận dữ liệu sức khỏe thật, khóa truy cập không thu hồi được, lỗi liên thông không tra cứu được tới bản ghi, hoặc dữ liệu tích hợp còn dòng ZZFAKE',
      'dừng mở rộng quản trị công nghệ khi chỉ số không rõ định nghĩa và mẫu số, kiến nghị kiểm toán quá hạn vẫn ghi đã đóng, đào tạo chưa kiểm tra vẫn ghi đã nâng cao nhận thức, hoặc tranh chấp trách nhiệm sự cố chưa xử lý vẫn tuyên bố hệ thống an toàn tuyệt đối',
      'Giai đoạn 16 không tạo quyền tuyên bố mới',
      'bản sao lưu tồn tại không thành cam kết phục hồi được',
    ]) {
      expect(norm(phase16), needle).toContain(needle);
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
      'đã đạt cấp độ an toàn thông tin tại bệnh viện khách hàng',
      'cam kết không bị tấn công',
      'cam kết không rò rỉ dữ liệu tại bệnh viện khách hàng',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 16',
      'y tế số',
      'an toàn thông tin',
      'bảo vệ dữ liệu cá nhân',
      'nhật ký kiểm toán',
      'diễn tập phục hồi',
      'ứng phó sự cố',
      'kiểm toán công nghệ',
      'nghiệm thu',
      'Phê duyệt đồng bộ dot-3237',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
