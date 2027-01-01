import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round32-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 32 nghiên cứu phân đoạn nội dung nhạy cảm web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và khác biệt với ba mươi mốt vòng trước', () => {
    expect(doc).toContain('`99820a6de`');
    expect(doc).toContain('`dot-mrqc-r32-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Chưa vòng nào lấy phân đoạn nội dung nhạy cảm bên trong một hồ sơ làm chủ đề');
    expect(doc).toContain('quản trị chỉ số chất lượng cấp khoa và bệnh viện');
    expect(doc).toContain('kiểm tra đồng thời trước xuất viện và trước thanh toán là vòng 4');
    expect(doc).toContain('che đoạn, không khóa cả hồ sơ');
  });

  it('neo hiện trạng: chưa nhãn bảo mật, chưa danh mục nhạy cảm, chưa che đoạn', () => {
    for (const s of [
      'chưa có thực thể nhãn bảo mật theo tài liệu',
      'chưa có danh mục nội dung nhạy cảm',
      'chưa có cơ chế che đoạn ghi chép theo mục đích sử dụng',
      'chưa có đồng ý tiết lộ chọn lọc',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic: lớp nhạy cảm chồng lên vai trò, che thay vì cấm, phá kính có thông báo', () => {
    for (const s of [
      'phần nhạy cảm bị che hoặc ẩn',
      'phá kính khẩn cấp',
      'thông báo ngay cho cán bộ phụ trách quyền riêng tư',
      'không phải tài liệu gốc của hãng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Oracle Health, MEDITECH, TrakCare và hãng Việt Nam: bằng chứng mỏng, không suy diễn', () => {
    for (const s of [
      'Không suy diễn tính năng chưa thấy',
      'Chưa cho thấy phân đoạn theo đoạn văn',
      'Cả ba hãng chưa công bố cơ chế phân đoạn nội dung nhạy cảm theo đoạn',
      'Không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('DS4P và Part 2: nhãn đi cùng dữ liệu, nhãn không tự thực thi, chống hồ sơ phô mai Thụy Sĩ', () => {
    for (const s of [
      'Resource.meta.security',
      'nhãn chỉ mô tả, không tự thực thi',
      'không bóc nhãn khi chuyển đổi định dạng',
      'hồ sơ bị khoét lỗ',
      'ghi chép tư vấn lưu riêng vẫn cần đồng ý riêng',
      'che câu chuyện, không che nguy cơ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS: hồ sơ tóm tắt phân tầng, đồng ý rõ ràng, danh sách loại trừ nhạy cảm', () => {
    for (const s of [
      'phần thông tin bổ sung chỉ có khi người bệnh đồng ý rõ ràng',
      'danh sách loại trừ nhạy cảm',
      'không tự động đưa vào hồ sơ tóm tắt bổ sung',
      'mọi lượt xem được ghi và kiểm toán',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: luật 2023, Nghị định 13, HIV, Thông tư 13/2025, đều chưa xác minh gốc', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'Nghị định số 13/2023/NĐ-CP',
      'dữ liệu cá nhân nhạy cảm',
      'Luật Phòng, chống HIV/AIDS',
      'Thông tư số 13/2025/TT-BYT',
      'chưa xác minh gốc',
      'Không trình bày hạn nội bộ hay danh mục nhạy cảm đề xuất như yêu cầu pháp luật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: che đoạn, danh mục hai tầng, nhãn đi cùng dữ liệu, an toàn tối thiểu', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Che đoạn, không khóa hồ sơ',
      'Danh mục nhạy cảm hai tầng',
      'Nhãn đi cùng dữ liệu',
      'Thông tin an toàn tối thiểu không bị che khỏi người điều trị trực tiếp',
      'Một phần nội dung được bảo vệ theo quy chế bảo mật hồ sơ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('tiết lộ chọn lọc, phá kính hẹp, MRQC chấm trong vùng che, chống lộ kênh phụ', () => {
    for (const s of [
      'Tiết lộ chọn lọc theo mục đích, đồng ý ghi được và thu hồi được',
      'Phá kính hẹp, có hạn, bị rà soát 100%',
      'tối đa một ca trực',
      'MRQC chấm hồ sơ trong vùng che',
      'không bao giờ trích dẫn nguyên văn đoạn nhạy cảm vào phiếu phản hồi lỗi của vòng 31',
      'Chống lộ qua kênh phụ là yêu cầu bắt buộc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Danh mục hạng mục nhạy cảm có phiên bản',
      'Che đoạn trên mọi màn hình xem hồ sơ và toàn văn',
      'Đồng ý tiết lộ chọn lọc và thu hồi đồng ý',
      'Chấm điểm MRQC trên bản đã che',
      'Bảng chỉ số phân đoạn',
      'Cổng người bệnh xem và quản lý yêu cầu tăng cường bảo vệ',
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
    for (const s of ['[A1]', '[A4]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('phân đoạn nội dung nhạy cảm trong hồ sơ bệnh án');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
