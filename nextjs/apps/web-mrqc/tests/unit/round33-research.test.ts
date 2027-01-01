import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round33-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 33 nghiên cứu bảo toàn tính toàn vẹn hồ sơ web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và ranh giới trung thực với vòng 13 và vòng 14', () => {
    expect(doc).toContain('`77198eeac`');
    expect(doc).toContain('`dot-mrqc-r33-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 13 đã làm quản trị ký xác nhận điện tử');
    expect(doc).toContain('Vòng 14 đã làm hồ sơ không giấy');
    expect(doc).toContain('kỹ thuật bảo toàn tính toàn vẹn sau khi ký');
    expect(doc).toContain('chữ ký số chỉ chứng minh được tại thời điểm ký');
  });

  it('neo hiện trạng: chưa băm cố định, chưa chuỗi băm, chưa dấu thời gian, chưa WORM', () => {
    for (const s of [
      'chưa có thực thể giá trị băm cố định theo tài liệu hay theo hồ sơ',
      'chưa có chuỗi băm nối phiên bản',
      'chưa có dấu thời gian tin cậy gắn hồ sơ',
      'chưa có trạng thái WORM hay khóa đối tượng lưu trữ',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
      'MD5 đã bị phá về kháng va chạm',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('OAIS, PREMIS, PAdES: băm lúc nhập kho, sự kiện bảo toàn, LTV gia hạn được', () => {
    for (const s of [
      'Mô hình tham chiếu OAIS (ISO 14721)',
      'siêu dữ liệu bảo toàn PREMIS',
      'toàn vẹn là bit không đổi',
      'ETSI EN 319 142 (PAdES)',
      'B-LTA thêm dấu thời gian lưu trữ',
      'dấu thời gian tin cậy RFC 3161',
      'PDF/A (ISO 19005)',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: bằng chứng mỏng, không suy diễn', () => {
    for (const s of [
      'Không suy diễn tính năng chưa thấy',
      'không phải tài liệu gốc của Epic hay MEDITECH',
      'Chưa cho thấy băm cố định theo tài liệu',
      'chỉ kết luận phần công khai chưa cho thấy',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS, DICOM, WORM: tính liên tục số, mất mát trong di trú, hai chế độ khóa', () => {
    for (const s of [
      'tính liên tục số',
      'di trú giữ định dạng gốc là mặc định',
      'hầu hết mất mát xảy ra trong lúc di trú',
      'không xóa bản nguồn cho tới khi bản đích được kiểm chứng',
      'WORM chế độ tuân thủ mới chống được cả quản trị viên bị chiếm quyền',
      'dữ liệu đang điều trị và môi trường kiểm thử tuyệt đối không khóa chế độ tuân thủ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: giao dịch điện tử, dịch vụ tin cậy, bệnh án điện tử, đều chưa xác minh gốc', () => {
    for (const s of [
      'Luật Giao dịch điện tử số 20/2023/QH15',
      'Nghị định số 23/2025/NĐ-CP',
      'chứng thực thông điệp dữ liệu (gồm lưu trữ và xác nhận tính toàn vẹn)',
      'Thông tư số 13/2025/TT-BYT',
      'Thông tư số 33/2025/TT-BYT',
      'Luật Lưu trữ năm 2024',
      'chưa xác minh gốc',
      'Không trình bày hạn nội bộ, lịch kiểm tra băm hay chu kỳ gia hạn dấu thời gian đề xuất như yêu cầu pháp luật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: công bố ký số và lưu trữ, chưa công bố băm, LTV, WORM', () => {
    for (const s of [
      'VNPT EMR công bố',
      'FPT.EMR công bố',
      'Viettel Digital Hospital công bố',
      'Cả ba hãng chưa công bố cơ chế băm cố định và kiểm tra định kỳ',
      'Không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: gói lưu trữ, băm hai thuật toán, chuỗi băm, gia hạn dấu thời gian', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Gói lưu trữ là đơn vị chứng cứ, không phải từng tệp rời',
      'Băm cố định hai thuật toán, kiểm tra theo lịch, sai lệch là sự cố',
      'Chuỗi băm nối phiên bản và sự kiện',
      'gia hạn trước khi hết vòng đời',
      'Quá hạn gia hạn là lỗi vận hành nghiêm trọng',
      'MD5 và SHA-1 bị cấm dùng cho toàn vẹn hồ sơ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('WORM, di trú, linh hoạt thuật toán, MRQC kiểm chứng độc lập', () => {
    for (const s of [
      'WORM chế độ tuân thủ cho hồ sơ đã đóng, tách khỏi hệ đang điều trị',
      'Di trú định dạng và di trú hệ thống: giữ bản gốc, đối soát hai đầu, ghi sự kiện',
      'Linh hoạt thuật toán là yêu cầu thiết kế, không phải việc của tương lai',
      'MRQC là bên kiểm chứng độc lập, không sửa hồ sơ để cho khớp',
      'không có quyền sửa nội dung, sửa băm tham chiếu hay gỡ khóa WORM',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kê băm hai thuật toán khi đóng hồ sơ',
      'Gói lưu trữ bất biến và kho WORM chế độ tuân thủ',
      'Lịch gia hạn dấu thời gian lưu trữ và cảnh báo quá hạn',
      'Màn hình kiểm chứng toàn vẹn cho MRQC',
      'Bảng chỉ số bảo toàn',
      'Diễn tập khôi phục và kiểm chứng chứng cứ',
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
    for (const s of ['[A1]', '[A3]', '[B4]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('bảo toàn tính toàn vẹn hồ sơ bệnh án điện tử qua nhiều thập kỷ');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
