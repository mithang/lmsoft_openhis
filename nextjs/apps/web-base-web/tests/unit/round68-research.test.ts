import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round68-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 68 nghiên cứu quản lý khóa API web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-67', () => {
    expect(doc).toContain('`53bac94a5`');
    expect(doc).toContain('`dot-r68-baseweb-research`');
    expect(doc).toContain('quản lý khóa API');
    expect(doc).toContain('thông tin xác thực tích hợp');
    expect(doc).toContain('vòng 54–67');
    for (const topic of [
      'Ctrl+K',
      'quyền hiệu lực',
      'nhật ký kiểm toán',
      'nhập và xuất',
      'tách nhiệm vụ',
      'sao lưu cấu hình',
      'ánh xạ mã chuẩn',
      'maker-checker',
      'tìm không dấu',
      'bản ghi trùng',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
  });

  it('đối chiếu đủ Epic, Oracle, MEDITECH, TrakCare, NHS, SMART và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS England',
      'HL7 SMART Backend Services',
      'OWASP',
      'VNPT',
      'Viettel',
      'FPT',
      'Thông tư 13/2025/TT-BYT',
      'Nghị định 13/2023/NĐ-CP',
      'Nghị định 85/2016/NĐ-CP',
      'Luật An toàn thông tin mạng 2015',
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

  it('hiện trạng thật: trang ứng dụng, ủy quyền cơ sở, identitySig ngoài tầm nhìn', () => {
    expect(doc).toContain('/ung-dung');
    expect(doc).toContain('/ung-dung/co-so');
    expect(doc).toContain('identitySig');
    expect(doc).toContain('docs/identity-sig-registry.md');
    expect(doc).toContain('chưa quản trị vòng đời khóa');
  });

  it('vòng đời khóa đủ chủ sở hữu, phạm vi hẹp, hạn dùng, xoay và thu hồi', () => {
    for (const term of [
      'chủ sở hữu chịu trách nhiệm',
      'phạm vi quyền',
      'chỉ hiện đúng một lần',
      'lưu bản băm',
      'không có lựa chọn toàn quyền',
      'xoay khóa hai khóa song song',
      'thu hồi khẩn cấp',
      'lần dùng cuối',
      'RS384',
      'ES384',
      '5 phút',
      '300 giây',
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
    expect(doc).toContain('90 ngày');
    expect(doc).toContain('30 ngày');
    expect(doc).toContain('60 giây');
    expect(doc).toContain('7 ngày');
    expect(doc).toContain('0 khóa toàn quyền');
  });

  it('nguồn tham khảo có địa chỉ đầy đủ và phân hạng A/B/C', () => {
    for (const url of [
      'https://open.epic.com/Interface/FHIR',
      'https://docs.oracle.com/en/industries/health/millennium-platform-apis/authorization-framework',
      'https://ehr.meditech.com/ehr-solutions/greenfield-workspace',
      'https://www.intersystems.com/products/trakcare/',
      'https://digital.nhs.uk/developer/guides-and-documentation/testing',
      'https://hl7.org/fhir/us/bulkdata/2019May/authorization/index.html',
      'https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html',
      'https://fpt-is.com/en/fpt-is-proposes-digital-tech-solutions-for-the-private-healthcare-sector/',
    ]) {
      expect(doc).toContain(url);
    }
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
  });

  it('tiếng Việt có dấu, không ký tự CJK, không ghi giá trị bí mật', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('hồ sơ bệnh án điện tử');
    expect(doc).toContain('dữ liệu cá nhân nhạy cảm');
    expect(doc).toContain('bảo hiểm y tế');
    expect(doc).toContain('không ghi giá trị bí mật');
  });
});
