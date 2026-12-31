import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round72-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 72 nghiên cứu lịch lưu trữ, niêm phong pháp lý và xét hủy hồ sơ HIS web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-71', () => {
    expect(doc).toContain('`7a4b2caeb`');
    expect(doc).toContain('`dot-r72-baseweb-research`');
    expect(doc).toContain('niêm phong pháp lý');
    expect(doc).toContain('vòng 54–71');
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
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không tự động hủy');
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
      'Thông tư 33/2025/TT-BYT',
      'Luật Lưu trữ 2024',
      'Thông tư 13/2025/TT-BYT',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố');
  });

  it('mốc pháp lý Việt Nam đúng: 10, 20, 30 năm, vĩnh viễn, hết hạn không phải lệnh hủy', () => {
    for (const term of [
      'hồ sơ bệnh án nội',
      '10 năm',
      '20 năm',
      '30 năm',
      'lưu trữ vĩnh viễn',
      'Hết hạn không phải',
      'không thể\n  khôi phục được',
      'thời hạn dài nhất thắng',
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

  it('hiện trạng thật: chưa lịch lưu trữ, chưa niêm phong, chưa chứng cứ hủy', () => {
    expect(doc).toContain('không thấy lịch lưu trữ, niêm phong pháp lý, xét hủy hay chứng cứ hủy');
    expect(doc).toContain('dữ liệu cá nhân nhạy cảm');
    expect(doc).toContain('lưu trữ dự phòng');
  });

  it('thiết kế: lịch theo nhóm, niêm phong thắng mọi lịch, xét hủy hai người, chứng cứ hủy', () => {
    for (const term of [
      'Bảng lịch lưu trữ',
      'Ngày hết hạn tính cho từng hồ sơ',
      'Cấm rút ngắn dưới sàn pháp luật',
      'Niêm phong pháp lý thắng mọi lịch',
      'Hàng đợi xét hủy',
      'Chứng cứ hủy giữ lại sau nội dung',
      'Báo cáo rà soát hằng năm',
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
      'https://digital.nhs.uk/data-and-information/information-governance/guidance/records-management-code-of-practice/appendix-ii/retention-schedule-care-records',
      'https://www.intersystems.com/Product-Terms-TrakCare-Facility-User',
      'https://vnpt.vn/doanh-nghiep/tu-van/lo-trinh-trien-khai-emr-quy-dinh-dieu-kien-va-cac-buoc-thuc-hien.html',
      'https://solutions.viettel.vn/vi/tin-tuc-su-kien/giai-phap-benh-an-dien-tu-emr-viettel-huong-toi-benh-vien-khong-giay-to.html',
      'https://fpt-is.com/en/emr/',
      'https://LuatVietnam.vn/y-te/thong-tu-33-2025-tt-byt-quy-dinh-thoi-han-luu-tru-ho-so-tai-lieu-y-te-404510-d1.html',
      'https://interscripts.com/archive/meditech/',
      'https://myhospital.vn/tin-tuc/luu-tru-ho-so-benh-an-dien-tu-lau-dai/',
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
    expect(doc).toContain('sự cố y khoa');
    expect(doc).toContain('chứng cứ hủy');
  });
});
