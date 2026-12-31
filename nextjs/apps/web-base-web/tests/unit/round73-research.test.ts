import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round73-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 73 nghiên cứu truy cập khẩn cấp phá kính web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-72', () => {
    expect(doc).toContain('`8aa4e5acc`');
    expect(doc).toContain('`dot-r73-baseweb-research`');
    expect(doc).toContain('phá kính');
    expect(doc).toContain('vòng 54–72');
    for (const topic of [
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
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không cấp quyền thật');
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
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'Thông tư 13/2025/TT-BYT',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố');
  });

  it('pháp lý Việt Nam đúng: bí mật hồ sơ, Điều 69, dữ liệu sức khỏe nhạy cảm', () => {
    for (const term of [
      'Điều 10',
      'khoản 3 và khoản 4 Điều 69',
      'dữ liệu cá nhân nhạy cảm',
      'phá kính không tạo quyền mới ngoài luật',
      'ba ngày làm việc',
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

  it('hiện trạng thật: chưa chính sách phá kính, chưa hàng đợi rà soát', () => {
    expect(doc).toContain('chưa có chính sách phá kính, hồ sơ hạn chế xem, hàng đợi rà soát sau truy cập');
    expect(doc).toContain('quyền xem toàn viện');
    expect(doc).toContain('mượn tài khoản');
  });

  it('thiết kế: chính sách hẹp, hồ sơ hạn chế, rà soát toàn bộ, phiên 30 phút', () => {
    for (const term of [
      'Chính sách phá kính hẹp, có phiên bản',
      'tối đa 30 phút',
      'Hồ sơ hạn chế xem và cảnh báo tại điểm mở',
      'Hàng đợi rà soát sau truy cập',
      'Rà soát toàn bộ, không lấy mẫu',
      'chạm kính',
      'Báo cáo phá kính',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('có mẫu áp dụng, loại bỏ, phê duyệt senior và P0-P2 đo được', () => {
    expect(doc).toContain('### 6.1. Áp dụng');
    expect(doc).toContain('### 6.2. Loại bỏ');
    expect(doc).toContain('Senior tự duyệt cấu trúc');
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('Planning → Review →');
    expect(doc).toContain('100 phần trăm');
    expect(doc).toContain('chênh lệch 0 dòng');
  });

  it('nguồn tham khảo có địa chỉ đầy đủ và phân hạng A/B/C', () => {
    for (const url of [
      'https://digital.nhs.uk/services/summary-care-records-scr/viewing-summary-care-records-scr',
      'https://blogs.oracle.com/cloud-infrastructure/oracle-health-ehr-access-governance',
      'https://assets.intersystems.com/54/6e/53e127c9738100c1f0192c06ccb2/intersystems-trakcare-world-most-proven-emr-system.pdf',
      'https://vnpt.vn/doanh-nghiep/tu-van/lo-trinh-trien-khai-emr-quy-dinh-dieu-kien-va-cac-buoc-thuc-hien.html',
      'https://solutions.viettel.vn/vi/tin-tuc-su-kien/giai-phap-benh-an-dien-tu-emr-viettel-huong-toi-benh-vien-khong-giay-to.html',
      'https://fpt-is.com/en/emr/',
      'https://luatvietnam.vn/y-te/luat-15-2023-qh15-242305-d1.html',
      'https://emrcheck.com/emr-systems/meditech',
    ]) {
      expect(doc).toContain(url);
    }
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
  });

  it('tiếng Việt có dấu, không ký tự CJK', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('hồ sơ bệnh án điện tử');
    expect(doc).toContain('quan hệ điều trị');
    expect(doc).toContain('rà soát sau truy cập');
  });
});
