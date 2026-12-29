import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3204 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * 12b78d09e, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3201 chưa
 * residual nào đóng, chốt GO có điều kiện và NO-GO năm tuyên bố
 * dot-3202, rà soát ZZFAKE dot-3200 đã bịt chín dạng phá hoại hình
 * thức nhưng tồn đọng synonym và nội dung RS2_SQL còn chặn chạy
 * thật, Luật Khám bệnh, chữa bệnh 15/2023/QH15, Nghị định
 * 96/2023/NĐ-CP, Thông tư 32/2023/TT-BYT về cập nhật kiến thức y
 * khoa liên tục 120 giờ tín chỉ trong 05 năm, Quyết định
 * 3919/QĐ-BYT về chỉ đạo chuyên môn kỹ thuật, Thông tư
 * 43/2024/TT-BYT về hội đồng đạo đức nghiên cứu y sinh học và mẫu
 * VNPT HIS, Viettel HIS, FPT eHospital, Epic, Oracle Health)
 * → Review (senior tự phê duyệt chi tiết giai đoạn 13 đào tạo,
 * nghiên cứu khoa học, chỉ đạo chuyên môn kỹ thuật và phát triển
 * năng lực chuyên môn) → Development (chỉ tài liệu planning và
 * khóa này, không sửa mã sản phẩm) → Testing (khóa này: số pilot
 * khớp sổ, đủ sáu bước 13.1 đến 13.6 gắn toàn bộ P0/P1/P2, DOD đo
 * được, rủi ro pháp lý Việt Nam từng bước, cổng vào/ra, cấm bịa
 * số liệu thị trường, giá bán, tuân thủ và khách hàng, tiếng Việt
 * có dấu; không đăng nhập, không gửi dữ liệu ghi, không dựng bản
 * mới) → Review (pilot không thay UAT, nghiệm thu P1/P2 và điều
 * kiện thoát giai đoạn 4 đến 12, PASS* không nâng thành PASS
 * sạch, degrade không thành dữ liệu thật, bịt dạng phá hoại hình
 * thức ZZFAKE không thành lần dọn thật, sổ giờ đào tạo không
 * thành năng lực chuyên môn, chấp thuận đạo đức không thành kết
 * quả nghiên cứu) → Publishing (ghi nhận trên nhánh riêng chờ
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
const residual = read('docs/pilot-residual-production-dot3201.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3202.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3200.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase13Start = doc.indexOf('### Giai đoạn 13');
const section6Start = doc.indexOf('## 6. Tiêu chí hoàn thành đo được');
const phase13 = phase13Start >= 0 && section6Start > phase13Start
  ? doc.slice(phase13Start, section6Start)
  : '';

describe('dot3204 đồng bộ pilot và chi tiết giai đoạn 13 đào tạo, nghiên cứu khoa học, chỉ đạo chuyên môn kỹ thuật, phát triển năng lực', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3204',
      'Nền `V2.2` tại `12b78d09e`',
      'nhánh `dot-3204-business-planning`',
      'chỉ tài liệu và khóa kiểm thử dot3204 (`tests/unit/dot3204-business-planning-phase13.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3204-business-planning-phase13.test.ts',
      '461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3201.md',
      'docs/demo-gonogo-screenshots-dot3202.md',
      'docs/zzfake-verify-readonly-dot3200.md',
      'docs/decisions-vn-group34.md',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
    expect(existsSync(join(appRoot, 'tests/unit/dot3204-business-planning-phase13.test.ts'))).toBe(true);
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
      'Residual dot-3201 kết luận chưa residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `12b78d09e` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3202, đồng thời NO-GO năm tuyên bố',
      'tuyên bố bản của cơ sở `bebe193d9` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final17 là ảnh của chính cơ sở `bebe193d9`',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 13, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9, giai đoạn 10, giai đoạn 11 hay giai đoạn 12',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh quản trị giấy phép hành nghề, đào tạo, chuyển giao kỹ thuật, nghiên cứu khoa học hay thử nghiệm lâm sàng đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3200 đã bịt chín dạng phá hoại hình thức của dot-3193 nhưng tồn đọng synonym và nội dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ giấy phép hành nghề, hồ sơ đào tạo và đánh giá năng lực, hồ sơ chỉ đạo chuyên môn kỹ thuật và chuyển giao kỹ thuật, hồ sơ nghiên cứu và hội đồng đạo đức, hồ sơ tri thức lâm sàng hay hồ sơ công bố khoa học ở bất kỳ bước giai đoạn 13 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase13), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 13 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    expect(phase13).not.toBe('');
    for (const step of [
      '13.1 Quản trị giấy phép hành nghề, phạm vi hành nghề và cập nhật kiến thức y khoa liên tục',
      '13.2 Đào tạo trong cơ sở, thực hành lâm sàng và đánh giá năng lực theo vị trí việc làm',
      '13.3 Chỉ đạo chuyên môn kỹ thuật, chuyển giao kỹ thuật và hội chẩn hỗ trợ tuyến dưới',
      '13.4 Nghiên cứu khoa học, hội đồng đạo đức và thử nghiệm lâm sàng',
      '13.5 Thư viện y học, tài liệu chuyên môn và quản trị tri thức lâm sàng',
      '13.6 Công bố khoa học, sở hữu trí tuệ, đổi mới sáng tạo và đo lường năng lực',
    ]) {
      expect(norm(phase13), step).toContain(step);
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
      'Giai đoạn 13 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu Viettel HIS quản lý khoa/phòng và nhân viên, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital báo cáo cho nhà quản lý, Epic danh sách công việc theo vai trò',
      'mẫu Epic phân tích dữ liệu quanh hồ sơ bệnh án điện tử, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, FPT eHospital báo cáo cho nhà quản lý, VNPT HIS báo cáo thống kê theo mô hình cơ sở',
      'không phải cam kết ngày tháng',
      'không hứa ngày mọi nhân viên đủ giờ cập nhật kiến thức, ngày chuyển giao kỹ thuật thành công, ngày có công bố khoa học hay ngày đạt năng lực chuyên môn nào khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 13 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0',
      'Cổng vào giai đoạn 13 (điều kiện bắt đầu, thiếu một mục là chưa mở đào tạo, nghiên cứu khoa học và chỉ đạo chuyên môn kỹ thuật)',
      'Điều kiện thoát giai đoạn: quản trị giấy phép hành nghề, phạm vi hành nghề và cập nhật kiến thức y khoa liên tục, đào tạo trong cơ sở, thực hành lâm sàng và đánh giá năng lực theo vị trí việc làm, chỉ đạo chuyên môn kỹ thuật, chuyển giao kỹ thuật và hội chẩn hỗ trợ tuyến dưới, nghiên cứu khoa học, hội đồng đạo đức và thử nghiệm lâm sàng, thư viện y học, tài liệu chuyên môn và quản trị tri thức lâm sàng, công bố khoa học, sở hữu trí tuệ, đổi mới sáng tạo và đo lường năng lực đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase13), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3204 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho đào tạo và nghiên cứu giai đoạn 13',
      'không bán một sổ giờ đào tạo đẹp đứng một mình',
      'bán năng lực phát triển con người và tri thức dựa trên hồ sơ hành nghề, đào tạo, chuyển giao kỹ thuật và nghiên cứu thật đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 13 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'giờ cập nhật kiến thức y khoa liên tục tích lũy tối thiểu 120 giờ tín chỉ trong 05 năm liên tục đối chiếu được từng chứng nhận, hình thức cập nhật và cơ sở đào tạo, giờ ghi không có chứng nhận bị loại khỏi tổng chứ không giữ số đẹp',
      'nhân viên chưa đạt đánh giá năng lực không được giao độc lập kỹ thuật tương ứng',
      'tỷ lệ hoàn thành đào tạo công bố kèm mẫu số là toàn bộ nhân viên thuộc diện phải học, chưa đo được năng lực thì ghi chưa đo, không suy từ điểm danh',
      'kỹ thuật chưa đủ điều kiện thì ghi chưa triển khai chứ không ghi đã chuyển giao',
      'nghiên cứu chưa có chấp thuận đạo đức không được truy xuất dữ liệu người bệnh cho nghiên cứu',
      'lệch đề cương bị ghi nhận và xử lý chứ không sửa lặng lẽ',
      'tài liệu hết hiệu lực bị đánh dấu và không hiện như hướng dẫn hiện hành',
      'sáng kiến chưa đo kết quả không ghi thành hiệu quả đã chứng minh',
      'Cổng vào giai đoạn 13',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở đào tạo, nghiên cứu khoa học và chỉ đạo chuyên môn kỹ thuật',
      'Cổng ra giai đoạn 13',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 13', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai đủ giờ cập nhật kiến thức, chuyển giao kỹ thuật thành công, thử nghiệm lâm sàng hay công bố khoa học chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành năng lực chuyên môn, không khai residual chưa đóng thành tính năng đã có',
      'Luật Khám bệnh, chữa bệnh 15/2023/QH15, Nghị định 96/2023/NĐ-CP và Thông tư 32/2023/TT-BYT: cập nhật kiến thức y khoa liên tục tối thiểu 120 giờ tín chỉ trong 05 năm liên tục là điều kiện gia hạn giấy phép hành nghề, hành nghề đúng phạm vi và đăng ký hành nghề',
      'Quyết định 3919/QĐ-BYT ngày 14/12/2026 về phân công chỉ đạo chuyên môn kỹ thuật trong khám bệnh, chữa bệnh: hướng dẫn chuyên môn, chuyển giao kỹ thuật, hội chẩn và đào tạo đúng phân công, kỹ thuật chỉ triển khai khi cơ sở đủ điều kiện và trong phạm vi chuyên môn được phép',
      'Thông tư 43/2024/TT-BYT về hội đồng đạo đức trong nghiên cứu y sinh học: thẩm định đề cương, năng lực nghiên cứu viên và địa điểm nghiên cứu, chấp thuận hoặc không chấp thuận độc lập',
      'Luật Dược 105/2016/QH13, Thông tư 29/2018/TT-BYT về thử thuốc trên lâm sàng và Thông tư 04/2020/TT-BYT về thực hành tốt thử thuốc trên lâm sàng theo văn bản còn hiệu lực',
      'Luật Sở hữu trí tuệ và quy định bản quyền còn hiệu lực: tài liệu, giáo trình và cơ sở dữ liệu thư viện chỉ dùng trong phạm vi quyền được cấp, không sao chép tài liệu của hãng hay nhà xuất bản ngoài thỏa thuận',
      'không khai sổ giờ đào tạo hay công bố chưa đối chiếu thành năng lực đã chứng minh',
    ]) {
      expect(norm(phase13) + ' ' + norm(doc), needle).toContain(needle);
    }
    for (const needle of [
      'Giấy phép hành nghề và cập nhật kiến thức y khoa liên tục',
      'Chỉ đạo chuyên môn kỹ thuật và chuyển giao kỹ thuật',
      'Nghiên cứu khoa học, đạo đức nghiên cứu và thử nghiệm lâm sàng',
      'Tri thức, công bố khoa học và sở hữu trí tuệ',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng tuyên bố quản trị hành nghề qua hệ thống khi giấy phép hết hạn vẫn xếp ca hoặc ký hồ sơ, giờ cập nhật không đối chiếu được chứng nhận, phạm vi hành nghề không rõ, hoặc dữ liệu hành nghề còn dòng ZZFAKE',
      'dừng tuyên bố đào tạo qua hệ thống khi nhân viên chưa đạt năng lực vẫn giao độc lập kỹ thuật, điểm danh bị ghi thành đạt năng lực, chứng nhận cấp khi chưa đánh giá, hoặc dữ liệu đào tạo còn dòng ZZFAKE',
      'dừng tuyên bố chuyển giao kỹ thuật qua hệ thống khi cơ sở nhận chưa đủ nhân lực hoặc trang thiết bị, kỹ thuật ngoài phạm vi chuyên môn được phép, chưa theo dõi khả năng duy trì, hoặc dữ liệu chuyển giao còn dòng ZZFAKE',
      'dừng mở nghiên cứu qua hệ thống khi đề tài chưa có chấp thuận đạo đức, người tham gia chưa đồng ý tự nguyện, biến cố bất lợi chưa báo cáo đúng hạn, hoặc dữ liệu nghiên cứu còn dòng ZZFAKE',
      'dừng tuyên bố quản trị tri thức qua hệ thống khi tài liệu hết hiệu lực hiện như hiện hành, nguồn và quyền sử dụng không rõ, ca bệnh đào tạo lộ danh tính người bệnh, hoặc dữ liệu tri thức còn dòng ZZFAKE',
      'dừng mở rộng đào tạo và nghiên cứu khi công bố chưa đối chiếu được dữ liệu nguồn, sáng kiến chưa đo bị ghi là hiệu quả, tranh chấp tác giả chưa xử lý, hoặc quyền truy cập dữ liệu năng lực chưa thu hồi của người đã hết vai trò',
      'Giai đoạn 13 không tạo quyền tuyên bố mới',
      'sổ giờ cập nhật kiến thức không thành cam kết mọi nhân viên đủ điều kiện gia hạn giấy phép',
    ]) {
      expect(norm(phase13), needle).toContain(needle);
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
      'đã cam kết mọi nhân viên đủ giờ cập nhật kiến thức',
      'đã chuyển giao kỹ thuật thành công tại bệnh viện khách hàng',
      'đã có công bố khoa học quốc tế đã chứng minh',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 13',
      'cập nhật kiến thức y khoa liên tục',
      'giấy phép hành nghề',
      'chuyển giao kỹ thuật',
      'hội đồng đạo đức',
      'thử nghiệm lâm sàng',
      'quản trị tri thức lâm sàng',
      'công bố khoa học',
      'nghiệm thu',
      'Phê duyệt đồng bộ dot-3204',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
