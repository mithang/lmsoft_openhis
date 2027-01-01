import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round20-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 20 nghiên cứu phân quyền và toàn văn có kiểm soát web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và khác biệt với mười chín vòng trước', () => {
    expect(doc).toContain('`4afece107`');
    expect(doc).toContain('`dot-mrqc-r20-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 20 không lặp lại mười chín chủ đề đó');
  });

  it('nối trực tiếp mục 5 toàn văn và mục 31/35 vai trò, neo hiện trạng tại gốc', () => {
    for (const s of [
      'Mục 5 `MedicalCenter/PreView`',
      'GET /api/qc/toan-van-ho-so',
      'Mục 31 `SysUser/Roles` và mục 35 `SysUser/UpdateUserRole`',
      'đúng người, đúng vai trò, đúng nhiệm vụ, đúng thời điểm',
      'chưa ghi nhật ký xem',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic và Oracle Health: mẫu vai trò cộng dồn, vòng đời cấp thu hồi, giới hạn thứ cấp', () => {
    for (const s of [
      'mẫu bảo mật (security template)',
      'quyền cộng dồn không có cơ chế chặn',
      'tự động cấp và thu hồi quyền theo vai trò',
      'chứng nhận quyền định kỳ (access certification)',
      'nhật ký chỉ có giá trị khi có người đọc nó',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('MEDITECH, TrakCare và NHS: least privilege, break-glass, thu hồi khi rời tổ chức', () => {
    for (const s of [
      'MEDITECH Expanse',
      'TrakCare',
      'Chưa xác minh được cơ chế break-glass riêng của MEDITECH và TrakCare',
      'thu hồi khi không còn cần hoặc khi người đó rời tổ chức',
      'nguyên tắc least privilege',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, Viettel, FPT: cấp quyền theo phiếu yêu cầu, hạng C', () => {
    for (const s of [
      'VNPT EMR',
      'Viettel EMR',
      'cấp quyền truy cập hồ sơ theo phiếu yêu cầu đã tạo',
      'không dùng làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: TT13/2025, Điều 10/45/69, dữ liệu nhạy cảm 91/2025', () => {
    for (const s of [
      'Thông tư 13/2025/TT-BYT ngày 06/6/2025, hiệu lực từ ngày 21/7/2025',
      'Điều 69 — hồ sơ bệnh án phải được lưu giữ và giữ bí mật',
      'chỉ sử dụng đúng mục đích',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
      'tình trạng sức khỏe là dữ liệu cá nhân nhạy cảm',
      'chưa xác minh gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: toàn văn là quyền riêng, ma trận tám vai trò, tách bạch nhiệm vụ', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Toàn văn là quyền riêng, không suy ra từ đăng nhập',
      'Tám vai trò chuẩn',
      'Quản trị hệ thống gán vai trò nhưng không xem nội dung bệnh án',
      'gán vai trò có quyền toàn văn cần người thứ hai xác nhận',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('break-glass hẹp, nhật ký xem ghi trước nội dung, thu hồi hiệu lực ngay', () => {
    for (const s of [
      'Break-glass hẹp hơn cấp cứu lâm sàng',
      'rà soát sau sự kiện trong ba ngày làm việc',
      'Nhật ký xem là bằng chứng, ghi trước khi trả nội dung',
      'In và xuất là quyền tách khỏi xem trên màn hình',
      'Thu hồi là một phần của cấp quyền',
      'người vừa bị thu hồi bị chặn ngay',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 cổng quyền và ca âm tính, P1 break-glass và chứng nhận, P2 che dữ liệu', () => {
    for (const s of [
      'Cổng quyền toàn văn phía máy chủ',
      'Bộ ca kiểm thử âm tính live',
      'Hộp thoại break-glass',
      'Chứng nhận quyền hàng quý',
      'Che một phần toàn văn theo vai trò',
      'Cấp quyền theo phiếu yêu cầu tự phục vụ',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
    expect(doc).toContain('P1');
    expect(doc).toContain('P2');
    // mẫu 3, nguồn A/B/C, không CJK, Residual — gộp vào ca thứ 9 để guard đúng 9/9

    expect(doc).toContain('#003087');
    expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain(
      'quản trị phân quyền theo vai trò trong kiểm soát chất lượng hồ sơ và xem toàn văn hồ sơ có kiểm soát',
    );
    expect(doc.length).toBeGreaterThan(9000);
  });
});
