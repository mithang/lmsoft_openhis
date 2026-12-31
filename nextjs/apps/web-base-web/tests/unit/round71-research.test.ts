import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round71-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 71 nghiên cứu hỗ trợ người dùng và bàn hỗ trợ nội bộ HIS web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-70', () => {
    expect(doc).toContain('`01b95e5d2`');
    expect(doc).toContain('`dot-r71-baseweb-research`');
    expect(doc).toContain('bàn hỗ trợ nội bộ HIS');
    expect(doc).toContain('vòng 54–70');
    for (const topic of [
      'nhập và xuất Excel',
      'tách nhiệm vụ',
      'sao lưu cấu hình',
      'ánh xạ mã chuẩn',
      'phê duyệt hai người',
      'trùng bản ghi',
      'khóa API',
      'phân cấp đa cơ sở',
      'mật khẩu và xác thực đa yếu tố',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
  });

  it('đối chiếu đủ Epic, Oracle, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle',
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
    expect(doc).toContain('giới hạn tốc độ');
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

  it('hiện trạng thật: chưa phiếu hỗ trợ, chưa thang mức, chưa đồng hồ cam kết', () => {
    expect(doc).toContain('không thấy phiếu hỗ trợ');
    expect(doc).toContain('tác động lâm sàng');
    expect(doc).toContain('dữ liệu người bệnh');
    expect(doc).toContain('kho tri thức');
  });

  it('thiết kế: báo trong ngữ cảnh, bốn mức, leo thang, sự cố lớn, đóng hai phía', () => {
    for (const term of [
      'Nút báo sự cố trên mọi màn hình',
      'Mức 1 — dừng khám chữa bệnh',
      '15 phút',
      'Một hàng đợi duy nhất',
      'Ba tầng rõ việc',
      'trang trạng thái',
      'Đóng phiếu hai phía',
      'giải quyết lần đầu',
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
    expect(doc).toContain('chênh lệch 0 dòng');
  });

  it('nguồn tham khảo có địa chỉ đầy đủ và phân hạng A/B/C', () => {
    for (const url of [
      'https://digital.nhs.uk/services/reference-guide',
      'https://docs.oracle.com/cd/F88234_01/docs.90/IDIH%20Release%20Notes/severity-definitions.html',
      'https://home.meditech.com/en/d/customerservicearticles/otherfiles/meditechoffhoursmanagement.pdf',
      'https://www.intersystems.com/Product-Terms-TrakCare-Facility-User',
      'https://www.tegria.com/resources/thought-leadership/epic-and-meditech-application-support-services/',
      'https://medtechsolutions.com/service-desk/meditech-help-desk/',
      'https://fpt-is.com/en/medical-healthcare/',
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
    expect(doc).toContain('phiếu hỗ trợ');
  });
});
