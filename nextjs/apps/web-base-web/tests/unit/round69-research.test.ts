import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round69-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 69 nghiên cứu phân cấp danh mục đa cơ sở web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-68', () => {
    expect(doc).toContain('`b069a0668`');
    expect(doc).toContain('`dot-r69-baseweb-research`');
    expect(doc).toContain('phân cấp danh mục đa cơ sở');
    expect(doc).toContain('kế thừa và ghi đè cục bộ có kiểm soát');
    expect(doc).toContain('vòng 54–68');
    for (const topic of [
      'nhập và xuất Excel',
      'tách nhiệm vụ',
      'sao lưu và khôi phục cấu hình',
      'ánh xạ mã địa',
      'phê duyệt hai người',
      'tìm kiếm không dấu',
      'quản lý khóa API',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
  });

  it('đối chiếu đủ Epic, Oracle, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS England',
      'Organisation Data Service',
      'VNPT',
      'Viettel',
      'FPT',
      'Thông tư 54/2017/TT-BYT',
      'Thông tư 13/2025/TT-BYT',
      'Thông tư 37/2024/TT-BYT',
      'Luật Khám bệnh, chữa bệnh 2023',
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

  it('hiện trạng thật: cây cơ sở có, kế thừa và ghi đè chưa có', () => {
    expect(doc).toContain('/co-so/chi-tiet');
    expect(doc).toContain('/danh-muc-thuoc');
    expect(doc).toContain('/danh-muc-thu-phi');
    expect(doc).toContain('chưa có khái niệm kế thừa hay ghi đè');
    expect(doc).toContain('báo cáo sai lệch');
  });

  it('ba tầng giá trị, trường khóa và ghi đè có lý do, duyệt, hạn rà soát', () => {
    for (const term of [
      'Tầng chuẩn dùng chung',
      'Tầng chuẩn hệ thống',
      'Tầng ghi đè cơ sở',
      'trường khóa',
      'số hiệu văn bản căn cứ',
      'hạn rà soát',
      'hàng đợi rà soát',
      'không nhân bản',
      'phạm vi hoạt động chuyên môn',
      'danh mục dùng chung',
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
    expect(doc).toContain('180 ngày');
    expect(doc).toContain('14 ngày');
    expect(doc).toContain('80 phần trăm');
    expect(doc).toContain('0 trường hợp lọt');
  });

  it('nguồn tham khảo có địa chỉ đầy đủ và phân hạng A/B/C', () => {
    for (const url of [
      'https://docs.oracle.com/en/industries/health/millennium-platform-apis/mfrap/api-location.html',
      'https://www.intersystems.com/Product-Terms-TrakCare-Facility-User',
      'https://cerecore.net/resources/provisioning-epic-or-meditech-ambulatory-ehr-to-affiliated-clinics',
      'https://cerecore.net/resources/5-key-steps-to-building-provider-access-in-meditech-expanse',
      'https://vnpt.vn/tu-van/vnpt-his-%E2%80%9Cbenh-vien-thong-minh%E2%80%9D-thoi-4-0.html',
      'https://baohiemxahoi.gov.vn/tintuc/Pages/linh-vuc-bao-hiem-xa-hoi.aspx?CateID=52&ItemID=10177',
      'https://medicrm.vn/tin-tuc/phan-mem-quan-ly-benh-vien-his/',
      'https://gitnux.org/best/health-informatics-software/',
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
    expect(doc).toContain('bảo hiểm y tế');
    expect(doc).toContain('cơ sở khám bệnh, chữa bệnh');
  });
});
