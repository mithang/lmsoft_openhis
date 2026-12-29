import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3108 đồng bộ planning kinh doanh dot-3102 trên nền V2.2
 * 4f1ae90da, chỉ cổng đầu tiên web-base-hosp. Quy trình sáu bước:
 * Planning (đối chiếu sổ pilot 99+1+0 và chốt GO/NO-GO dot-3106) →
 * Review (senior tự phê duyệt chi tiết giai đoạn 1) → Development
 * (chỉ tài liệu planning và khóa này, không sửa mã sản phẩm) →
 * Testing (khóa này: số pilot khớp sổ, đủ P0-1 đến P0-10 trong
 * giai đoạn 1, DOD đo được, rủi ro pháp lý Việt Nam từng bước,
 * cổng vào/ra, cấm bịa số liệu thị trường, tiếng Việt có dấu;
 * không đăng nhập, không gửi dữ liệu ghi, không dựng bản mới) →
 * Review (pilot không thay UAT, PASS* không nâng thành PASS sạch)
 * → Publishing (ghi nhận trên nhánh riêng chờ parent; không tự
 * hợp nhất, không tự đẩy, không sang cổng khác).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/planning-kinh-doanh-dot3102.md');
const tracker = read('docs/pilot100-tracker.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

const phase1Start = doc.indexOf('### Giai đoạn 1');
const phase2Start = doc.indexOf('### Giai đoạn 2');
const phase1 = phase1Start >= 0 && phase2Start > phase1Start
  ? doc.slice(phase1Start, phase2Start)
  : '';

describe('dot3108 đồng bộ pilot và chi tiết giai đoạn 1', () => {
  it('nền đồng bộ, phạm vi một cổng và tài liệu nền tồn tại thật', () => {
    for (const needle of [
      'Đồng bộ dot-3108',
      'Nền `V2.2` tại `4f1ae90da`',
      'nhánh `dot-3108-business-planning-phase`',
      'chỉ cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm',
      'tests/unit/dot3108-business-planning-phase.test.ts',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/pilot100-tracker.md',
      'docs/demo-gonogo-dot3106.md',
      'docs/decisions-vn-group34.md',
      'tests/unit/dot3108-business-planning-phase.test.ts',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
      expect(doc, rel).toContain(rel);
    }
  });

  it('số pilot 99+1+0 khớp sổ pilot, số cũ chỉ còn là lịch sử thay thế', () => {
    // Sổ pilot là nguồn số thật: 99 PASS + 1 PASS* (vòng 11) + 0 FAIL.
    expect(tracker).toContain('99+1+0 = 100');
    expect(tracker).toContain('99/100 vòng live PASS');
    expect(tracker).toContain('**0 vòng FAIL**');
    for (const needle of [
      '99+1+0 = 100',
      '99 vòng PASS sạch, 1 vòng PASS* và 0 vòng FAIL',
      '0 vòng chưa chạy trực tiếp (live)',
      'thay thế số cũ 97+1+2 tại nền trước',
      'Vòng PASS* là vòng 11',
      'bảng nhà cung cấp gốc `xt_mldz` vắng',
      'PASS* không phải PASS sạch',
      'vòng 61 PASS 8/8, vòng 100 PASS 68/68',
      'degrade không phải dữ liệu nội trú thật',
      'chưa đạt 100/100 dữ liệu thật',
      'không tuyên bố 100/100 dữ liệu thật',
      'Số pilot 99+1+0 không tự chứng minh dịch vụ thanh toán đang chạy',
      'không thay kiểm thử chấp nhận (UAT) với nhân viên thật ở giai đoạn 1',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    // Số cũ xuất hiện đúng một lần, trong câu thay thế lịch sử.
    expect(norm(doc).match(/97\+1\+2/g)).toHaveLength(1);
    expect(99 + 1 + 0).toBe(100);
  });

  it('giai đoạn 1 đủ sáu bước và toàn bộ tính năng P0', () => {
    expect(phase1).not.toBe('');
    for (const step of [
      '1.1 Khảo sát, chốt phạm vi và kịch bản UAT',
      '1.2 Cài đặt, bảo mật nền và sao lưu trước dữ liệu thật',
      '1.3 Nhập dữ liệu ban đầu và danh mục chuẩn có hiệu lực',
      '1.4 Tích hợp bảo hiểm y tế, chữ ký số và hóa đơn điện tử',
      '1.5 Tài liệu, đào tạo và hỗ trợ vận hành',
      '1.6 UAT, vận hành song song và cổng vận hành thật',
    ]) {
      expect(norm(phase1), step).toContain(step);
    }
    for (const code of [
      'P0-1', 'P0-2', 'P0-3', 'P0-4', 'P0-5',
      'P0-6', 'P0-7', 'P0-8', 'P0-9', 'P0-10',
    ]) {
      expect(phase1, code).toContain(code);
    }
    for (const needle of [
      'chỉ triển khai tại một cơ sở thí điểm',
      'tính năng P1 và P2 không nằm trong phạm vi hợp đồng giai đoạn 1',
      'không phải cam kết ngày tháng',
      'không hứa ngày vận hành thật khi bệnh viện chưa cung cấp dữ liệu thật, chứng thư số thật, hạ tầng và nhân sự UAT',
      'Cổng vào giai đoạn 1 (điều kiện bắt đầu, thiếu một mục là chưa bắt đầu trên dữ liệu thật)',
      'Điều kiện thoát giai đoạn: biên bản UAT đạt, dữ liệu giả ZZFAKE bằng 0, diễn tập phục hồi đạt, và bệnh viện ký nghiệm thu vận hành thật',
      'dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục',
    ]) {
      expect(norm(phase1), needle).toContain(needle);
    }
  });

  it('DOD giai đoạn 1 đo được bằng ngưỡng và biên bản', () => {
    for (const needle of [
      '100% luồng trong phạm vi có kịch bản UAT ký trước',
      'hoàn thành trong một buổi làm việc, không sửa mã nguồn tại chỗ, có nhật ký cài đặt',
      'hành động ngoài quyền bị chặn 100% trong bộ ca thử theo vai trò',
      '100% dòng lỗi khi nhập có lý do và vị trí dòng',
      'nhập lại cùng tệp không tạo bản ghi trùng',
      '0 mã danh mục không rõ nguồn',
      'số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành trước ngày vận hành thật',
      'Tệp XML bảo hiểm y tế mẫu qua kiểm tra cấu trúc',
      'lỗi giám định tra cứu được tới từng hồ sơ',
      'không sửa được sau ký mà không để lại dấu vết',
      'đối soát cuối ngày khớp 100% với báo cáo viện phí mẫu',
      'Mỗi vai trò có hướng dẫn riêng và đạt bài kiểm tra thực hành sau đào tạo',
      'không còn lỗi mức chặn, lỗi còn lại có kế hoạch xử lý được hai bên ký',
      'đối soát số liệu hằng ngày và chênh lệch được ghi lý do 100%',
      'Cổng vào giai đoạn 1',
      'Đủ 100% mục cổng vào có văn bản hoặc bằng chứng',
      'Cổng ra giai đoạn 1',
      'pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('rủi ro pháp lý Việt Nam gắn từng bước giai đoạn 1', () => {
    for (const needle of [
      'Luật Đấu thầu 22/2023/QH15',
      'Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69',
      'Thông tư 32/2023/TT-BYT',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP',
      'dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm',
      'Luật An toàn thông tin mạng 86/2015/QH13',
      'Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP',
      'tối thiểu cấp độ 3 theo quyết định đã ghi trong kho mã',
      'Luật Bảo hiểm y tế sửa đổi 51/2024/QH15 và Nghị định 188/2025/NĐ-CP',
      'Quyết định 130/QĐ-BYT và các văn bản sửa đổi về định dạng XML',
      'Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23 cùng Thông tư 13/2025/TT-BYT',
      'chỉ tích hợp nhà cung cấp dịch vụ chữ ký số được cấp phép',
      'Thông tư 33/2025/TT-BYT về thời hạn lưu trữ hồ sơ',
      'rà soát lại văn bản còn hiệu lực tại thời điểm ký nghiệm thu',
      'không phải tư vấn pháp lý thay cho rà soát văn bản còn hiệu lực khi ký hợp đồng thật',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    // Căn cứ pháp lý phải nằm trong chính bảng giai đoạn 1, không chỉ mục 7.
    for (const needle of [
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15',
      'Quyết định 130/QĐ-BYT',
      'Luật Giao dịch điện tử 20/2023/QH15',
      'Thông tư 33/2025/TT-BYT',
    ]) {
      expect(norm(phase1), needle).toContain(needle);
    }
  });

  it('điều kiện dừng và đầu vào bệnh viện nói thẳng, không hứa quá bằng chứng', () => {
    for (const needle of [
      'dừng khi chưa có chủ sở hữu nghiệp vụ hoặc phạm vi còn hứa tính năng ngoài P0',
      'dừng nạp dữ liệu thật khi chưa diễn tập phục hồi đạt',
      'dừng khi nguồn danh mục không rõ hoặc còn dòng ZZFAKE chưa dọn',
      'dừng hứa thanh toán bảo hiểm y tế thật khi chưa có chứng thư số thật',
      'dừng vận hành thật khi vai trò trọng yếu chưa có người đạt bài kiểm tra thực hành',
      'dừng vận hành thật và quay lui theo kế hoạch khi còn lỗi mức chặn, còn ZZFAKE',
      'tài khoản trình diễn phải bị vô hiệu hóa hoặc đổi mật khẩu khi bàn giao theo quyết định của bệnh viện',
      'bản trình diễn chỉ dùng chứng thư giả đánh dấu rõ',
      'không ghi đè số liệu để khớp báo cáo',
    ]) {
      expect(norm(phase1), needle).toContain(needle);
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
      'đã có chữ ký số thật',
      'đã kết nối bảo hiểm y tế thật',
      'cam kết ngày vận hành thật là',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
    expect(doc).not.toMatch(/[一-鿿]/);
    for (const needle of [
      'giai đoạn 1',
      'bệnh viện',
      'bảo hiểm y tế',
      'chữ ký số',
      'nghiệm thu',
      'tồn đọng',
      'Phê duyệt đồng bộ dot-3108',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });
});
