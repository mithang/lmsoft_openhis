import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round29-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 29 nghiên cứu quản trị phiên bản hạng mục tiêu chí web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và khác biệt với hai mươi tám vòng trước', () => {
    expect(doc).toContain('`eeaa9f809`');
    expect(doc).toContain('`dot-mrqc-r29-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 29 không lặp lại hai mươi tám chủ đề đó');
    expect(doc).toContain('vòng 5 trả lời câu hỏi quản trị ở mức nguyên tắc');
  });

  it('neo hiện trạng: sửa tại chỗ, xóa thật, chưa ảnh chụp, chưa phê duyệt', () => {
    for (const s of [
      '`a.Code=b.ScoreCode`',
      '`czlx` nhận hai giá trị `insert` hoặc `update`',
      'Xóa hạng mục là xóa thật qua `DELETE ?id=` gọi `deleteQcItem`',
      'chưa có ảnh chụp nội dung tiêu chí tại thời điểm chấm',
      'Chưa có quy trình phê duyệt thay đổi',
      'Chưa có quy tắc chọn phiên bản theo thời gian',
      'danh mục sống sửa tại chỗ và xóa thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS: phiên bản, hiệu lực công bố trước, tóm tắt thay đổi, bản cũ tra được', () => {
    for (const s of [
      'OPCS-4.11 được phê duyệt ngày 29/10/2025',
      'ngày triển khai và ngày tuân thủ đầy đủ đều là 01/04/2026',
      'OPCS-4.10 dùng từ 01/04/2023 đến 31/03/2026 rồi bị thay thế',
      'ngày hiệu lực biết trước và tách khỏi ngày phê duyệt, ngày công bố',
      'mỗi phiên bản đi kèm bản tóm tắt thay đổi đếm được theo loại',
      'phiên bản bị thay thế vẫn còn hồ sơ công khai',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('FHIR: phiên bản nghiệp vụ, vòng đời, khoảng hiệu lực, quy tắc tăng phiên bản', () => {
    for (const s of [
      'mã phiên bản nghiệp vụ do tác giả quản lý',
      'trạng thái vòng đời gồm nháp, đang dùng, đã nghỉ',
      'khoảng hiệu lực là thời gian nội dung được hoặc dự kiến được dùng thật',
      'sai lệch về ngữ nghĩa thì tối thiểu phải đổi phiên bản',
      'dòng điểm đã chấm phải trỏ tới đúng phiên bản đã áp',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: dấu vết mạnh, phiên bản tiêu chí chưa xác minh', () => {
    for (const s of [
      'Epic tách ba lớp gồm nhật ký truy cập',
      'Oracle Health tách kiểm toán quyền riêng tư truy cập',
      'MEDITECH có báo cáo kiểm toán và truy vết nhưng độ chi tiết phụ thuộc thế hệ nền tảng',
      'bảng điều khiển giám sát chất lượng lâm sàng mới',
      'không suy diễn tính năng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, Viettel, FPT chưa công bố quản trị phiên bản hạng mục', () => {
    for (const s of [
      'Viettel HIS quản lý toàn diện nội và ngoại trú',
      'FPT.eHospital 2.0 tuân thủ tiêu chuẩn Bộ Y tế',
      'VNPT HIS mở rộng đa chi nhánh',
      'chưa công bố cơ chế phiên bản hạng mục chấm điểm',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: TT19, QĐ6858 phiên bản 2.0, chưa xác minh gốc, không bịa điều', () => {
    for (const s of [
      'Thông tư số 19/2013/TT-BYT ngày 12/7/2013',
      'hội đồng quản lý chất lượng do giám đốc bệnh viện làm chủ tịch',
      'Quyết định số 6858/QĐ-BYT ngày 18/11/2016',
      'phiên bản 2.0 gồm 83 tiêu chí',
      'chưa xác minh gốc từng điều',
      'không trích số điều nào',
      'tránh bịa số điều',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: đóng băng điểm, không sửa tại chỗ, mã không tái sử dụng', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Điểm đã chấm là sự kiện lịch sử đóng băng',
      'Hạng mục không sửa tại chỗ, chỉ sinh phiên bản mới',
      'Mã hạng mục không tái sử dụng',
      'Hiệu lực theo thời gian hai chiều',
      'Không sửa hồi tố điểm, sửa sai bằng bút toán điều chỉnh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('phê duyệt tách vai, mô phỏng bóng, đứt gãy chuỗi, truy vết hai chiều', () => {
    for (const s of [
      'Phân loại thay đổi ba mức theo mẫu FHIR',
      'người đề xuất không tự phê duyệt',
      'Mô phỏng tác động trước phê duyệt, không chấm lại thật',
      'Đứt gãy chuỗi đo lường phải hiện rõ',
      'Thay đổi khẩn cấp vẫn có phiên bản',
      'Truy vết hai chiều đầy đủ',
      'Di trú dữ liệu hiện hữu thành phiên bản nền',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Sổ phiên bản bộ tiêu chí',
      'Ảnh chụp tiêu chí gắn dòng điểm',
      'Ngừng áp dụng thay xóa thật, cấm tái sử dụng mã',
      'Chọn phiên bản theo mốc hồ sơ',
      'Mô phỏng tác động chấm bóng',
      'Báo cáo xu hướng có dấu đứt gãy phiên bản',
      'Xuất gói truy vết phiên bản',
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
    for (const s of ['[A1]', '[A3]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain(
      'quản trị phiên bản hạng mục và tiêu chí chấm điểm chất lượng hồ sơ',
    );
    expect(doc.length).toBeGreaterThan(9000);
  });
});
