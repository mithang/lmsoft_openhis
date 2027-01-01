import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round28-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 28 nghiên cứu sẵn sàng giám định chủ động BHYT web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và khác biệt với hai mươi bảy vòng trước', () => {
    expect(doc).toContain('`88681d235`');
    expect(doc).toContain('`dot-mrqc-r28-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 28 không lặp lại hai mươi bảy chủ đề đó');
  });

  it('neo hiện trạng: có số thẻ BHYT, chưa có vụ việc, bằng chứng, đồng hồ, đóng băng', () => {
    for (const s of [
      '`HealthCardNo`',
      'Chưa có màn hình hay tuyến nghiệp vụ giám định BHYT',
      'Chưa có bộ hồ sơ bằng chứng theo khoản chi',
      'Chưa có đồng hồ thời hạn giám định',
      'Chưa có đóng băng phiên bản hồ sơ tại thời điểm gửi',
      'Chưa có hàng rào chống sửa hồi tố',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('thủ tục BHXH: hai phương thức, mốc ngày làm việc, biên bản ghi bất đồng', () => {
    for (const s of [
      'hai phương thức tự động và chủ động',
      'bảy ngày làm việc',
      'ba ngày làm việc kể từ ngày nhận phản hồi',
      'hai ngày làm việc',
      'ghi rõ căn cứ pháp lý đề nghị thanh toán',
      'ba mươi ngày với quý một, hai, ba và sáu mươi ngày với quý bốn',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare, NHS: hàng đợi, bằng chứng, giới hạn', () => {
    for (const s of [
      'hàng đợi kiểm tra chi phí trước khi gửi',
      'Epic, MEDITECH và Oracle Health đều đã đưa ra hoặc công bố công cụ hỗ trợ kháng nghị',
      'chưa xác minh gốc từ tài liệu chính thức của từng hãng',
      'TrakCare của InterSystems và hệ thống NHS Anh',
      'không suy diễn tính năng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, FPT, Viettel hạng B/C, chưa công bố gói bằng chứng', () => {
    for (const s of [
      'VNPT HIS hỗ trợ tiếp nhận',
      'FPT.eHospital là hệ sinh thái',
      'giảm thiểu tối đa tỷ lệ xuất toán bảo hiểm',
      'chưa công bố bộ hồ sơ bằng chứng theo khoản chi',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Luật BHYT, NĐ 188, TT12/2026, QĐ 697, chưa xác minh gốc', () => {
    for (const s of [
      'Luật số 51/2024/QH15',
      'Nghị định số 188/2025/NĐ-CP ngày 01/7/2025',
      'Thông tư số 12/2026/TT-BTC ngày 10/02/2026',
      'Quyết định số 697/QĐ-BYT ngày 19/03/2026',
      'chưa xác minh gốc từng điều',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: vụ việc riêng, đóng băng, chống sửa hồi tố, không tối ưu doanh thu', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Mỗi khoản chi bị chất vấn là một vụ việc giải trình riêng',
      'Đóng băng phiên bản tại thời điểm gửi đề nghị thanh toán',
      'Chống sửa hồi tố là hàng rào cứng',
      'Không tối ưu doanh thu bằng hồ sơ',
      'Người bệnh không gánh lỗi hồ sơ của bệnh viện',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('nguyên tắc giải trình là bằng chứng đã tồn tại, không viết lại sự thật lâm sàng', () => {
    for (const s of [
      'giải trình là trình bày bằng chứng đã tồn tại và căn cứ pháp lý, không phải viết lại sự thật lâm sàng',
      'Biên bản giám định là tài liệu quyết định, chuẩn bị căn cứ trước',
      'Phân loại kết luận trung thực, chấp nhận lỗi của mình',
      'Chỉ số kết quả cuối cùng, không chỉ tỷ lệ xuất toán ban đầu',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Sổ vụ việc khoản chi bị chất vấn',
      'Bộ hồ sơ bằng chứng theo khoản chi',
      'Đồng hồ biên bản giám định',
      'Sổ kết luận và thu hồi theo kỳ',
      'Mô phỏng giám định chủ động nội bộ',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
    expect(doc).toContain('P1');
    expect(doc).toContain('P2');
    expect(doc).toContain('#003087');
    expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain(
      'sẵn sàng giám định chủ động BHYT và giải trình sau thanh toán',
    );
    expect(doc.length).toBeGreaterThan(9000);
  });
});
