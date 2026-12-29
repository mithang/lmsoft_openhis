import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3114 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * d5aba8605, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0, residual dot-3111 và mẫu
 * VNPT HIS, Viettel HIS, FPT eHospital) → Review (senior tự phê
 * duyệt chi tiết giai đoạn 2) → Development (chỉ tài liệu planning
 * và khóa này, không sửa mã sản phẩm) → Testing (khóa này: số
 * pilot khớp sổ, đủ P1-1 đến P1-8 trong giai đoạn 2, DOD đo được,
 * rủi ro pháp lý Việt Nam từng bước, cổng vào/ra, cấm bịa số liệu
 * thị trường, tiếng Việt có dấu; không đăng nhập, không gửi dữ
 * liệu ghi, không dựng bản mới) → Review (pilot không thay UAT,
 * PASS* không nâng thành PASS sạch, degrade không thành dữ liệu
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
const residual = read('docs/pilot-residual-production-dot3111.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase2Start = doc.indexOf('### Giai đoạn 2');
const phase3Start = doc.indexOf('### Giai đoạn 3');
const phase2 = phase2Start >= 0 && phase3Start > phase2Start
  ? doc.slice(phase2Start, phase3Start)
  : '';

describe('dot3114 đồng bộ pilot và chi tiết giai đoạn 2', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3114',
      'Nền `V2.2` tại `d5aba8605`',
      'nhánh `dot-3114-business-planning-phase2`',
      'chỉ tài liệu và khóa kiểm thử dot3114 của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý',
      'tests/unit/dot3114-business-planning-phase2.test.ts',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/pilot-residual-production-dot3111.md',
      'docs/decisions-vn-group34.md',
      'tests/unit/dot3114-business-planning-phase2.test.ts',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
  });

  it('số pilot 99+1+0 khớp sổ và residual, không mở khóa tuyên bố', () => {
    expect(tracker).toContain('99+1+0 = 100');
    expect(residual).toContain('99+1+0 = 100');
    expect(residual).toContain('PASS* không phải PASS sạch');
    for (const needle of [
      'sổ pilot hiện hành vẫn là 99+1+0 = 100',
      '99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc `xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp',
      'Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai đoạn 2, không thay biên bản UAT giai đoạn 1',
      'không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng',
      'không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành',
      'vòng 11 còn PASS*, đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend',
      'Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng ở bước 2.5 và 2.6',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase2), needle).toContain(needle);
    }
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 2 đủ sáu bước, toàn bộ P1 và ánh xạ hệ thống tương tự', () => {
    expect(phase2).not.toBe('');
    for (const step of [
      '2.1 Đăng ký khám trực tuyến, ki-ốt và hàng đợi thông minh',
      '2.2 Ứng dụng cho người bệnh',
      '2.3 Tích hợp xét nghiệm, chẩn đoán hình ảnh và lưu trữ ảnh y tế',
      '2.4 Quản lý dược và vật tư sâu',
      '2.5 Báo cáo quản trị, bảng điều hành và thông báo thời gian thực',
      '2.6 Đa cơ sở, giao diện lập trình ứng dụng mở và nhân bản cơ sở thứ hai',
    ]) {
      expect(norm(phase2), step).toContain(step);
    }
    for (const code of [
      'P1-1', 'P1-2', 'P1-3', 'P1-4',
      'P1-5', 'P1-6', 'P1-7', 'P1-8',
    ]) {
      expect(phase2, code).toContain(code);
    }
    for (const needle of [
      'chỉ bắt đầu sau khi giai đoạn 1 thoát thật tại cơ sở thí điểm đầu tiên',
      'tính năng P2 không nằm trong phạm vi hợp đồng giai đoạn 2',
      'giá trị cạnh tranh so với VNPT HIS, Viettel HIS và FPT eHospital',
      'mẫu FPT eHospital đăng ký qua ứng dụng hoặc ki-ốt và hàng đợi thông minh',
      'Viettel HIS tự đăng ký khám và tra cứu tại ki-ốt',
      'mẫu VNPT HIS kết nối xét nghiệm và chẩn đoán hình ảnh',
      'mẫu Viettel HIS quản lý dược, vật tư và bảo hiểm y tế chặt',
      'mẫu VNPT HIS nhiều mô hình cơ sở',
      'không phải cam kết ngày tháng',
      'không hứa ngày mở tính năng P1 khi cơ sở thí điểm chưa vận hành thật',
      'Cổng vào giai đoạn 2 (điều kiện bắt đầu, thiếu một mục là chưa bắt đầu trên dữ liệu thật)',
      'đủ bốn điều kiện thoát giai đoạn 1 (biên bản UAT đạt, số dòng ZZFAKE bằng 0, diễn tập phục hồi đạt, bệnh viện ký nghiệm thu vận hành thật)',
      'Điều kiện thoát giai đoạn: cơ sở thứ hai triển khai bằng gói cài đặt và tài liệu chuẩn, không cần sửa mã riêng cho từng khách hàng',
      'toàn bộ P1-1 đến P1-8 đã nghiệm thu tại ít nhất một cơ sở vận hành thật',
    ]) {
      expect(norm(phase2), needle).toContain(needle);
    }
    // Nguồn công khai định tính ở mục 2.1, không số liệu thị trường.
    for (const needle of [
      'Đồng bộ dot-3114 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính',
      'FPT eHospital công bố đăng ký khám qua ứng dụng hoặc ki-ốt, hàng đợi thông minh, thanh toán viện phí trực tuyến, chữ ký số và bệnh án điện tử',
      'Viettel HIS công bố quản lý hàng đợi, tự đăng ký khám và tra cứu tại ki-ốt cùng nghiệp vụ bảo hiểm y tế',
      'VNPT HIS công bố kết nối xét nghiệm và chẩn đoán hình ảnh, báo cáo thống kê, chữ ký số và bệnh án điện tử',
      'không nêu thị phần, giá hay số khách hàng của hãng nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 2 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      '100% ca đăng ký trực tuyến, ki-ốt và tại quầy dùng chung một hàng đợi và một số thứ tự, không trùng số',
      'màn hình gọi số không hiện thông tin sức khỏe nhạy cảm ngoài số thứ tự và phòng khám',
      'Người bệnh chỉ xem được hồ sơ của chính mình trong 100% ca thử phân quyền',
      'ca thử truy cập hồ sơ người khác phải bị chặn và ghi nhật ký',
      'thanh toán trực tuyến đối soát khớp 100% với báo cáo viện phí mẫu',
      '100% chỉ định cận lâm sàng trong bộ ca thử có mã truy vết từ chỉ định đến kết quả',
      'kết quả trả về đúng người bệnh và đúng lần khám',
      'ảnh y tế mở được từ đúng ngữ cảnh hồ sơ và truy xuất được sau phục hồi sao lưu',
      'Tồn kho theo lô và hạn dùng đối chiếu khớp 100% với kiểm kê mẫu',
      'lỗi liên thông tra cứu được tới từng dòng',
      'đối chiếu khớp 100% với báo cáo nguồn trong kỳ mẫu đã ký',
      'hub có xác thực phía backend, ca thử danh tính giả bị từ chối',
      'tin đánh dấu ZZFAKE đẩy tới trình duyệt tài khoản trình diễn mà không cần tải lại trang',
      'chưa đủ hai bằng chứng đó thì P1-8 ghi chưa đạt, không hứa tin đẩy tức thì',
      'không sửa mã riêng cho từng khách hàng',
      'không rò sang cơ sở khác trong 100% ca thử phân tách dữ liệu',
      'ca thử khóa sai bị chặn 100%',
      'Cổng vào giai đoạn 2',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa bắt đầu giai đoạn 2 trên dữ liệu thật',
      'Cổng ra giai đoạn 2',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 2', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15: không khai tính năng P2 như đã có, không khai số pilot 99+1+0 thành nghiệm thu vận hành thật',
      'Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 32/2023/TT-BYT',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP',
      'dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm',
      'Luật Bảo hiểm y tế sửa đổi 51/2024/QH15 và Nghị định 188/2025/NĐ-CP',
      'Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23 cùng Thông tư 13/2025/TT-BYT',
      'bản hiển thị cho người bệnh không thay hồ sơ bệnh án điện tử đã ký',
      'Thông tư 33/2025/TT-BYT về thời hạn lưu trữ hồ sơ',
      'Quyết định 130/QĐ-BYT và các văn bản sửa đổi về định dạng XML',
      'quy định quản lý dược và liên thông dữ liệu dược phải rà soát văn bản còn hiệu lực tại thời điểm triển khai',
      'chỉ nạp danh mục thuốc từ nguồn chính thức do bệnh viện hoặc cơ quan quản lý cung cấp, không tự chế danh mục',
      'Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP',
      'hub thông báo không xác thực cho phép tự khai người dùng và tổ chức, phải đóng phía backend trước vận hành thật',
      'tối thiểu cấp độ 3 theo quyết định đã ghi trong kho mã',
      'bản quyền mã nguồn và thư viện phải kiểm kê lại trước khi nhân bản thương mại',
    ]) {
      expect(norm(phase2), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng mở kênh trực tuyến khi hàng đợi trực tuyến và tại quầy còn tách rời hoặc số thứ tự còn trùng',
      'dừng mở ứng dụng khi còn ca thử xem được hồ sơ người khác hoặc đối soát thanh toán chưa khớp',
      'dừng nghiệm thu khi còn kết quả trả sai người bệnh, mất chỉ định khi mất kết nối hoặc ảnh không truy xuất được sau phục hồi',
      'dừng mở quản lý dược sâu khi tồn đầu kỳ chưa đối chiếu khớp hoặc nguồn danh mục thuốc không rõ',
      'dừng hứa thông báo thời gian thực khi hub chưa có xác thực hoặc chưa chứng minh trực tiếp trên bản hiện hành',
      'dừng mở báo cáo khi số liệu bảng điều hành chưa đối chiếu khớp nguồn',
      'dừng nhân bản khi còn sửa mã riêng cho cơ sở thứ hai, còn rò cấu hình hoặc dữ liệu giữa các cơ sở',
      'không trình diễn tính năng P1 bằng dữ liệu giả như dữ liệu thật',
      'Mỗi tính năng P1 phải có bệnh viện dùng thật làm bằng chứng nghiệm thu tại cơ sở thí điểm trước khi chào cho cơ sở thứ hai',
    ]) {
      expect(norm(phase2), needle).toContain(needle);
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
      'đã có ứng dụng người bệnh thật',
      'đã kết nối cận lâm sàng thật',
      'cam kết ngày mở tính năng P1 là',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 2',
      'hàng đợi thông minh',
      'Ứng dụng cho người bệnh',
      'bảo hiểm y tế',
      'nghiệm thu',
      'tồn đọng',
      'Phê duyệt đồng bộ dot-3114',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
