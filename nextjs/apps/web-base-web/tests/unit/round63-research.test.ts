import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round63-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 63 nghiên cứu sao lưu và khôi phục cấu hình web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54/58/60/61/62', () => {
    expect(doc).toContain('`72e228fbf`');
    expect(doc).toContain('`dot-r63-baseweb-research`');
    expect(doc).toContain('Sao lưu và khôi phục cấu hình quản trị');
    expect(doc).toContain('bản chụp cấu hình');
    for (const round of ['vòng 54', 'vòng 58', 'vòng 60', 'vòng 61', 'vòng 62']) {
      expect(doc).toContain(round);
    }
    expect(doc).toContain('0 lần nhắc');
    expect(doc).toContain('không sửa mã nguồn');
  });

  it('đối chiếu đủ Epic, Oracle, MEDITECH, TrakCare, NHS, NIST và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS',
      'NIST SP 800-53',
      'VNPT',
      'Viettel',
      'FPT',
      'Thông tư 13/2025/TT-BYT',
      'Thông tư 54/2017/TT-BYT',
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

  it('phạm vi gói sáu nhóm, manifest, mã băm và dữ liệu cấm', () => {
    for (const code of ['CFG-01', 'CFG-02', 'CFG-03', 'CFG-04', 'CFG-05', 'CFG-06']) {
      expect(doc).toContain(code);
    }
    expect(doc).toContain('manifest');
    expect(doc).toContain('SHA-256');
    expect(doc).toContain('không chứa dữ liệu bệnh nhân');
    expect(doc).toContain('Không chứa mật khẩu');
    expect(doc).toContain('phiên bản lược đồ');
  });

  it('ba nhịp chụp, giữ bản chụp, 3-2-1 và bản bất biến', () => {
    expect(doc).toContain('Theo lịch');
    expect(doc).toContain('Theo sự kiện');
    expect(doc).toContain('Thủ công theo yêu cầu');
    expect(doc).toContain('30 bản hằng ngày');
    expect(doc).toContain('12 bản cuối tháng');
    expect(doc).toContain('3-2-1');
    expect(doc).toContain('bất biến');
    expect(doc).toContain('RPO');
    expect(doc).toContain('RTO');
  });

  it('khôi phục bốn bước: kiểm chứng, xem trước, phê duyệt hai người, quay lui', () => {
    expect(doc).toContain('Kiểm chứng gói');
    expect(doc).toContain('Xem trước chênh lệch');
    expect(doc).toContain('phê duyệt hai người');
    expect(doc).toContain('Chụp trước khôi phục');
    expect(doc).toContain('kiểm tra hậu khôi phục');
    expect(doc).toContain('từng phần theo nhóm');
    expect(doc).toContain('không xóa cứng');
  });

  it('diễn tập khôi phục, biên bản và chỉ số bảo đảm', () => {
    expect(doc).toContain('Diễn tập hàng tháng');
    expect(doc).toContain('diễn tập hàng quý');
    expect(doc).toContain('Biên bản diễn tập');
    expect(doc).toContain('60 phút');
    expect(doc).toContain('15 phút');
    expect(doc).toContain('chỉ số bảo đảm');
  });

  it('có quyết định áp dụng, không áp dụng, phê duyệt senior và P0-P2 đo được', () => {
    expect(doc).toContain('### 10.1. Áp dụng');
    expect(doc).toContain('### 10.2. Không áp dụng');
    expect(doc).toContain('Senior tự duyệt cấu trúc');
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('Planning → Review →');
  });

  it('nguồn tham khảo có địa chỉ đầy đủ và phân hạng A/B/C', () => {
    for (const url of [
      'https://www.oracle.com/health/security/',
      'https://docs.intersystems.com/iris20252/csp/docbook/pdfs/pdfs/ADCHA.pdf',
      'https://www.dsptoolkit.nhs.uk/News/Attachment/764',
      'https://nhimg.org/nist-sp-800-53-cp-contingency-planning-family-guide',
      'https://myhospital.vn/tin-tuc/sao-luu-du-lieu-benh-an-dien-tu/',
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
    expect(doc).toContain('sao lưu');
    expect(doc).toContain('khôi phục cấu hình');
    expect(doc).toContain('bảo hiểm y tế');
    expect(doc).toContain('hồ sơ bệnh án điện tử');
  });
});
