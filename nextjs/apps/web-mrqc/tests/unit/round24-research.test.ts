import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round24-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 24 nghiên cứu quản trị hồ sơ khi HIS/EMR ngừng hoạt động web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và khác biệt với hai mươi ba vòng trước', () => {
    expect(doc).toContain('`b64a0d0c2`');
    expect(doc).toContain('`dot-mrqc-r24-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 24 không lặp lại hai mươi ba chủ đề đó');
  });

  it('neo hiện trạng: chưa có sự kiện ngừng, phiếu giấy, mã tạm, nhập bù, diễn tập', () => {
    for (const s of [
      'Chưa có khái niệm sự kiện ngừng hoạt động như đối tượng kiểm tra riêng',
      'Chưa có quản trị phiếu giấy tạm',
      'Chưa có mã tạm cho người bệnh nhập viện trong lúc mất hệ thống',
      'Chưa có hàng đợi nhập bù và đối soát sau khôi phục',
      'chưa có lịch diễn tập không báo trước',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('SAFER: giấy tám giờ, bản sao chỉ đọc mỗi giờ, mã tạm, diễn tập không báo trước', () => {
    for (const s of [
      'đủ biểu mẫu giấy để chăm sóc người bệnh ít nhất tám giờ',
      'bản sao chỉ đọc',
      'tối ưu ít nhất mỗi giờ',
      'cấp mã hồ sơ tạm duy nhất kèm quy trình đối soát mã tạm',
      'diễn tập không báo trước ít nhất mỗi năm một lần',
      'rà soát sâu mọi sự cố bất ngờ kéo dài trên hai mươi bốn giờ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Joint Commission bốn tuần và NHS phiếu thuốc giấy tới khi nhập bù xong', () => {
    for (const s of [
      'Sentinel Event Alert 67',
      'ngừng hoạt động bốn tuần hoặc hơn',
      'mọi y lệnh chép lại phải được xác thực',
      'tiếp tục dùng phiếu giấy đó cho tới khi hệ thống khôi phục hoàn toàn và nhập bù dữ liệu ghi lùi hoàn tất',
      'quyết định chỉ huy có người chịu trách nhiệm',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: chỉ đọc là mẫu chung, ghi giới hạn', () => {
    for (const s of [
      'Shadow Read-Only cho xem hồ sơ nhưng không ghi được',
      '724Access Downtime Viewer',
      'MEDITECH được nguồn thứ cấp mô tả có High Availability SnapShot',
      'nhân bản gương và chuyển đổi dự phòng',
      'chưa xác minh được từ tài liệu gốc đầy đủ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, Viettel, FPT hạng C, chưa công bố quy trình lâm sàng sự cố', () => {
    for (const s of [
      'VNPT giới thiệu hệ sinh thái y tế số',
      'cả ba hãng chưa công bố quy trình lâm sàng khi HIS/EMR ngừng hoạt động',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: TT13/2025 dự phòng, TT46 mốc giờ không viện dẫn như luật hiện hành', () => {
    for (const s of [
      'Thông tư 13/2025/TT-BYT',
      'bao gồm cả lưu trữ dự phòng',
      'sẵn sàng phục hồi thông tin, dữ liệu',
      'Thông tư 46/2018/TT-BYT',
      'không viện dẫn mốc mười hai, hai mươi bốn giờ như luật hiện hành',
      'chưa xác minh gốc',
      'Nghị định 85/2016/NĐ-CP',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: sự kiện đóng bằng đối soát, ba lớp liên tục, nhập bù ba thời điểm', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Sự kiện ngừng hoạt động là đối tượng kiểm tra riêng trong MRQC, đóng bằng đối soát chứ không bằng máy chủ',
      'Ba lớp liên tục bắt buộc: bản sao chỉ đọc tối thiểu, giấy tạm đánh số, mã tạm có sổ',
      'Nhập bù là bổ sung muộn có nhãn sự cố, giữ ba thời điểm và bản giấy gốc',
      'Cấm ghi lùi im lặng',
      'đối soát đủ một trăm phần trăm phiếu',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hạn đóng vòng, diễn tập, đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'tối đa bốn giờ sau khôi phục kỹ thuật',
      'tối đa hai mươi bốn giờ sau khôi phục kỹ thuật',
      'Diễn tập không báo trước ít nhất mỗi năm một lần, luân phiên ca đêm và cuối tuần',
      'Sổ sự kiện ngừng hoạt động',
      'Bộ biểu mẫu giấy tạm đánh số',
      'Ghi chép ngoại tuyến đọc ghi có đồng bộ',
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
      'quản trị chất lượng hồ sơ khi HIS/EMR ngừng hoạt động, ghi chép giấy tạm, mã tạm, nhập bù và đối soát sau khôi phục',
    );
    expect(doc.length).toBeGreaterThan(9000);
  });
});
