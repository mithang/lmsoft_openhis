import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round51-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 51 nghiên cứu chất lượng hồ sơ phục hồi chức năng web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-50', () => {
    expect(doc).toContain('`3eee1fd4b`');
    expect(doc).toContain('`dot-mrqc-r51-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ phục hồi chức năng như một đối tượng chất lượng độc lập',
    );
    expect(doc).toContain('không đo bằng số buổi đã thanh toán');
  });

  it('neo hiện trạng: chưa mục tiêu, chưa thang điểm, chưa giai đoạn, chưa dụng cụ, chưa kết cục', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ phục hồi chức năng',
      'chưa có kiểm tra đánh giá chức năng ban đầu',
      'chưa có kiểm tra mục tiêu chức năng đo được',
      'chưa có kiểm tra thang điểm chuẩn',
      'chưa có kiểm tra kế hoạch theo giai đoạn',
      'chưa có kiểm tra từng buổi can thiệp đối soát kế hoạch',
      'chưa có kiểm tra dụng cụ hỗ trợ truy xuất được',
      'chưa có kiểm tra kết cục xuất viện',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: đợt điều trị và kế hoạch là đơn vị hồ sơ', () => {
    for (const s of [
      'Epic công bố phân hệ Rehab',
      'theo dõi ngưỡng trị liệu và giám sát tiến triển của người bệnh',
      'Oracle Health Inpatient Physical Rehabilitation',
      'phiếu đánh giá người bệnh cơ sở phục hồi nội trú',
      'MEDITECH công bố Expanse Outpatient Therapy với khung Episode of Care',
      'Plan of Care tự giám sát tần suất, thời lượng',
      'Bệnh viện Phục hồi chức năng Quốc gia Ireland',
      'dịch vụ chân tay giả, dụng cụ chỉnh hình',
      'không chấm rời từng phiếu buổi tập',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NICE, NHS, ICF và WHO: mục tiêu đo được, thang lúc vào và ra, dụng cụ đi kèm dịch vụ', () => {
    for (const s of [
      'Hướng dẫn NICE về phục hồi chức năng sau đột quỵ ở người lớn, mã NG236',
      'rà soát mục tiêu phục hồi theo khoảng định kỳ',
      'chỉ số Barthel đánh giá độc lập chức năng',
      'thu thập lúc bắt đầu can thiệp và lúc xuất viện',
      'kế hoạch chăm sóc thiếu mục tiêu dài hạn đo được',
      'thang đạt mục tiêu là cách viết mục tiêu khách quan cho phép cá nhân hóa',
      'chuẩn toàn cầu về chân tay giả và dụng cụ chỉnh hình',
      'một can thiệp lâm sàng có đánh giá, mục tiêu, thử vừa, huấn luyện và đánh giá lại',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: mẫu bệnh án phục hồi, quy trình kỹ thuật, chưa xác minh gốc', () => {
    for (const s of [
      'ba mẫu bệnh án phục hồi chức năng gồm MS 27/BV1',
      'MS 28/BV1 bệnh án phục hồi chức năng nhi',
      'MS 29/BV1 bệnh án ngoại trú phục hồi chức năng',
      'Quyết định số 54/QĐ-BYT ngày 06 tháng 01 năm 2014',
      'chưa xác minh gốc từng điều của Thông tư 32/2023/TT-BYT',
      'chưa xác minh gốc từng điều của Quyết định 54/QĐ-BYT',
      'chế độ cấp, sửa chữa và thay thế chân tay giả, dụng cụ chỉnh hình, xe lăn và máy trợ thính',
      'Không trình bày mẫu biểu, quy trình kỹ thuật, chế độ dụng cụ hay điều kiện thanh toán nào như quy định pháp luật đã xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT có HIS và bệnh án điện tử, chưa chi tiết chất lượng phục hồi', () => {
    for (const s of [
      'Bệnh viện Phục hồi chức năng tỉnh Sơn La dùng phần mềm VNPT-HIS',
      'nội dung bệnh án đáp ứng quy định tại Chương X Thông tư 32/2023/TT-BYT',
      'bệnh án điện tử Viettel tại một bệnh viện đa khoa',
      'FPT trình bày giải pháp quản lý tổng thể bệnh viện FPT.eHospital',
      'chưa công bố chi tiết kiểm soát chất lượng hồ sơ phục hồi chức năng',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: đợt là đơn vị chấm, mục tiêu đo được, cùng thang, dụng cụ truy xuất, kết cục thật', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Đợt phục hồi chức năng là đơn vị chấm, không phải buổi tập',
      'Mục tiêu phải đo được và có ý nghĩa với người bệnh',
      'Cùng một thang, cùng điều kiện, đo ít nhất lúc vào và lúc ra',
      'Kế hoạch theo giai đoạn phải sống',
      'Dụng cụ hỗ trợ là can thiệp lâm sàng truy xuất được',
      'Kết cục xuất viện ghi mức chức năng thực đạt, không ghi cảm tính',
      'Hiệu quả phải hiệu chỉnh theo điểm xuất phát',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không chỉ định trị liệu',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra đợt phục hồi chức năng',
      'Đánh giá ban đầu và mục tiêu chức năng đo được',
      'Thang điểm chuẩn đo lặp lại',
      'Kế hoạch theo giai đoạn và rà soát đa chuyên khoa',
      'Từng buổi can thiệp đối soát kế hoạch',
      'Dụng cụ hỗ trợ truy xuất được',
      'Kết cục xuất viện và chương trình tại nhà',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
    expect(doc).toContain('P1');
    expect(doc).toContain('P2');
    expect(doc).toContain('#003087');
    expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[C1]', '[C4]', '[A6]', '[A7]', '[B8]', '[A9]', '[C12]', '[C14]', '[C18]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ phục hồi chức năng');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
