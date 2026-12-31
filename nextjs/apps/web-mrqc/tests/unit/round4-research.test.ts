import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round4-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 4 nghiên cứu kiểm tra hồ sơ trước xuất viện và trước thanh toán BHYT web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1, vòng 2, vòng 3', () => {
    expect(doc).toContain('`d9d241f59`');
    expect(doc).toContain('`dot-mrqc-r4-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('Vòng 4 không lặp lại');
  });

  it('mô hình ba cổng: đồng thời, trước xuất viện, trước thanh toán; chặn và không chặn', () => {
    for (const s of [
      'Cổng đồng thời trong điều trị',
      'Cổng trước xuất viện',
      'Cổng trước thanh toán bảo hiểm y tế',
      'dịch kiểm tra sang trái',
      'thiếu sót chặn',
      'thiếu sót không chặn',
      'không giữ người bệnh ở lại viện chỉ vì giấy tờ chưa xong',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đối chiếu AHIMA và NHS về kiểm tra đồng thời và tóm tắt ra viện', () => {
    for (const s of [
      'AHIMA',
      'rà soát lâm sàng lớp hai',
      'truy vấn đồng thời',
      'NHS',
      '60,7% lên 75,0%',
      '78,0% lên 93,0%',
      'lý do thay đổi thuốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare ghi rõ chưa xác minh gốc theo phạm vi', () => {
    for (const s of [
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'InterSystems TrakCare',
      'chưa xác minh được từ nguồn gốc của Epic',
      'chưa tìm thấy bằng chứng công khai kiểm chứng được từ nguồn gốc của MEDITECH',
      'chưa xác minh gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT HIS, Viettel HIS, FPT.eHospital và khoảng trống bằng chứng', () => {
    for (const s of [
      'VNPT-HIS',
      'Viettel Digital Hospital',
      'FPT.eHospital',
      'giảm xuất toán',
      'chưa thấy bằng chứng công khai kiểm chứng được',
      'đúng ngay lần đầu',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: hồ sơ bệnh án, giám định BHYT, XML và dữ liệu nhạy cảm', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh năm 2023',
      'Thông tư 32/2023/TT-BYT',
      'Thông tư 13/2025/TT-BYT',
      'Luật số 51/2024/QH15',
      'Nghị định 188/2025/NĐ-CP',
      'Thông tư 12/2026/TT-BTC',
      'Quyết định 130/QĐ-BYT',
      'dữ liệu cá nhân nhạy cảm',
      'chưa xác minh văn bản gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 ba cổng, điểm giữ có người sở hữu và hạn gỡ chặn đo được', () => {
    for (const s of [
      'Cổng đồng thời trong điều trị',
      'mục bắt buộc đo từng mục',
      'Không giữ người bệnh vì giấy tờ',
      'Cổng trước thanh toán bảo hiểm y tế ba nhóm',
      'Điểm giữ có loại, người sở hữu và hạn gỡ chặn',
      '100% hồ sơ bị giữ có người sở hữu và hạn gỡ',
      'tỷ lệ hồ sơ đúng ngay lần đầu',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 vòng phản hồi giám định, P2 rà soát lớp hai có hàng rào', () => {
    for (const s of [
      'Vòng phản hồi từ kết quả giám định',
      'phân loại nguyên nhân gốc',
      'Đối chiếu tự động y lệnh, thực hiện và bảng kê',
      'Rà soát trước thanh toán lớp hai có hàng rào',
      'hướng thay đổi thanh toán tăng và giảm',
      'Dự báo ra viện để xếp hàng đợi đồng thời',
      'không dùng để quyết định ra viện',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P1');
    expect(doc).toContain('P2');
  });

  it('mẫu 3 một xanh #003087, senior tự phê duyệt, nguồn A/B/C, không CJK, có residual', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('trắng nghiêm túc');
    expect(doc).toContain('Quyết định senior tự phê duyệt');
    for (const s of ['[A1]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm tra hồ sơ');
    expect(doc.length).toBeGreaterThan(8000);
  });
});
