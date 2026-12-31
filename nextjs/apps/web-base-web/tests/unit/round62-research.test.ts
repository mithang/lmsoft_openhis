import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round62-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 62 nghiên cứu rà soát và chứng nhận quyền web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54/58/60/61', () => {
    expect(doc).toContain('`13a725242`');
    expect(doc).toContain('`dot-r62-baseweb-research`');
    expect(doc).toContain('Rà soát và chứng nhận quyền định kỳ');
    expect(doc).toContain('xung đột tách nhiệm vụ');
    expect(doc).toContain('vòng 54');
    expect(doc).toContain('vòng 58');
    expect(doc).toContain('vòng 60');
    expect(doc).toContain('vòng 61');
    expect(doc).toContain('0 lần nhắc');
    expect(doc).toContain('không sửa mã nguồn');
  });

  it('đối chiếu đủ Epic, Oracle, MEDITECH, TrakCare, NHS, NIST và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle',
      'MEDITECH Expanse',
      'TrakCare',
      'NHS',
      'NIST SP 800-53',
      'VNPT',
      'Viettel',
      'FPT',
      'Thông tư 13/2025/TT-BYT',
      'Nghị định 13/2023/NĐ-CP',
    ]) {
      expect(doc).toContain(name);
    }
  });

  it('mẫu 3 giữ nguyên: thanh trên, menu ngang, không thanh bên, toàn màn hình', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('menu ngang');
    expect(doc).toContain('không thanh bên');
    expect(doc).toContain('toàn màn hình');
    expect(doc).toContain('trắng');
    expect(doc).toContain('không dựa riêng vào màu');
  });

  it('ba nhịp rà soát, không tự chứng nhận và sổ quyết định không sửa xóa', () => {
    expect(doc).toContain('hàng quý');
    expect(doc).toContain('Theo sự kiện');
    expect(doc).toContain('Không tự chứng nhận');
    expect(doc).toContain('sổ quyết định');
    expect(doc).toContain('không sửa, không xóa');
    expect(doc).toContain('Giữ');
    expect(doc).toContain('Thu hồi');
    expect(doc).toContain('Điều chỉnh');
  });

  it('quy tắc xung đột SOD, ngủ đông, ngoại lệ có hạn và quá hạn có thang bậc', () => {
    for (const code of ['SOD-01', 'SOD-02', 'SOD-03', 'SOD-04', 'SOD-05', 'SOD-06', 'SOD-07']) {
      expect(doc).toContain(code);
    }
    expect(doc).toContain('tài khoản ngủ đông');
    expect(doc).toContain('90 ngày');
    expect(doc).toContain('180 ngày');
    expect(doc).toContain('hết hạn tối đa 6 tháng');
    expect(doc).toContain('14 ngày, 7 ngày');
    expect(doc).toContain('ân hạn 7 ngày');
    expect(doc).toContain('không có nút "giữ tất cả"');
    expect(doc).toContain('Không xóa cứng');
  });

  it('có quyết định áp dụng, không áp dụng, phê duyệt senior và P0-P2 đo được', () => {
    expect(doc).toContain('### 11.1. Áp dụng');
    expect(doc).toContain('### 11.2. Không áp dụng');
    expect(doc).toContain('Senior tự duyệt cấu trúc');
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('Planning → Review →');
  });

  it('nguồn tham khảo có địa chỉ đầy đủ và phân hạng A/B/C', () => {
    for (const url of [
      'https://www.oracle.com/security/cloud-security/access-governance/',
      'https://www.sailpoint.com/customers/main-line-health',
      'https://iatric.com/usersync/',
      'https://www.dsptoolkit.nhs.uk/News/Attachment/761',
      'https://myhospital.vn/tin-tuc/phan-quyen-truy-cap-ho-so-benh-an-dien-tu/',
      'https://thuvienphapluat.vn/van-ban/Cong-nghe-thong-tin/Nghi-dinh-13-2023-ND-CP-bao-ve-du-lieu-ca-nhan-465185.aspx',
    ]) {
      expect(doc).toContain(url);
    }
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
  });

  it('tiếng Việt có dấu, không ký tự CJK', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('chứng nhận quyền');
    expect(doc).toContain('phân quyền');
    expect(doc).toContain('bảo hiểm y tế');
    expect(doc).toContain('hồ sơ bệnh án điện tử');
  });
});
