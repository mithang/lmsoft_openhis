import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round14-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 14 nghiên cứu không giấy, lưu trữ dài hạn, giữ pháp lý và hủy hồ sơ web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1 tới vòng 13', () => {
    expect(doc).toContain('`bfe630cc7`');
    expect(doc).toContain('`dot-mrqc-r14-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 14 không lặp lại mười ba chủ đề đó');
  });

  it('đặt vấn đề: bản gốc pháp lý, đọc lại được, hủy sớm, giữ vô hạn, hủy không toàn bộ', () => {
    for (const s of [
      'Không rõ bản nào là bản gốc pháp lý khi còn cả giấy lẫn điện tử',
      'Lưu trữ dài hạn nhưng không đọc lại được',
      'Hủy sớm, hủy nhầm hoặc hủy khi đang có tranh chấp',
      'Giữ vô hạn mọi thứ vì sợ hủy',
      'Hủy không toàn bộ và không có bằng chứng',
      'mỗi hồ sơ có một bản gốc pháp lý duy nhất được chỉ định',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS: thời hạn tối thiểu, xét duyệt trước hủy, dấu vết siêu dữ liệu, chứng nhận hủy 20 năm', () => {
    for (const s of [
      'NHS England',
      'thời hạn ghi trong biểu là thời hạn tối thiểu',
      'nếu hồ sơ được dùng lại trong thời gian lưu trữ thì thời hạn tính lại',
      'dấu vết siêu dữ liệu (metadata stub)',
      'chứng nhận hủy hoặc dấu vết siêu dữ liệu hủy được giữ 20 năm',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: kho lưu trữ có quản trị, giữ pháp lý từng hồ sơ, chưa xác minh gốc', () => {
    for (const s of [
      'Epic',
      'Oracle Health (Cerner)',
      'MEDITECH',
      'giữ pháp lý vì kiện tụng phải đình chỉ việc hủy ở mức từng hồ sơ',
      'TrakCare',
      'Chưa xác minh gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, FPT, Viettel ghi rõ giới hạn bằng chứng', () => {
    for (const s of [
      'VNPT EMR',
      'FPT.EMR',
      'Viettel EMR',
      'Chưa thấy bằng chứng công khai kiểm chứng được',
      'Thông tư 46/2018/TT-BYT đã hết hiệu lực',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: TT33/2025 nhóm 10/20/30 năm, Luật Lưu trữ 2024, TT13/2025, NĐ13/2023', () => {
    for (const s of [
      'Thông tư 33/2025/TT-BYT',
      'hồ sơ bệnh án nội trú, ngoại trú 10 năm',
      'hồ sơ bệnh án tử vong 30 năm',
      'hồ sơ giải quyết sự cố y khoa lưu vĩnh viễn',
      'Luật Lưu trữ năm 2024',
      'phải hủy toàn bộ và không thể khôi phục',
      'Thông tư 13/2025/TT-BYT',
      'Nghị định 13/2023/NĐ-CP',
      'yêu cầu xóa của người bệnh không vượt qua nghĩa vụ lưu trữ hồ sơ bệnh án',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 bản gốc, biểu thời hạn, cờ giữ pháp lý, hàng đợi xét duyệt hủy đo được', () => {
    for (const s of [
      'Sổ đăng ký bản gốc pháp lý và ngoại lệ giấy',
      'Biểu thời hạn lưu trữ theo nhóm hồ sơ và ngày hết hạn tự động',
      'Cờ giữ pháp lý (legal hold) ở mức từng hồ sơ',
      'Hàng đợi xét duyệt hủy, không tự động xóa khi hết hạn',
      '100% hồ sơ đã đóng có nhóm thời hạn và ngày hết hạn',
      '0 hồ sơ có cờ giữ pháp lý xuất hiện trong danh mục đề xuất hủy',
      '0 hồ sơ bị xóa tự động chỉ vì tới ngày hết hạn',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 đọc lại/phục hồi, hủy toàn bộ; P2 chuyển đổi định dạng, báo cáo minh bạch', () => {
    for (const s of [
      'Kiểm chứng khả năng đọc lại và phục hồi định kỳ',
      'Hủy toàn bộ và dấu vết siêu dữ liệu',
      'Chuyển đổi định dạng và bàn giao khi thay hệ thống, sáp nhập, giải thể',
      'Báo cáo minh bạch lưu trữ cho quản trị bệnh viện',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P1');
    expect(doc).toContain('P2');
  });

  it('mẫu 3 một xanh #003087, senior tự phê duyệt, nguồn A/B/C, không CJK, có residual', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('nền trắng nghiêm túc');
    expect(doc).toContain('Quyết định senior tự phê duyệt');
    for (const s of ['[A1]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain(
      'quản trị hồ sơ bệnh án điện tử không giấy, lưu trữ dài hạn, giữ pháp lý và hủy hồ sơ hết thời hạn',
    );
    expect(doc.length).toBeGreaterThan(8000);
  });
});
