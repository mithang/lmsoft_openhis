import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3102 lập kế hoạch kinh doanh và tính năng còn thiếu để bán
 * được cho cổng quản trị bệnh viện, nền V2.2 599ccbdcf. Quy trình
 * sáu bước: Planning (nghiên cứu VNPT HIS, Viettel HIS, FPT
 * eHospital, Epic, Oracle Health, Bahmni/OpenMRS từ hồ sơ thiết kế
 * sẵn có) → Review (senior tự phê duyệt nhóm P0/P1/P2, tiêu chí đo
 * được, rủi ro pháp lý Việt Nam) → Development (chỉ tài liệu kế
 * hoạch và khóa này, không sửa mã sản phẩm) → Testing (khóa này:
 * cấu trúc, căn cứ pháp lý, số trang/tuyến đếm thật, cấm bịa số
 * liệu thị trường, tiếng Việt có dấu; không đăng nhập, không dựng
 * bản mới) → Review (khẳng định chưa có bằng chứng ghi là kế hoạch
 * hoặc tồn đọng) → Publishing (ghi nhận trên nhánh riêng chờ
 * parent; không tự hợp nhất, không tự đẩy, không sang cổng khác).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-dot3102.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const countFiles = (dir: string, name: string): number =>
  readdirSync(dir).reduce((total, entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return total + countFiles(path, name);
    return total + (entry === name ? 1 : 0);
  }, 0);

describe('dot3102 kế hoạch kinh doanh cổng quản trị bệnh viện', () => {
  it('nền, phạm vi và giới hạn trung thực rõ ràng', () => {
    for (const needle of [
      'Nền mã nguồn | Nhánh chính `V2.2` tại `599ccbdcf`',
      'Nhánh lập kế hoạch | `dot-3102-business-planning`',
      'Không bịa số liệu thị trường',
      'không nêu thị phần, doanh thu, số bệnh viện khách hàng hay giá bán',
      'Đây là tài liệu kế hoạch',
      'không phải bằng chứng đã triển khai thêm tính năng nào',
      'Trình diễn một cổng quản trị như thể đã là hệ thống bệnh viện trọn gói là tuyên bố sai',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('quy trình sáu bước và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      'không tự hợp nhất, không tự đẩy',
      'không chuyển sang cổng tiếp theo khi người dùng chưa đồng ý',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/ux-redesign-senior-approve.md',
      'docs/decisions-vn-group34.md',
      'docs/demo-gonogo-final-dot3099.md',
      'docs/demo-ready-2026-12-30.md',
      'docs/pilot100-tracker.md',
      'docs/demo-gonogo-dot3106.md',
      'tests/unit/dot3102-planning-kinh-doanh.test.ts',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
  });

  it('nghiên cứu đủ hệ thống tương tự Việt Nam và quốc tế', () => {
    for (const needle of [
      'VNPT HIS',
      'Viettel HIS',
      'FPT eHospital',
      'eHospital là sản phẩm của FPT',
      'Epic',
      'Oracle Health (Cerner)',
      'Bahmni và OpenMRS',
      'hàng đợi thông minh',
      'thanh toán viện phí trực tuyến',
      'tìm kiếm toàn cục',
      'Bệnh viện không mua “một cổng quản trị danh mục”',
      'quy trình khép kín từ tiếp nhận',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('hiện trạng khớp số đếm thật và tồn đọng nói thẳng', () => {
    // Số trang và tuyến trong tài liệu phải khớp cây mã hiện tại.
    expect(countFiles(join(appRoot, 'src', 'app'), 'page.tsx')).toBe(69);
    expect(countFiles(join(appRoot, 'src', 'app'), 'route.ts')).toBe(41);
    for (const needle of [
      'Cổng có 69 trang và 41 tuyến trung gian (BFF)',
      'Ma trận rà soát đạt 461/461 mục',
      '461 PASS, 0 PARTIAL, 77 mục đã được người dùng ký duyệt loại bỏ',
      'Con số 461/461 là số mục, không phải số vòng',
      '99+1+0 = 100',
      'thay thế số cũ 97+1+2',
      'chưa đạt 100/100 dữ liệu thật',
      'GO có điều kiện để trình diễn trực tiếp theo',
      'không phải GO vận hành thật tại bệnh viện',
      'Tên tổ chức mẫu còn ký tự Trung Quốc',
      'dữ liệu giả đánh dấu ZZFAKE',
      'số dòng ZZFAKE bằng 0',
      'không hứa tin đẩy tức thì cho khách hàng',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('tính năng còn thiếu đủ ba nhóm P0, P1, P2', () => {
    for (const code of [
      'P0-1', 'P0-2', 'P0-3', 'P0-4', 'P0-5',
      'P0-6', 'P0-7', 'P0-8', 'P0-9', 'P0-10',
      'P1-1', 'P1-2', 'P1-3', 'P1-4',
      'P1-5', 'P1-6', 'P1-7', 'P1-8',
      'P2-1', 'P2-2', 'P2-3', 'P2-4', 'P2-5',
    ]) {
      expect(doc, code).toContain(`| ${code} |`);
    }
    for (const needle of [
      'Nhóm P0 — bắt buộc trước hợp đồng triển khai đầu tiên',
      'Xuất dữ liệu giám định bảo hiểm y tế dạng XML',
      'Chữ ký số và xác nhận điện tử cho hồ sơ bệnh án điện tử',
      'Hóa đơn điện tử và thanh toán',
      'Sao lưu, phục hồi và giám sát vận hành',
      'Kiểm thử chấp nhận của người dùng (UAT) với nhân viên thật',
      'Đăng ký khám trực tuyến, ki-ốt lấy số và hàng đợi thông minh',
      'Không thay UAT bằng pilot nội bộ',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('lộ trình mười tám giai đoạn có điều kiện thoát, không hứa ngày', () => {
    // dot-3127 thêm giai đoạn 4 thương mại hóa nên số điều kiện thoát 4 → 5;
    // dot-3136 thêm giai đoạn 5 chuẩn hóa, chứng nhận, tăng trưởng nên 5 → 6;
    // dot-3142 thêm giai đoạn 6 vận hành trưởng thành, bền vững dài hạn nên 6 → 7;
    // dot-3150 thêm giai đoạn 7 kế thừa, phân khúc cơ sở nhỏ, thế hệ tiếp theo nên 7 → 8;
    // dot-3156 thêm giai đoạn 8 hệ sinh thái mở, liên thông chuẩn quốc tế, danh mục sản phẩm nên 8 → 9;
    // dot-3170 thêm giai đoạn 9 sức khỏe dân số, y tế dự phòng, chăm sóc theo giá trị nên 9 → 10;
    // dot-3178 thêm giai đoạn 10 chăm sóc tại nhà, bệnh viện ảo, liên tục chăm sóc ngoài cơ sở nên 10 → 11;
    // dot-3184 thêm giai đoạn 11 vận hành bệnh viện thông minh, trung tâm điều hành, bền vững nên 11 → 12;
    // dot-3198 thêm giai đoạn 12 chất lượng lâm sàng, an toàn người bệnh, kiểm định chất lượng nên 12 → 13;
    // dot-3204 thêm giai đoạn 13 đào tạo, nghiên cứu khoa học, chỉ đạo chuyên môn kỹ thuật nên 13 → 14;
    // dot-3211 thêm giai đoạn 14 tài chính bệnh viện, chuỗi doanh thu, giám định bảo hiểm y tế nên 14 → 15;
    // dot-3219 thêm giai đoạn 15 quản trị tổ chức, nhân lực y tế, quan hệ lao động nên 15 → 16;
    // dot-3237 thêm giai đoạn 16 y tế số, an toàn thông tin, bảo vệ dữ liệu nên 16 → 17;
    // dot-3239 thêm giai đoạn 17 quản trị rủi ro, tuân thủ, kiểm toán, đạo đức, minh bạch nên 17 → 18.
    for (const needle of [
      'Giai đoạn 0 — Từ trình diễn đến sẵn sàng thí điểm',
      'Giai đoạn 1 — Thí điểm một cơ sở và vận hành thật đầu tiên',
      'Giai đoạn 2 — Cạnh tranh và mở rộng',
      'Giai đoạn 3 — Sản phẩm trưởng thành',
      'Giai đoạn 4 — Thương mại hóa và vận hành bền vững',
      'Giai đoạn 5 — Chuẩn hóa sản phẩm, chứng nhận và tăng trưởng sau cơ sở đầu tiên',
      'Giai đoạn 6 — Vận hành trưởng thành, cải tiến liên tục và bền vững dài hạn',
      'Giai đoạn 7 — Kế thừa, phân khúc cơ sở nhỏ và thế hệ sản phẩm tiếp theo',
      'Giai đoạn 8 — Hệ sinh thái mở, liên thông chuẩn quốc tế và mở rộng danh mục sản phẩm có kiểm soát',
      'Giai đoạn 9 — Sức khỏe dân số, y tế dự phòng và chăm sóc theo giá trị gắn Sổ sức khỏe điện tử',
      'Giai đoạn 10 — Chăm sóc tại nhà, bệnh viện ảo và liên tục chăm sóc ngoài cơ sở',
      'Giai đoạn 11 — Vận hành bệnh viện thông minh, trung tâm điều hành và bền vững',
      'Giai đoạn 12 — Chất lượng lâm sàng, an toàn người bệnh, kiểm định chất lượng và trải nghiệm người bệnh',
      'Giai đoạn 13 — Đào tạo, nghiên cứu khoa học, chỉ đạo chuyên môn kỹ thuật và phát triển năng lực chuyên môn',
      'Giai đoạn 14 — Tài chính bệnh viện, chuỗi doanh thu, giám định bảo hiểm y tế và bền vững tài chính',
      'Giai đoạn 15 — Quản trị tổ chức, nhân lực y tế, quan hệ lao động và văn hóa bệnh viện',
      'Giai đoạn 16 — Y tế số, an toàn thông tin, bảo vệ dữ liệu và quản trị công nghệ bệnh viện',
      'Giai đoạn 17 — Quản trị rủi ro, tuân thủ, kiểm toán và đạo đức, minh bạch bệnh viện',
      'không phải cam kết ngày tháng',
      'Điều kiện thoát giai đoạn',
      'biên bản UAT đạt, dữ liệu giả ZZFAKE bằng 0',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    expect(norm(doc).match(/Điều kiện thoát giai đoạn/g)).toHaveLength(18);
  });

  it('tiêu chí hoàn thành đo được đủ hàng nghiệm thu', () => {
    for (const needle of [
      'Tiêu chí hoàn thành đo được (DOD)',
      'Các ngưỡng dưới đây là mục tiêu nội bộ để nghiệm thu, không phải số liệu thị trường',
      'Cài đặt từ máy trắng',
      'nhập lại cùng tệp không tạo bản ghi trùng',
      '0 mã không rõ nguồn',
      'Số dòng ZZFAKE bằng 0 trước ngày vận hành thật',
      '100% nội dung hiển thị có dấu đầy đủ',
      'Không còn lỗi mức chặn',
      'chưa đo',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam đủ căn cứ đã nghiên cứu', () => {
    for (const needle of [
      'Luật Khám bệnh, chữa bệnh 15/2023/QH15',
      'Thông tư 13/2025/TT-BYT',
      'Thông tư 32/2023/TT-BYT',
      'Thông tư 33/2025/TT-BYT',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15',
      'Nghị định 356/2025/NĐ-CP',
      'Luật Bảo hiểm y tế sửa đổi 51/2024/QH15',
      'Nghị định 188/2025/NĐ-CP',
      'Quyết định 130/QĐ-BYT',
      'Luật Giao dịch điện tử 20/2023/QH15',
      'Luật An toàn thông tin mạng 86/2015/QH13',
      'Luật An ninh mạng 24/2018/QH14',
      'Nghị định 53/2022/NĐ-CP',
      'Luật Đấu thầu 22/2023/QH15',
      'Bản quyền mã nguồn và thư viện',
      'rà soát lại văn bản còn hiệu lực tại thời điểm ký hợp đồng',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('mô hình kinh doanh định tính, điều cấm chào hàng rõ', () => {
    for (const needle of [
      'không nêu giá, không nêu quy mô thị trường và không dự báo doanh thu',
      'Bán theo dự án triển khai tại cơ sở',
      'Thuê bao kèm vận hành',
      'Thí điểm có giới hạn',
      'không khai thị phần hay khách hàng không có thật',
      'không trình diễn dữ liệu giả như dữ liệu thật',
      'không hứa tính năng P1/P2 trong phạm vi hợp đồng P0',
      'ĐÃ PHÊ DUYỆT, dùng để xếp ưu tiên, chưa phải cam kết bán hàng',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('không bịa số liệu, không CJK, tiếng Việt có dấu đầy đủ', () => {
    // Cấm mẫu số liệu thị trường bịa: phần trăm thị phần, doanh thu
    // kèm con số, số bệnh viện khách hàng kèm con số.
    expect(doc).not.toMatch(/\d+\s*%\s*thị phần/);
    expect(doc).not.toMatch(/doanh thu\s+(đạt|khoảng|hơn)?\s*\d/);
    expect(doc).not.toMatch(/\d+\s*bệnh viện (khách hàng|đang dùng|đã triển khai)/);
    expect(doc).not.toMatch(/giá bán\s+(là|khoảng|chỉ)?\s*\d/);
    for (const banned of [
      'đã vận hành thật tại bệnh viện khách hàng',
      'dữ liệu giả là dữ liệu thật',
      'đã có chữ ký số thật',
      'đã kết nối bảo hiểm y tế thật',
      'pilot đạt 100/100',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'kế hoạch',
      'bệnh viện',
      'bảo hiểm y tế',
      'kiểm thử',
      'phê duyệt',
      'tồn đọng',
    ]) {
      expect(doc, needle).toContain(needle);
    }
    // Mọi tiêu đề mục cấp hai đều chứa chữ có dấu.
    const headings = doc.match(/^## .+$/gm) ?? [];
    expect(headings.length).toBeGreaterThanOrEqual(9);
    for (const heading of headings) {
      expect(heading, heading).toMatch(
        /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i,
      );
    }
  });
});
