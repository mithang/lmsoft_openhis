import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3150 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * d9570ea55, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3145 chưa
 * residual nào đóng, chốt GO có điều kiện và NO-GO năm tuyên bố
 * dot-3146, rà soát ZZFAKE chỉ đọc dot-3138 và mẫu VNPT HIS,
 * Viettel HIS, FPT eHospital, Epic) → Review (senior tự phê duyệt
 * chi tiết giai đoạn 7 kế thừa, phân khúc cơ sở nhỏ và thế hệ
 * sản phẩm tiếp theo) → Development (chỉ tài liệu planning và
 * khóa này, không sửa mã sản phẩm) → Testing (khóa này: số pilot
 * khớp sổ, đủ sáu bước 7.1 đến 7.6 gắn toàn bộ P0/P1/P2, DOD đo
 * được, rủi ro pháp lý Việt Nam từng bước, cổng vào/ra, cấm bịa
 * số liệu thị trường, giá bán, tuân thủ và khách hàng, tiếng
 * Việt có dấu; không đăng nhập, không gửi dữ liệu ghi, không
 * dựng bản mới) → Review (pilot không thay UAT, nghiệm thu
 * P1/P2 và điều kiện thoát giai đoạn 4, 5 và 6, PASS* không nâng
 * thành PASS sạch, degrade không thành dữ liệu thật, rà soát
 * ZZFAKE chỉ đọc không thành lần dọn thật, gói cơ sở nhỏ không
 * thành tuân thủ hồ sơ bệnh án điện tử, thế hệ tiếp theo không
 * thành đã vận hành) → Publishing (ghi nhận trên nhánh riêng
 * chờ parent; không tự hợp nhất, không tự đẩy, không sang cổng
 * khác).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3145.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3146.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3138.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase7Start = doc.indexOf('### Giai đoạn 7');
const section6Start = doc.indexOf('## 6. Tiêu chí hoàn thành đo được');
const phase7 = phase7Start >= 0 && section6Start > phase7Start
  ? doc.slice(phase7Start, section6Start)
  : '';

describe('dot3150 đồng bộ pilot và chi tiết giai đoạn 7 kế thừa, phân khúc cơ sở nhỏ, thế hệ tiếp theo', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3150',
      'Nền `V2.2` tại `d9570ea55`',
      'nhánh `dot-3150-business-planning`',
      'chỉ tài liệu và khóa kiểm thử dot3150 của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3150-business-planning-phase7.test.ts',
      '461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3145.md',
      'docs/demo-gonogo-screenshots-dot3146.md',
      'docs/zzfake-verify-readonly-dot3138.md',
      'docs/decisions-vn-group34.md',
      'tests/unit/dot3150-business-planning-phase7.test.ts',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
  });

  it('số pilot 99+1+0 khớp sổ, residual, chốt GO/NO-GO và rà soát ZZFAKE, không mở khóa tuyên bố', () => {
    expect(tracker).toContain('99+1+0 = 100');
    expect(norm(residual)).toContain('99+1+0 = 100');
    expect(norm(residual)).toContain('chưa residual nào đóng');
    expect(gonogo).toContain('99+1+0 = 100');
    expect(gonogo).toContain('GO có điều kiện');
    expect(gonogo).toContain('NO-GO');
    expect(zzfake).toContain('ZZFAKE');
    for (const needle of [
      'sổ pilot hiện hành vẫn là 99+1+0 = 100',
      '99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc `xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp',
      'Residual dot-3145 kết luận chưa residual nào đóng tại cơ sở `93aa8826c` và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `d9570ea55` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3146, đồng thời NO-GO năm tuyên bố',
      'tuyên bố bản của cơ sở `93aa8826c` đã được kiểm tra trực tiếp',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 7, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5 hay giai đoạn 6',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh gói cơ sở nhỏ hay thế hệ sản phẩm tiếp theo đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3138 chỉ là lớp an toàn chỉ đọc cho bước dọn dữ liệu mẫu trước vận hành thật, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong gói phân khúc, kế hoạch di trú, hồ sơ chuyển giao, kế hoạch mở vùng, hồ sơ rủi ro doanh nghiệp hay quyết định vòng đời ở bất kỳ bước giai đoạn 7 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase7), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 7 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    expect(phase7).not.toBe('');
    for (const step of [
      '7.1 Gói phân khúc cơ sở nhỏ và cơ sở khám chữa bệnh khác',
      '7.2 Thế hệ sản phẩm tiếp theo và di trú tương thích ngược',
      '7.3 Chuyển giao công nghệ và đội ngũ kế thừa tại cơ sở, đối tác vùng',
      '7.4 Mở rộng vùng và thị trường mới có kiểm soát',
      '7.5 Quản trị rủi ro doanh nghiệp, dự phòng và kế thừa nhân sự chủ chốt',
      '7.6 Đánh giá vòng đời sản phẩm và kết thúc vòng đời có bàn giao lưu trữ',
    ]) {
      expect(norm(phase7), step).toContain(step);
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
      'Giai đoạn 7 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu VNPT HIS nhiều mô hình cơ sở từ tuyến tỉnh đến huyện, xã và lưu trữ đám mây, Viettel HIS phù hợp nhiều quy mô bệnh viện, FPT eHospital đăng ký khám qua ứng dụng hoặc ki-ốt và hàng đợi thông minh',
      'mẫu Viettel HIS hỗ trợ kỹ thuật tại chỗ phủ rộng, FPT eHospital triển khai nhiều giai đoạn từ cơ bản đến nâng cao, Epic danh sách công việc cá nhân và bảng tóm tắt đối tượng cho đào tạo theo vai trò',
      'mẫu VNPT HIS nhiều mô hình cơ sở, Viettel HIS phù hợp nhiều quy mô và hỗ trợ tại chỗ, FPT eHospital tùy biến quy trình theo từng bệnh viện trong hệ sinh thái chuyển đổi số',
      'không phải cam kết ngày tháng',
      'không hứa ngày ra gói cơ sở nhỏ, ngày di trú thế hệ tiếp theo hay ngày mở vùng mới khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 7 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0, hay cắt bỏ P0 để chào gói nhỏ giá thấp',
      'Cổng vào giai đoạn 7 (điều kiện bắt đầu, thiếu một mục là chưa kế thừa và nhân phân khúc)',
      'Điều kiện thoát giai đoạn: gói phân khúc cơ sở nhỏ, di trú thế hệ tiếp theo tương thích ngược, chuyển giao đội ngũ kế thừa, mở rộng vùng, quản trị rủi ro doanh nghiệp và đánh giá vòng đời kèm bàn giao lưu trữ đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase7), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3150 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho phân khúc giai đoạn 7',
      'đóng gói theo phân khúc cơ sở nhỏ và cơ sở khám chữa bệnh khác bằng cấu hình chuẩn, kênh người bệnh và hỗ trợ tại chỗ, không cắt bỏ P0 để hạ giá',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 7 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'cơ sở nhỏ đầu tiên cài bằng gói chuẩn và cấu hình, không sửa mã riêng cho từng khách hàng, không cắt P0-4, P0-5, P0-7, P0-8 hay P0-10 để hạ phạm vi',
      'số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành của cơ sở nhỏ trước ngày vận hành thật',
      'tài liệu này không nêu giá gói nhỏ vì chưa có cơ sở chi phí kiểm chứng trong kho mã',
      'đối chiếu số bản ghi, hồ sơ đã ký truy xuất được, chữ ký kiểm tra được và báo cáo kỳ mẫu khớp nguồn sau di trú',
      'quay lui về thế hệ trước diễn tập được và ghi thời gian quay lui',
      'Đội ngũ kế thừa tại cơ sở và đối tác vùng đạt bài kiểm tra thực hành theo vai trò trước khi được cấp quyền ghi hoặc quyền hỗ trợ dữ liệu thật',
      'phân tách dữ liệu giữa các cơ sở đạt 100% ca thử, báo cáo hợp nhất đối chiếu khớp nguồn',
      'mỗi vai trò chủ chốt có người kế thừa đã đạt bài kiểm tra thực hành và tài liệu bàn giao nội bộ',
      'chưa đo được thì ghi chưa đo',
      'bệnh viện truy xuất được hồ sơ đã ký sau bàn giao và thu hồi khóa truy cập ghi nhật ký',
      'không khóa nhà cung cấp bằng định dạng dữ liệu riêng không xuất được',
      'Cổng vào giai đoạn 7',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa kế thừa và nhân phân khúc',
      'Cổng ra giai đoạn 7',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 7', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai gói phân khúc, thế hệ sản phẩm hay vùng mở rộng chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành kết quả kế thừa, không khai residual chưa đóng thành tính năng đã có',
      'Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 13/2025/TT-BYT: cơ sở khám chữa bệnh khác có người bệnh nội trú, điều trị ban ngày và ngoại trú phải triển khai hồ sơ bệnh án điện tử hoàn thành chậm nhất ngày 31/12/2026',
      'Thông tư 32/2023/TT-BYT và Thông tư 33/2025/TT-BYT: biểu mẫu và thời hạn lưu trữ không rút gọn theo quy mô cơ sở',
      'Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP và Quyết định 130/QĐ-BYT',
      'Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23: chữ ký số hồ sơ đã ký phải kiểm tra được sau di trú, chỉ tích hợp nhà cung cấp dịch vụ chữ ký số được cấp phép thuộc P0-5',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP',
      'Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP',
      'tối thiểu cấp độ 3 theo quyết định đã ghi trong kho mã',
      'bản quyền mã nguồn và thư viện chưa rõ quyền phân phối thì không chuyển giao thành phần đó',
      'Thông tư 33/2025/TT-BYT: kết thúc vòng đời không xóa hoặc mất hồ sơ trước hạn lưu trữ theo loại hồ sơ',
    ]) {
      expect(norm(phase7), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng chào gói nhỏ khi phạm vi cắt bỏ P0, khi mốc hồ sơ bệnh án điện tử bị hứa như đã đạt',
      'dừng di trú khi đối chiếu lệch chưa giải thích, hồ sơ đã ký không truy xuất được, quay lui chưa diễn tập',
      'dừng cấp quyền ghi hoặc quyền hỗ trợ dữ liệu thật cho người chưa đạt bài kiểm tra, dừng chuyển giao thành phần không rõ bản quyền',
      'dừng mở vùng khi cơ sở trước còn sự cố mức chặn, phân tách dữ liệu chưa đạt, đội ngũ kế thừa chưa đủ',
      'dừng cam kết vòng đời dài khi vai trò chủ chốt chưa có người kế thừa đạt kiểm tra, rủi ro bản quyền chưa rõ, hoặc dự phòng vận hành chưa diễn tập',
      'dừng kết thúc vòng đời khi xuất dữ liệu chưa kiểm chứng, hồ sơ đã ký chưa truy xuất được sau bàn giao mẫu, hoặc hạn lưu trữ chưa rõ theo loại hồ sơ',
      'Giai đoạn 7 không tạo quyền tuyên bố mới',
    ]) {
      expect(norm(phase7), needle).toContain(needle);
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
      'gói cơ sở nhỏ đã vận hành',
      'đã di trú thế hệ sản phẩm tiếp theo thành công',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 7',
      'kế thừa',
      'phân khúc cơ sở nhỏ',
      'thế hệ sản phẩm tiếp theo',
      'di trú tương thích ngược',
      'chuyển giao công nghệ',
      'kết thúc vòng đời',
      'bảo hiểm y tế',
      'nghiệm thu',
      'Phê duyệt đồng bộ dot-3150',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
