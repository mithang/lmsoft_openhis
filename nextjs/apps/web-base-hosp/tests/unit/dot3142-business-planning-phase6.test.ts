import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3142 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * 93aa8826c, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3139 chưa
 * residual nào đóng, chốt GO có điều kiện và NO-GO năm tuyên bố
 * dot-3140, rà soát ZZFAKE chỉ đọc dot-3138 và mẫu VNPT HIS,
 * Viettel HIS, FPT eHospital, Epic) → Review (senior tự phê duyệt
 * chi tiết giai đoạn 6 vận hành trưởng thành, cải tiến liên tục
 * và bền vững dài hạn) → Development (chỉ tài liệu planning và
 * khóa này, không sửa mã sản phẩm) → Testing (khóa này: số pilot
 * khớp sổ, đủ sáu bước 6.1 đến 6.6 gắn toàn bộ P0/P1/P2, DOD đo
 * được, rủi ro pháp lý Việt Nam từng bước, cổng vào/ra, cấm bịa
 * số liệu thị trường, giá bán, tuân thủ và khách hàng, tiếng
 * Việt có dấu; không đăng nhập, không gửi dữ liệu ghi, không
 * dựng bản mới) → Review (pilot không thay UAT, nghiệm thu
 * P1/P2 và điều kiện thoát giai đoạn 4 và 5, PASS* không nâng
 * thành PASS sạch, degrade không thành dữ liệu thật, rà soát
 * ZZFAKE chỉ đọc không thành lần dọn thật, tính năng thử nghiệm
 * không thành đã vận hành) → Publishing (ghi nhận trên nhánh
 * riêng chờ parent; không tự hợp nhất, không tự đẩy, không sang
 * cổng khác).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3139.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3140.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3138.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase6Start = doc.indexOf('### Giai đoạn 6');
const section6Start = doc.indexOf('## 6. Tiêu chí hoàn thành đo được');
const phase6 = phase6Start >= 0 && section6Start > phase6Start
  ? doc.slice(phase6Start, section6Start)
  : '';

describe('dot3142 đồng bộ pilot và chi tiết giai đoạn 6 vận hành trưởng thành, bền vững dài hạn', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3142',
      'Nền `V2.2` tại `93aa8826c`',
      'nhánh `dot-3142-business-planning`',
      'chỉ tài liệu và khóa kiểm thử dot3142 của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3142-business-planning-phase6.test.ts',
      '461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3139.md',
      'docs/demo-gonogo-screenshots-dot3140.md',
      'docs/zzfake-verify-readonly-dot3138.md',
      'docs/decisions-vn-group34.md',
      'tests/unit/dot3142-business-planning-phase6.test.ts',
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
      'Residual dot-3139 kết luận chưa residual nào đóng tại nền `257b68b74` và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `93aa8826c` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3140, đồng thời NO-GO năm tuyên bố',
      'tuyên bố phiên rảnh đã đạt ở lượt final8 bị máy ảo khởi động lại cắt giữa chừng',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 6, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4 hay giai đoạn 5',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh phiên rảnh dài đã đạt sau lượt final8',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3138 chỉ là lớp an toàn chỉ đọc cho bước dọn dữ liệu mẫu trước vận hành thật, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong kế hoạch cập nhật pháp lý, chương trình cải tiến chất lượng, tính năng thử nghiệm, phân tích dữ liệu, hồ sơ gia hạn hay kế hoạch nền tảng ở bất kỳ bước giai đoạn 6 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase6), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 6 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    expect(phase6).not.toBe('');
    for (const step of [
      '6.1 Theo dõi thay đổi pháp lý và danh mục quốc gia liên tục',
      '6.2 Cải tiến chất lượng và an toàn người bệnh dựa trên dữ liệu vận hành',
      '6.3 Đổi mới tính năng thử nghiệm có kiểm soát',
      '6.4 Quản trị dữ liệu và phân tích nâng cao có trách nhiệm',
      '6.5 Bền vững hợp đồng, gia hạn và mở rộng phạm vi có kiểm soát',
      '6.6 Kế hoạch nền tảng dài hạn, nợ kỹ thuật và thoái lui không khóa nhà cung cấp',
    ]) {
      expect(norm(phase6), step).toContain(step);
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
      'Giai đoạn 6 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu VNPT HIS quy trình theo quy định của cơ quan quản lý khám chữa bệnh, FPT eHospital bảo hiểm xã hội và bảo hiểm y tế cho nhà quản lý',
      'mẫu Viettel HIS quản lý chặt dữ liệu người bệnh và bảo hiểm y tế, Epic bảng tóm tắt đối tượng và cảnh báo có màu kèm chữ cho lãnh đạo',
      'mẫu FPT eHospital triển khai nhiều giai đoạn từ cơ bản đến nâng cao, Bahmni và OpenMRS thành phần dùng chung thống nhất giảm chi phí thử nghiệm lại',
      'mẫu VNPT HIS nhiều mô hình cơ sở, Viettel HIS phù hợp nhiều quy mô bệnh viện, FPT eHospital tùy biến quy trình theo từng bệnh viện',
      'không phải cam kết ngày tháng',
      'không hứa ngày cập nhật pháp lý, ngày mở tính năng thử nghiệm hay ngày gia hạn hợp đồng khi chưa có cơ sở vận hành thật nghiệm thu',
      'Cổng vào giai đoạn 6 (điều kiện bắt đầu, thiếu một mục là chưa vận hành trưởng thành dài hạn)',
      'Điều kiện thoát giai đoạn: lịch rà soát pháp lý và danh mục, chương trình cải tiến chất lượng, quy chế tính năng thử nghiệm, quản trị dữ liệu phân tích, hồ sơ gia hạn bền vững và kế hoạch nền tảng kèm thoái lui đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase6), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 6 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      '100% thay đổi danh mục quốc gia áp dụng vào hệ thống có ngày hiệu lực, người phê duyệt và khả năng tra cứu bản cũ',
      'thay đổi pháp lý chưa rõ cách áp dụng ghi rõ là chưa rõ, không tự suy diễn thành tính năng đã tuân thủ',
      'mỗi cải tiến có số đo trước, số đo sau và biên bản đánh giá, cải tiến không hiệu quả ghi rõ là không hiệu quả',
      'tính năng thử nghiệm ghi rõ là thử nghiệm trên giao diện và tài liệu, không ghi là đã vận hành',
      'tắt tính năng thử nghiệm kiểm chứng được mà không mất dữ liệu đã ghi hợp lệ',
      'mô hình dự báo hoặc phân tích nâng cao công bố sai số so với số thực tế theo kỳ đã ký, chưa đo được sai số thì ghi chưa đo',
      'tài liệu này không nêu tỷ lệ gia hạn, doanh thu hay số khách hàng vì chưa có cơ sở kiểm chứng trong kho mã',
      'xuất toàn bộ dữ liệu và hồ sơ đã ký theo định dạng dùng được kiểm chứng định kỳ, bệnh viện truy xuất được hồ sơ đã ký sau bàn giao',
      'không khóa nhà cung cấp bằng định dạng dữ liệu riêng không xuất được',
      'Cổng vào giai đoạn 6',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa vận hành trưởng thành dài hạn',
      'Cổng ra giai đoạn 6',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 6', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai cải tiến chưa nghiệm thu như đã đạt, không khai số pilot 99+1+0 thành kết quả vận hành trưởng thành, không khai residual chưa đóng thành tính năng đã có',
      'Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 13/2025/TT-BYT, Thông tư 32/2023/TT-BYT và Thông tư 33/2025/TT-BYT',
      'Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP và Quyết định 130/QĐ-BYT: định dạng XML và danh mục thanh toán sai hiệu lực dẫn tới xuất toán',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP',
      'Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP',
      'tối thiểu cấp độ 3 theo quyết định đã ghi trong kho mã',
      'Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23: chữ ký số hồ sơ đã ký phải kiểm tra được sau bàn giao, chỉ tích hợp nhà cung cấp dịch vụ chữ ký số được cấp phép thuộc P0-5',
      'bản quyền mã nguồn và thư viện chưa rõ quyền phân phối thì không đưa thành phần đó vào phạm vi gia hạn',
      'số dòng ZZFAKE trong dữ liệu phân tích bằng 0',
    ]) {
      expect(norm(phase6), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng áp dụng thay đổi danh mục khi chưa rõ ngày hiệu lực, dừng tuyên bố tuân thủ khi chưa rà soát văn bản còn hiệu lực',
      'dừng công bố cải tiến khi số đo chưa đối chiếu nguồn, còn dòng ZZFAKE trong dữ liệu đo',
      'dừng thử nghiệm khi còn lỗi mức chặn, rò dữ liệu ngoài phạm vi ký',
      'dừng phân tích khi dữ liệu chưa rõ nguồn, còn dòng ZZFAKE, sai số chưa đo mà đã dùng để ra quyết định vận hành',
      'dừng chào gia hạn mở rộng khi còn sự cố mức chặn chưa xử lý, cam kết mức dịch vụ kỳ trước chưa đối chiếu',
      'dừng nâng cấp nền tảng khi chưa diễn tập quay lui, dừng bàn giao khi xuất dữ liệu chưa kiểm chứng',
      'Giai đoạn 6 không tạo quyền tuyên bố mới',
    ]) {
      expect(norm(phase6), needle).toContain(needle);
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
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 6',
      'vận hành trưởng thành',
      'an toàn người bệnh',
      'tính năng thử nghiệm',
      'gia hạn',
      'thoái lui không khóa nhà cung cấp',
      'bảo hiểm y tế',
      'nghiệm thu',
      'Phê duyệt đồng bộ dot-3142',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
