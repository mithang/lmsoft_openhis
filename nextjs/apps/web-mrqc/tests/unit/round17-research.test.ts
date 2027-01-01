import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round17-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 17 nghiên cứu quản trị khép kín kết quả cận lâm sàng web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1 tới vòng 16', () => {
    expect(doc).toContain('`af776faf0`');
    expect(doc).toContain('`dot-mrqc-r17-researchb`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 17 không lặp lại mười sáu chủ đề đó');
  });

  it('đặt vấn đề: kết quả nguy kịch nằm im, kết quả chờ không chủ, đã xem không phải đã xử trí, sửa đổi, mệt mỏi cảnh báo', () => {
    for (const s of [
      'Kết quả nguy kịch nằm im trong hệ thống',
      'Kết quả chờ khi ra viện không có chủ sở hữu',
      'Đã xem bị tính như đã xử trí',
      'Kết quả sửa đổi không mở lại vòng xử trí',
      'Cảnh báo tràn lan và mệt mỏi cảnh báo',
      'xác nhận tiếp nhận không bao giờ được tính là đã xử trí',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS, CQC, RCPath G158: báo trong 2 giờ, leo thang, trách nhiệm người chỉ định', () => {
    for (const s of [
      'Royal College of Pathologists (G158, bản 2, hiệu lực tháng 5/2026)',
      'hoàn thành trong 2 giờ và không lâu hơn',
      'một lần gọi không thành công là đủ để leo thang',
      'GP mythbuster 46',
      '57 kết quả chưa được kiểm tra',
      'bác sĩ chỉ định chịu trách nhiệm bảo đảm kết quả được xem và xử trí',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Joint Commission NPSG.02.03.01 và ISO 15189: quy trình văn bản, không mốc phút cố định, hồ sơ truyền đạt', () => {
    for (const s of [
      'NPSG.02.03.01',
      'ai báo cho ai',
      'đánh giá tính kịp thời của việc báo cáo',
      'không đặt một con số phút cố định',
      'ISO 15189:2022',
      'báo cáo sửa đổi phải ghi lý do',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('AHRQ kết quả chờ và Epic, Oracle Health, MEDITECH, TrakCare ghi rõ giới hạn bằng chứng', () => {
    for (const s of [
      'khoảng 11% xét nghiệm vi sinh nội trú có kết quả sau xuất viện',
      'In Basket',
      'xem xét không đồng nghĩa xác nhận tiếp nhận',
      'Message Center',
      'chưa thấy bằng chứng công khai kiểm chứng được về cơ chế khép kín kết quả nguy kịch',
      'kết quả chưa ký trong TrakCare',
      'chưa xác minh gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, FPT, Viettel ghi rõ giới hạn bằng chứng công khai', () => {
    for (const s of [
      'VNPT LIS',
      'VNPT RIS/PACS',
      'FPT.EMR',
      'Viettel HIS và PACS365',
      'chưa thấy bằng chứng công khai',
      'khoảng trống thật để làm khác biệt',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Luật 15/2023 Điều 69, TT13/2025, TT46 hết hiệu lực, TCCS 01:2026, dữ liệu nhạy cảm', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'Điều 69 quy định hồ sơ bệnh án phải được lưu giữ và giữ bí mật',
      'Thông tư 13/2025/TT-BYT ngày 06/6/2025',
      'hiệu lực từ ngày 21/7/2025',
      'không trích Thông tư 46/2018/TT-BYT như căn cứ đang áp dụng',
      'Thông tư 54/2017/TT-BYT ngày 29/12/2017',
      'Quyết định 3757/QĐ-BYT ngày 01/12/2026',
      'TCCS 01:2026/BYT',
      'thông báo kịp thời kết quả xét nghiệm ở ngưỡng báo động',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
      'tình trạng sức khỏe là dữ liệu cá nhân nhạy cảm',
      'Nghị định 13/2023/NĐ-CP hết hiệu lực từ ngày 01/01/2026',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 chủ sở hữu, nguy kịch leo thang, kết quả chờ, sửa đổi; P1/P2 chống mệt mỏi cảnh báo', () => {
    for (const s of [
      'Sổ chủ sở hữu kết quả và trạng thái khép kín',
      'Báo kết quả nguy kịch có xác nhận và leo thang theo thời gian',
      'Sổ kết quả chờ khi ra viện và chuyển tiếp chăm sóc',
      'Kết quả sửa đổi mở lại vòng khép kín',
      '100% kết quả bất thường cần xử trí có chủ sở hữu hiện tại',
      '0 kết quả bị đóng chỉ bằng thao tác xác nhận tiếp nhận',
      'Chống mệt mỏi cảnh báo và xác nhận hàng loạt',
      'Thông báo kết quả cho người bệnh đúng mức nguy hiểm',
      'Bảng điều hành chất lượng khép kín kết quả',
      'Kiểm tra hồ sơ tự động đối với chuỗi khép kín',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
    expect(doc).toContain('P1');
    expect(doc).toContain('P2');
  });

  it('mẫu 3 một xanh #003087, senior tự phê duyệt, nguồn A/B/C, không CJK, có residual', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('nền trắng nghiêm túc');
    expect(doc).toContain('Quyết định senior tự phê duyệt');
    for (const s of ['[A1]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain(
      'quản trị khép kín kết quả cận lâm sàng, kết quả nguy kịch, kết quả chờ khi ra viện và kết quả sửa đổi',
    );
    expect(doc.length).toBeGreaterThan(8000);
  });
});
