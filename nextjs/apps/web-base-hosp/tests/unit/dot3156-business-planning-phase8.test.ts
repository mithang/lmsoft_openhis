import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3156 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * caed3b9df, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3153 chưa
 * residual nào đóng, chốt GO có điều kiện và NO-GO năm tuyên bố
 * dot-3154, rà soát ZZFAKE chỉ đọc dot-3152 và mẫu VNPT HIS,
 * Viettel HIS, FPT eHospital, Epic) → Review (senior tự phê duyệt
 * chi tiết giai đoạn 8 hệ sinh thái mở, liên thông chuẩn quốc tế
 * và mở rộng danh mục sản phẩm có kiểm soát) → Development (chỉ
 * tài liệu planning và khóa này, không sửa mã sản phẩm) → Testing
 * (khóa này: số pilot khớp sổ, đủ sáu bước 8.1 đến 8.6 gắn toàn
 * bộ P0/P1/P2, DOD đo được, rủi ro pháp lý Việt Nam từng bước,
 * cổng vào/ra, cấm bịa số liệu thị trường, giá bán, tuân thủ và
 * khách hàng, tiếng Việt có dấu; không đăng nhập, không gửi dữ
 * liệu ghi, không dựng bản mới) → Review (pilot không thay UAT,
 * nghiệm thu P1/P2 và điều kiện thoát giai đoạn 4, 5, 6 và 7,
 * PASS* không nâng thành PASS sạch, degrade không thành dữ liệu
 * thật, rà soát ZZFAKE chỉ đọc không thành lần dọn thật, danh mục
 * đa cổng không mượn bằng chứng cổng quản trị, chợ ứng dụng đối
 * tác không thành chứng nhận nhà nước, trí tuệ nhân tạo không
 * thành quyết định lâm sàng) → Publishing (ghi nhận trên nhánh
 * riêng chờ parent; không tự hợp nhất, không tự đẩy, không sang
 * cổng khác khi người dùng chưa đồng ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3153.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3154.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3152.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase8Start = doc.indexOf('### Giai đoạn 8');
const section6Start = doc.indexOf('## 6. Tiêu chí hoàn thành đo được');
const phase8 = phase8Start >= 0 && section6Start > phase8Start
  ? doc.slice(phase8Start, section6Start)
  : '';

describe('dot3156 đồng bộ pilot và chi tiết giai đoạn 8 hệ sinh thái mở, liên thông chuẩn quốc tế, danh mục sản phẩm', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3156',
      'Nền `V2.2` tại `caed3b9df`',
      'nhánh `dot-3156-business-planning`',
      'chỉ tài liệu và khóa kiểm thử dot3156 của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3156-business-planning-phase8.test.ts',
      '461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3153.md',
      'docs/demo-gonogo-screenshots-dot3154.md',
      'docs/zzfake-verify-readonly-dot3152.md',
      'docs/decisions-vn-group34.md',
      'tests/unit/dot3156-business-planning-phase8.test.ts',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
  });

  it('số pilot 99+1+0 khớp sổ, residual, chốt GO/NO-GO và rà soát ZZFAKE, không mở khóa tuyên bố', () => {
    expect(tracker).toContain('99+1+0 = 100');
    expect(norm(residual)).toContain('99+1+0');
    expect(norm(residual)).toContain('chưa residual nào đóng');
    expect(gonogo).toContain('99+1+0 = 100');
    expect(gonogo).toContain('GO có điều kiện');
    expect(gonogo).toContain('NO-GO');
    expect(zzfake).toContain('ZZFAKE');
    for (const needle of [
      'sổ pilot hiện hành vẫn là 99+1+0 = 100',
      '99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc `xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp',
      'Residual dot-3153 kết luận chưa residual nào đóng tại cơ sở `d9570ea55` và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `caed3b9df` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3154, đồng thời NO-GO năm tuyên bố',
      'tuyên bố bản của cơ sở `d9570ea55` đã được kiểm tra trực tiếp',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 8, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6 hay giai đoạn 7',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh hệ sinh thái đối tác, liên thông chuẩn quốc tế hay trí tuệ nhân tạo đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3152 chỉ là lớp an toàn chỉ đọc cho bước dọn dữ liệu mẫu trước vận hành thật, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ danh mục đa cổng, hồ sơ đối tác, hồ sơ liên thông, hồ sơ trí tuệ nhân tạo, hồ sơ hợp tác quốc tế hay quyết định danh mục đầu tư ở bất kỳ bước giai đoạn 8 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase8), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 8 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    expect(phase8).not.toBe('');
    for (const step of [
      '8.1 Danh mục sản phẩm đa cổng sau khi người dùng đồng ý',
      '8.2 Hệ sinh thái đối tác và chợ ứng dụng tích hợp qua môi trường thử',
      '8.3 Liên thông chuẩn HL7 FHIR, DICOM và liên thông quốc gia',
      '8.4 Trí tuệ nhân tạo và phân tích dữ liệu có quản trị',
      '8.5 Bản địa hóa và hợp tác quốc tế, xuất khẩu phần mềm',
      '8.6 Quản trị danh mục đầu tư sản phẩm và thoái lui từng sản phẩm con',
    ]) {
      expect(norm(phase8), step).toContain(step);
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
      'Giai đoạn 8 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu VNPT HIS nhiều mô hình cơ sở và hệ sinh thái ứng dụng người bệnh, Viettel HIS hệ sinh thái bệnh viện số từ tiếp nhận đến ra viện, FPT eHospital nhiều nhóm phần mềm liên thông nghiệp vụ',
      'mẫu Epic giao diện lập trình ứng dụng mở kèm môi trường thử, chợ ứng dụng khám phá giải pháp và rà soát bảo mật trước niêm yết, FPT eHospital cổng dữ liệu mở và hệ sinh thái chuyển đổi số, Viettel HIS kiến trúc mở tích hợp linh hoạt',
      'mẫu Viettel HIS tuân thủ chuẩn thế giới HL7 FHIR, VNPT HIS chia sẻ bệnh án điện tử theo chuẩn HL7, FPT eHospital hệ thống trao đổi thông tin y tế, Epic giao diện chuẩn FHIR và giao diện chuẩn DICOM cho ảnh y tế',
      'không phải cam kết ngày tháng',
      'không hứa ngày mở cổng tiếp theo, ngày ra chợ ứng dụng đối tác, ngày liên thông chuẩn quốc tế hay ngày đưa trí tuệ nhân tạo vào vận hành khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 8 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0',
      'Cổng vào giai đoạn 8 (điều kiện bắt đầu, thiếu một mục là chưa mở hệ sinh thái và danh mục sản phẩm)',
      'người dùng đã đồng ý bằng văn bản việc chuyển sang cổng tiếp theo trước khi mở danh mục đa cổng',
      'Điều kiện thoát giai đoạn: danh mục đa cổng sau khi người dùng đồng ý, hệ sinh thái đối tác qua môi trường thử, liên thông chuẩn HL7 FHIR và DICOM, trí tuệ nhân tạo có quản trị, bản địa hóa hợp tác quốc tế và quản trị danh mục đầu tư kèm thoái lui sản phẩm con đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase8), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3156 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho hệ sinh thái giai đoạn 8',
      'mở hệ sinh thái bằng chuẩn liên thông, môi trường thử dữ liệu giả đánh dấu và rà soát đối tác trước khi chạm dữ liệu thật',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 8 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'cổng tiếp theo chỉ mở khi người dùng đồng ý bằng văn bản và cổng đầu tiên đã có biên bản nghiệm thu tương ứng',
      'không mượn số 99+1+0 hay 461/461 mục của cổng quản trị để tuyên bố cho cổng khác',
      'Đối tác chỉ phát triển trên môi trường thử dùng dữ liệu giả đánh dấu ZZFAKE hoặc dữ liệu ẩn danh, không chạm dữ liệu người bệnh thật trước khi ký thỏa thuận xử lý dữ liệu và đạt rà soát bảo mật',
      'thu hồi khóa đối tác diễn tập được và ghi nhật ký',
      'lỗi liên thông tra cứu được tới từng bản ghi và gửi lại không tạo trùng',
      'Trí tuệ nhân tạo chỉ hỗ trợ, người có chuyên môn quyết định cuối cùng và ghi nhận chấp nhận hay bác bỏ gợi ý',
      'sai số, cảnh báo sai và cảnh báo bỏ sót đo trên dữ liệu vận hành thật đủ dài và đủ sạch, chưa đo được thì ghi chưa đo',
      'số dòng ZZFAKE trong dữ liệu huấn luyện, dữ liệu đo bằng 0',
      'dữ liệu người bệnh Việt Nam không chuyển ra nước ngoài và không cho truy cập từ nước ngoài trước khi hoàn thành hồ sơ, thỏa thuận và biện pháp bảo vệ theo pháp luật Việt Nam còn hiệu lực',
      'bệnh viện truy xuất được hồ sơ đã ký sau bàn giao và thu hồi khóa truy cập ghi nhật ký',
      'không khóa nhà cung cấp bằng định dạng dữ liệu riêng không xuất được',
      'Cổng vào giai đoạn 8',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở hệ sinh thái và danh mục sản phẩm',
      'Cổng ra giai đoạn 8',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 8', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai hệ sinh thái đối tác, liên thông chuẩn quốc tế hay trí tuệ nhân tạo chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành kết quả hệ sinh thái, không khai residual chưa đóng thành tính năng đã có',
      'Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 13/2025/TT-BYT: từng cổng chạm hồ sơ bệnh án điện tử phải tự đáp ứng biểu mẫu, ký xác nhận và lưu trữ theo cơ sở triển khai',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: đối tác truy cập dữ liệu sức khỏe phải đúng mục đích, quyền tối thiểu, thỏa thuận xử lý dữ liệu, nhật ký kiểm toán và thu hồi quyền khi chấm dứt',
      'Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP: ứng dụng đối tác phải tuân thủ cấp độ hệ thống đã xác định, tối thiểu cấp độ 3 theo quyết định đã ghi trong kho mã',
      'Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP và Quyết định 130/QĐ-BYT',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 Điều 30 và Nghị định 356/2025/NĐ-CP: xử lý dữ liệu cá nhân bằng trí tuệ nhân tạo và dữ liệu lớn phải đúng mục đích, tối thiểu cần thiết, bảo mật, xác thực, kiểm soát truy cập, phân loại rủi ro và thông báo xử lý tự động theo quy định còn hiệu lực khi triển khai',
      'gợi ý trí tuệ nhân tạo không thay trách nhiệm chuyên môn của người hành nghề và không ghi vào hồ sơ như quyết định của bác sĩ khi chưa được bác sĩ xác nhận',
      'chuyển dữ liệu cá nhân ra nước ngoài, gồm dùng nền tảng đặt ngoài Việt Nam xử lý dữ liệu thu thập tại Việt Nam, phải lập hồ sơ đánh giá tác động và thực hiện nghĩa vụ thông báo, nộp hồ sơ theo thời hạn quy định còn hiệu lực khi triển khai',
      'Thông tư 33/2025/TT-BYT: thoái lui sản phẩm con không xóa hoặc mất hồ sơ trước hạn lưu trữ theo loại hồ sơ',
      'Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23: chữ ký số hồ sơ đã ký phải kiểm tra được sau bàn giao',
    ]) {
      expect(norm(phase8), needle).toContain(needle);
    }
    for (const needle of [
      'Trí tuệ nhân tạo và dữ liệu lớn',
      'Chuyển dữ liệu cá nhân ra nước ngoài',
      'hồ sơ đánh giá tác động chuyển dữ liệu ra nước ngoài',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng mở danh mục đa cổng khi người dùng chưa đồng ý, khi cổng đầu tiên còn residual chặn tuyên bố tương ứng, hoặc khi hồ sơ danh mục mượn bằng chứng của cổng này cho cổng khác',
      'dừng cấp khóa dữ liệu thật cho đối tác chưa đạt rà soát, dừng niêm yết ứng dụng chưa có bằng chứng tích hợp thật, dừng môi trường thử khi còn dữ liệu người bệnh thật không ẩn danh',
      'dừng liên thông dữ liệu thật khi đối chiếu lệch chưa giải thích, hồ sơ đã ký không truy xuất được, hoặc cơ chế chia sẻ chính thức chưa ký',
      'dừng đưa trí tuệ nhân tạo vào vận hành khi chưa phê duyệt chuyên môn, sai số chưa đo, dữ liệu huấn luyện chưa rõ quyền sử dụng, hoặc gợi ý được trình bày như quyết định lâm sàng đã xác nhận',
      'dừng hợp tác trên dữ liệu thật khi hồ sơ chuyển dữ liệu ra nước ngoài chưa hoàn thành, vị trí lưu trữ chưa rõ, hoặc hồ sơ chào hàng chứa tuyên bố tuân thủ chưa rà soát',
      'dừng mở rộng danh mục khi sản phẩm con hiện hữu còn sự cố mức chặn chưa xử lý, số đo danh mục chưa đối chiếu nguồn, hoặc thoái lui chưa kiểm chứng xuất dữ liệu và truy xuất hồ sơ đã ký',
      'Giai đoạn 8 không tạo quyền tuyên bố mới',
    ]) {
      expect(norm(phase8), needle).toContain(needle);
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
      'chợ ứng dụng đối tác đã vận hành',
      'trí tuệ nhân tạo đã vận hành tại cơ sở',
      'đã liên thông quốc gia thành công',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 8',
      'hệ sinh thái mở',
      'liên thông chuẩn quốc tế',
      'chợ ứng dụng đối tác',
      'trí tuệ nhân tạo có quản trị',
      'chuyển dữ liệu ra nước ngoài',
      'danh mục đầu tư sản phẩm',
      'bảo hiểm y tế',
      'nghiệm thu',
      'Phê duyệt đồng bộ dot-3156',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
