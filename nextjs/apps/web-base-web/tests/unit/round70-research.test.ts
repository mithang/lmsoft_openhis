import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round70-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 70 nghiên cứu chính sách mật khẩu và MFA web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-69', () => {
    expect(doc).toContain('`f38561ccd`');
    expect(doc).toContain('`dot-r70-baseweb-research`');
    expect(doc).toContain('chính sách mật khẩu');
    expect(doc).toContain('xác thực đa yếu tố');
    expect(doc).toContain('vòng 54–69');
    for (const topic of [
      'nhập và xuất Excel',
      'tách nhiệm vụ',
      'sao lưu cấu hình',
      'ánh xạ mã chuẩn',
      'phê duyệt hai người',
      'phân cấp danh mục đa cơ sở',
      'quản lý khóa API',
      'hiệu năng danh mục',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
  });

  it('đối chiếu đủ NIST, Epic, Oracle, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'NIST SP 800-63B',
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS England',
      'VNPT',
      'Viettel',
      'FPT',
      'Thông tư 13/2025/TT-BYT',
      'Nghị định 13/2023/NĐ-CP',
      'Thông tư 54/2017/TT-BYT',
    ]) {
      expect(doc).toContain(name);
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

  it('hiện trạng thật: mật khẩu 6-16 ký tự, chưa sàng lọc, chưa MFA', () => {
    expect(doc).toContain('src/lib/personal-password.ts');
    expect(doc).toContain('/doi-mat-khau');
    expect(doc).toContain('/quan-tri/nguoi-dung');
    expect(doc).toContain('6–16 ký tự');
    expect(doc).toContain('Chưa có xác thực đa yếu tố');
    expect(doc).toContain('sàng lọc mật khẩu đã lộ');
  });

  it('chính sách mới: dài thay phức tạp, không đổi định kỳ, MFA theo rủi ro', () => {
    for (const term of [
      '15 ký tự',
      '12 ký tự',
      'ít nhất 64 ký tự',
      'Không đổi mật khẩu định kỳ',
      'trình quản lý mật khẩu',
      'khóa tạm sau 5 lần sai',
      'xác thực lại',
      'phá kính',
      'bao phủ MFA',
      'dữ liệu cá nhân nhạy cảm',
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
    expect(doc).toContain('0 trường hợp lọt');
    expect(doc).toContain('chênh lệch 0 dòng');
  });

  it('nguồn tham khảo có địa chỉ đầy đủ và phân hạng A/B/C', () => {
    for (const url of [
      'https://pages.nist.gov/800-63-4-Implementation-Resources/faqs/',
      'https://www.nist.gov/document/conformance-criteria-sp-800-63b-authentication-and-lifecycle-management',
      'https://wwwcmsapi.oracle.com/a/ocom/docs/industries/healthcare/certified-health-it-multi-factor-authentication-mfa-use-cases.pdf',
      'https://www.oracle.com/health/security',
      'https://www.intersystems.com/Product-Terms-TrakCare-Facility-User',
      'https://cerecore.net/resources/5-key-steps-to-building-provider-access-in-meditech-expanse',
      'https://www.accountablehq.com/post/epic-ehr-security-features-explained-access-controls-audit-logs-and-hipaa-compliance',
      'https://medicrm.vn/tin-tuc/phan-mem-quan-ly-benh-vien-his/',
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
    expect(doc).toContain('cơ sở khám bệnh, chữa bệnh');
    expect(doc).toContain('mật khẩu');
  });
});
