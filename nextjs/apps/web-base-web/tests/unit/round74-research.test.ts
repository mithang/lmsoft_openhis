import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round74-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 74 nghiên cứu quản lý thay đổi và thông báo bảo trì web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-73', () => {
    expect(doc).toContain('`f4aed0f63`');
    expect(doc).toContain('`dot-r74-baseweb-research`');
    expect(doc).toContain('quản lý thay đổi');
    expect(doc).toContain('thông báo bảo trì');
    expect(doc).toContain('vòng 54–73');
    for (const topic of [
      'Ctrl+K',
      'quyền hiệu lực',
      'nhật ký kiểm toán',
      'nhập và xuất',
      'tách nhiệm vụ',
      'sao lưu cấu hình',
      'ánh xạ mã chuẩn',
      'phê duyệt hai người',
      'trùng bản ghi',
      'khóa API',
      'phân cấp đa cơ sở',
      'mật khẩu và xác thực đa yếu tố',
      'bàn hỗ trợ nội bộ HIS',
      'niêm phong pháp lý',
      'phá kính',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không gửi thông báo thật');
  });

  it('đối chiếu đủ Epic, Oracle, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS England',
      'VNPT',
      'Viettel',
      'FPT',
      'Thông tư 13/2025/TT-BYT',
      'Nghị định 85/2016/NĐ-CP',
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố');
    expect(doc).toContain('không bịa');
  });

  it('pháp lý Việt Nam đúng: cấp độ an toàn, liên tục hồ sơ, quyết định tự chọn', () => {
    for (const term of [
      'an toàn hệ thống thông tin theo cấp độ',
      'sẵn sàng phục hồi',
      'dữ liệu cá nhân nhạy',
      'quyết định tự chọn',
      'không chứa dữ liệu người bệnh',
      'một ngày làm việc',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('mẫu 3 giữ nguyên: một xanh, menu ngang, không thanh bên, toàn màn hình', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('menu ngang');
    expect(doc).toContain('không thanh bên');
    expect(doc).toContain('toàn màn hình');
    expect(doc).toContain('trắng trong');
    expect(doc).toContain('không dựa riêng vào màu');
    expect(doc).toContain('tiếng Việt có dấu đầy đủ');
  });

  it('hiện trạng thật: chưa sổ thay đổi, chưa lịch bảo trì, chưa thông báo trong cổng', () => {
    expect(doc).toContain('chưa có sổ đăng ký thay đổi, lịch cửa sổ bảo trì, thông báo bảo trì trong cổng');
    expect(doc).toContain('giờ khám');
    expect(doc).toContain('nhập bù');
    expect(doc).toContain('xác nhận khôi phục');
  });

  it('thiết kế ba loại thay đổi, cửa sổ bảo trì, đóng băng và rà soát sau thay đổi', () => {
    for (const term of [
      'Thay đổi chuẩn',
      'Thay đổi thường',
      'Thay đổi khẩn',
      'cửa sổ bảo trì',
      'đóng băng',
      'kế hoạch quay lui',
      'hội đồng thay đổi',
      'người đề xuất không tự phê duyệt',
      'rà soát sau thay đổi',
      'không phải lối tắt',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100%');
    expect(doc).toContain('ba ngày làm việc');
    expect(doc).toContain('dưới 10%');
    expect(doc).toContain('quá hạn');
  });

  it('nguồn phân hạng A B C và phê duyệt senior', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('digital.nhs.uk');
    expect(doc).toContain('oracle.com');
    expect(doc).toContain('intersystems');
    expect(doc).toContain('vnptit.vn');
    expect(doc).toContain('fpt.com');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('senior tự phê duyệt');
  });

  it('không có ký tự CJK và có dấu tiếng Việt', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});
