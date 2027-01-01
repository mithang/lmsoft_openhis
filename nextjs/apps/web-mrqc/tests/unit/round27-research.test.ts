import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round27-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 27 nghiên cứu kiểm toán truy cập hồ sơ bệnh án web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và khác biệt với hai mươi sáu vòng trước', () => {
    expect(doc).toContain('`0f42d2bfb`');
    expect(doc).toContain('`dot-mrqc-r27-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 27 không lặp lại hai mươi sáu chủ đề đó');
  });

  it('neo hiện trạng: nhật ký hệ thống có, kiểm toán cấp hồ sơ và phá kính chưa có', () => {
    for (const s of [
      'Chưa có nhật ký truy cập hồ sơ ở cấp hồ sơ',
      'Chưa có rà soát phá kính',
      'Chưa có luật phát hiện truy cập bất thường',
      'Chưa có hàng đợi vụ việc kiểm toán',
      'Chưa có báo cáo kiểm toán cho hội đồng chất lượng',
      'Chưa có bảo vệ tính toàn vẹn của nhật ký kiểm toán',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('HIPAA và HHS: ghi nhật ký, rà soát định kỳ, chống giả mạo, phân biệt bản kê tiết lộ', () => {
    for (const s of [
      '45 CFR 164.312(b)',
      '45 CFR 164.308(a)(1)(ii)(D)',
      'bảo vệ chống giả mạo',
      'không ai đọc chỉ thỏa nửa câu',
      'bản kê tiết lộ không phải danh sách mọi người đã xem hồ sơ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: ba lớp nhật ký, phá kính, giới hạn bằng chứng', () => {
    for (const s of [
      'Epic tách ba lớp',
      'P2 Sentinel',
      'MEDITECH có báo cáo kiểm toán và truy vết',
      'cảnh báo phá kính tự nó không cho biết truy cập có chính đáng hay không',
      'chưa tìm thấy tài liệu công khai đủ cụ thể về kiểm toán truy cập và rà soát phá kính',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('giám sát riêng tư và NHS: luật quan hệ, hàng loạt, ngoài giờ, mở nhầm công bằng', () => {
    for (const s of [
      'đồng nghiệp, người nhà, hàng xóm, người được chú ý',
      'một người mở nhiều hồ sơ trong thời gian ngắn',
      'phá kính chỉ là kiểm soát khi có người đọc báo cáo của nó',
      'mở nhầm hồ sơ phải dừng xem ngay và báo cáo',
      'không thấy ảnh chụp màn hình',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, FPT, Viettel hạng C, chưa công bố phát hiện bất thường', () => {
    for (const s of [
      'thường xuyên kiểm tra nhật ký truy cập',
      'cấp quyền truy cập theo phiếu yêu cầu',
      'Viettel chưa công bố cơ chế kiểm toán truy cập và phát hiện bất thường',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Luật KBCB, Luật BVDLCN 91/2025, TT13, chưa xác minh gốc', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 có hiệu lực từ 01/01/2026',
      'Thông tư 13/2025/TT-BYT',
      'bảy mươi hai giờ',
      'chưa xác minh gốc từng điều',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: đối tượng riêng, chỉ ghi thêm, cảnh báo không phải kết luận', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Kiểm toán truy cập là đối tượng kiểm tra riêng của MRQC',
      'Nhật ký chỉ ghi thêm và không ai sửa được trong ứng dụng',
      'Cảnh báo là tín hiệu rà soát, không phải kết luận vi phạm',
      'Phá kính được phép cho chăm sóc khẩn cấp nhưng luôn bị rà soát sau',
      'Báo cáo hội đồng chất lượng theo chu kỳ cố định',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Nhật ký truy cập hồ sơ cấp sự kiện',
      'Hàng đợi rà soát phá kính',
      'Luật cảnh báo truy cập bất thường tối thiểu',
      'Báo cáo hội đồng chất lượng',
      'Phân tích hành vi có kiểm soát',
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
      'kiểm toán truy cập hồ sơ bệnh án và phát hiện truy cập bất thường',
    );
    expect(doc.length).toBeGreaterThan(9000);
  });
});
