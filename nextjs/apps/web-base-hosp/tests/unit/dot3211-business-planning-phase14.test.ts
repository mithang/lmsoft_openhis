import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3211 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * 3a0bfb8f5, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3207 chưa
 * residual nào đóng, chốt GO có điều kiện và NO-GO năm tuyên bố
 * dot-3208, rà soát ZZFAKE dot-3200 đã bịt chín dạng phá hoại hình
 * thức nhưng tồn đọng synonym và nội dung RS2_SQL còn chặn chạy
 * thật, Luật Khám bệnh, chữa bệnh 15/2023/QH15, Nghị định
 * 60/2021/NĐ-CP về tự chủ tài chính, Quyết định 130/QĐ-BYT về dữ
 * liệu XML giám định bảo hiểm y tế, Luật Đấu thầu 22/2023/QH15 về
 * mua sắm tập trung, đàm phán giá, thuốc, vật tư, thiết bị và mẫu
 * VNPT HIS, Viettel HIS, FPT eHospital, Epic, Oracle Health)
 * → Review (senior tự phê duyệt chi tiết giai đoạn 14 tài chính
 * bệnh viện, chuỗi doanh thu, giám định bảo hiểm y tế và bền vững
 * tài chính) → Development (chỉ tài liệu planning và khóa này,
 * không sửa mã sản phẩm) → Testing (khóa này: số pilot khớp sổ,
 * đủ sáu bước 14.1 đến 14.6 gắn toàn bộ P0/P1/P2, DOD đo được, rủi
 * ro pháp lý Việt Nam từng bước, cổng vào/ra, cấm bịa số liệu thị
 * trường, giá bán, tuân thủ và khách hàng, tiếng Việt có dấu;
 * không đăng nhập, không gửi dữ liệu ghi, không dựng bản mới)
 * → Review (pilot không thay UAT, nghiệm thu P1/P2 và điều kiện
 * thoát giai đoạn 4 đến 13, PASS* không nâng thành PASS sạch,
 * degrade không thành dữ liệu thật, bịt dạng phá hoại hình thức
 * ZZFAKE không thành lần dọn thật, hồ sơ XML qua tiếp nhận không
 * thành quỹ bảo hiểm y tế thanh toán đủ, khóa sổ kế toán không
 * thành chứng nhận kiểm toán độc lập) → Publishing (ghi nhận trên
 * nhánh riêng chờ parent; không tự hợp nhất, không tự đẩy, không
 * sang cổng khác khi người dùng chưa đồng ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const residual = read('docs/pilot-residual-production-dot3207.md');
const gonogo = read('docs/demo-gonogo-screenshots-dot3208.md');
const zzfake = read('docs/zzfake-verify-readonly-dot3200.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase14Start = doc.indexOf('### Giai đoạn 14');
const section6Start = doc.indexOf('## 6. Tiêu chí hoàn thành đo được');
const phase14 = phase14Start >= 0 && section6Start > phase14Start
  ? doc.slice(phase14Start, section6Start)
  : '';

describe('dot3211 đồng bộ pilot và chi tiết giai đoạn 14 tài chính bệnh viện, chuỗi doanh thu, giám định bảo hiểm y tế, bền vững tài chính', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3211',
      'Nền `V2.2` tại `3a0bfb8f5`',
      'nhánh `dot-3211-business-planning`',
      'chỉ tài liệu và khóa kiểm thử dot3211 (`tests/unit/dot3211-business-planning-phase14.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3211-business-planning-phase14.test.ts',
      '461/461 mục',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3207.md',
      'docs/demo-gonogo-screenshots-dot3208.md',
      'docs/zzfake-verify-readonly-dot3200.md',
      'docs/decisions-vn-group34.md',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
    expect(existsSync(join(appRoot, 'tests/unit/dot3211-business-planning-phase14.test.ts'))).toBe(true);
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
      'Residual dot-3207 kết luận chưa residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp nhất tới nền `3a0bfb8f5` đóng thêm residual',
      'kết luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo dot-3208, đồng thời NO-GO năm tuyên bố',
      'tuyên bố bản của cơ sở `12b78d09e` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final17 là ảnh của chính cơ sở `12b78d09e`',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 14, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12 hay giai đoạn 13',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh giá dịch vụ, viện phí, giám định bảo hiểm y tế, mua sắm đấu thầu, kế toán hay chi phí theo ca bệnh đã vận hành',
      'vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật',
      'Rà soát ZZFAKE dot-3200 đã bịt chín dạng phá hoại hình thức của dot-3193 nhưng tồn đọng synonym và nội dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ giá dịch vụ và tự chủ tài chính, hồ sơ viện phí và công nợ người bệnh, hồ sơ giám định bảo hiểm y tế và xuất toán, hồ sơ mua sắm đấu thầu và thanh toán nhà cung cấp, hồ sơ kế toán, hóa đơn điện tử và kiểm toán nội bộ hay hồ sơ chi phí theo ca bệnh và công khai tài chính ở bất kỳ bước giai đoạn 14 nào',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase14), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 14 đủ sáu bước, gắn toàn bộ P0/P1/P2 và ánh xạ hệ thống tương tự', () => {
    expect(phase14).not.toBe('');
    for (const step of [
      '14.1 Quản trị giá dịch vụ, danh mục thu, dự toán và tự chủ tài chính',
      '14.2 Chuỗi doanh thu viện phí, tạm ứng, thu tiền, hoàn tiền và công nợ người bệnh',
      '14.3 Giám định bảo hiểm y tế, dữ liệu XML, xử lý xuất toán và quyết toán quỹ',
      '14.4 Mua sắm, đấu thầu thuốc, vật tư, thiết bị, hợp đồng và thanh toán nhà cung cấp',
      '14.5 Kế toán, hóa đơn điện tử, thuế, tài sản cố định và kiểm toán nội bộ',
      '14.6 Phân tích chi phí theo ca bệnh, hiệu quả khoa, phòng, bền vững tài chính và công khai tài chính',
    ]) {
      expect(norm(phase14), step).toContain(step);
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
      'Giai đoạn 14 không thêm nhóm tính năng mới ngoài P0, P1 và P2',
      'mẫu VNPT HIS hoạch định nguồn lực bệnh viện và báo cáo thống kê theo mô hình cơ sở, Viettel HIS tài chính và viện phí, FPT eHospital bảo hiểm xã hội và bảo hiểm y tế cho nhà quản lý, Epic chuỗi doanh thu trên cùng hồ sơ người bệnh',
      'mẫu Epic phân tích dữ liệu quanh hồ sơ bệnh án điện tử và chuỗi doanh thu, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital báo cáo cho nhà quản lý',
      'không phải cam kết ngày tháng',
      'không hứa ngày giảm xuất toán bảo hiểm y tế, ngày cân đối thu chi, ngày đạt mức tự chủ tài chính nào hay ngày tiết kiệm chi phí mua sắm nào khi chưa có cơ sở vận hành thật nghiệm thu',
      'không dùng giai đoạn 14 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0',
      'Cổng vào giai đoạn 14 (điều kiện bắt đầu, thiếu một mục là chưa mở tài chính bệnh viện, chuỗi doanh thu và giám định bảo hiểm y tế)',
      'Điều kiện thoát giai đoạn: quản trị giá dịch vụ, danh mục thu, dự toán và tự chủ tài chính, chuỗi doanh thu viện phí, tạm ứng, thu tiền, hoàn tiền và công nợ người bệnh, giám định bảo hiểm y tế, dữ liệu XML, xử lý xuất toán và quyết toán quỹ, mua sắm, đấu thầu thuốc, vật tư, thiết bị, hợp đồng và thanh toán nhà cung cấp, kế toán, hóa đơn điện tử, thuế, tài sản cố định và kiểm toán nội bộ, phân tích chi phí theo ca bệnh, hiệu quả khoa, phòng, bền vững tài chính và công khai tài chính đều đã dùng thật tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase14), needle).toContain(needle);
    }
    for (const needle of [
      'Đồng bộ dot-3211 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính cho tài chính bệnh viện giai đoạn 14',
      'không bán một bảng cân đối đẹp đứng một mình',
      'bán năng lực tài chính khép kín từ giá dịch vụ, viện phí, giám định bảo hiểm y tế, mua sắm, kế toán đến chi phí theo ca bệnh dựa trên chứng từ và đối chiếu thật đã nghiệm thu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 14 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      'giá hết hiệu lực không áp cho lượt khám mới và đổi giá không sửa ngược chứng từ đã phát sinh',
      'đối soát cuối ngày giữa tiền mặt, chuyển khoản, mã QR và báo cáo viện phí khớp từng khoản, khoản lệch có biên bản xử lý chứ không bù trừ lặng lẽ',
      'miễn giảm viện phí có quyết định phê duyệt chứ không giảm tại quầy',
      'tỷ lệ xuất toán công bố kèm mẫu số là tổng chi phí đề nghị thanh toán cùng kỳ, chưa đối chiếu được quyết toán quỹ thì ghi chưa quyết toán chứ không ghi đã thu',
      'thanh toán không vượt giá hợp đồng và khối lượng đã nghiệm thu',
      'sửa bút toán kỳ đã khóa phải qua điều chỉnh có phê duyệt chứ không sửa lặng lẽ',
      'chưa đo được hiệu quả thì ghi chưa đo, không suy từ một kỳ thuận lợi',
      'Cổng vào giai đoạn 14',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở tài chính bệnh viện, chuỗi doanh thu và giám định bảo hiểm y tế',
      'Cổng ra giai đoạn 14',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 14', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai giảm xuất toán, cân đối thu chi, mức tự chủ tài chính hay tiết kiệm mua sắm chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành năng lực tài chính, không khai residual chưa đóng thành tính năng đã có',
      'Luật Khám bệnh, chữa bệnh 15/2023/QH15 về nguồn tài chính và tự chủ tài chính của cơ sở khám bệnh, chữa bệnh, Nghị định 60/2021/NĐ-CP về cơ chế tự chủ tài chính của đơn vị sự nghiệp công lập trong lĩnh vực y tế - dân số và pháp luật về giá còn hiệu lực',
      'Quyết định 130/QĐ-BYT ngày 18/01/2023 quy định chuẩn và định dạng dữ liệu đầu ra XML phục vụ quản lý, giám định, thanh toán chi phí khám bệnh, chữa bệnh, cùng văn bản sửa đổi, bổ sung còn hiệu lực tại thời điểm gửi',
      'Luật Đấu thầu 22/2023/QH15 về mua sắm tập trung, đàm phán giá và lựa chọn nhà thầu cung cấp thuốc, hóa chất, vật tư xét nghiệm, thiết bị y tế, Nghị định 24/2024/NĐ-CP quy định chi tiết thi hành theo văn bản còn hiệu lực',
      'Luật Kế toán 88/2015/QH13 về chứng từ, sổ kế toán, báo cáo tài chính và lưu trữ chứng từ, pháp luật về hóa đơn điện tử, quản lý thuế và quản lý, sử dụng tài sản công còn hiệu lực tại thời điểm triển khai',
      'không khai báo cáo tài chính hay chỉ số chi phí chưa đối chiếu thành năng lực đã chứng minh',
    ]) {
      expect(norm(phase14) + ' ' + norm(doc), needle).toContain(needle);
    }
    for (const needle of [
      'Giá dịch vụ và tự chủ tài chính',
      'Giám định và thanh toán bảo hiểm y tế',
      'Mua sắm, đấu thầu thuốc, vật tư, thiết bị',
      'Chi phí theo ca bệnh và công khai tài chính',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng tuyên bố quản trị giá qua hệ thống khi giá không rõ căn cứ vẫn thu tiền, đổi giá sửa ngược chứng từ cũ, dự toán không đối chiếu được thực hiện, hoặc dữ liệu giá còn dòng ZZFAKE',
      'dừng tuyên bố chuỗi doanh thu qua hệ thống khi đối soát cuối ngày còn lệch chưa giải trình, hoàn tiền không có chứng từ gốc, miễn giảm không có phê duyệt, hoặc dữ liệu viện phí còn dòng ZZFAKE',
      'dừng tuyên bố giám định qua hệ thống khi hồ sơ gửi không ký số hoặc sai chuẩn XML, xuất toán không rõ nguyên nhân vẫn ghi đã thu, quyết toán quỹ chưa đối chiếu, hoặc dữ liệu giám định còn dòng ZZFAKE',
      'dừng tuyên bố mua sắm qua hệ thống khi thanh toán trước nghiệm thu, mua ngoài kênh tập trung không có căn cứ, giá thanh toán vượt hợp đồng, hoặc dữ liệu mua sắm còn dòng ZZFAKE',
      'dừng tuyên bố kế toán qua hệ thống khi bút toán không có chứng từ gốc, kỳ đã khóa bị sửa lặng lẽ, hóa đơn lệch báo cáo viện phí chưa giải trình, hoặc dữ liệu kế toán còn dòng ZZFAKE',
      'dừng mở rộng tài chính bệnh viện khi chỉ số chi phí không rõ định nghĩa và mẫu số, dự báo không ghi giả định, công khai tài chính sai phạm vi quy định, hoặc quyền truy cập dữ liệu tài chính chưa thu hồi của người đã hết vai trò',
      'Giai đoạn 14 không tạo quyền tuyên bố mới',
      'hồ sơ XML qua tiếp nhận không thành cam kết quỹ bảo hiểm y tế thanh toán đủ',
    ]) {
      expect(norm(phase14), needle).toContain(needle);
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
      'đã giảm xuất toán bảo hiểm y tế tại bệnh viện khách hàng',
      'đã cân đối thu chi tại bệnh viện khách hàng',
      'đã đạt mức tự chủ tài chính đã chứng minh',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 14',
      'tự chủ tài chính',
      'chuỗi doanh thu viện phí',
      'giám định bảo hiểm y tế',
      'xuất toán',
      'mua sắm tập trung',
      'hóa đơn điện tử',
      'chi phí theo ca bệnh',
      'nghiệm thu',
      'Phê duyệt đồng bộ dot-3211',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
