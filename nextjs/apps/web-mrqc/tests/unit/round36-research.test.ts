import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round36-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 36 nghiên cứu đối soát thuốc web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-35', () => {
    expect(doc).toContain('`8216582fc`');
    expect(doc).toContain('`dot-mrqc-r36-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng đối soát thuốc như một đối tượng chất lượng độc lập',
    );
  });

  it('neo hiện trạng: chưa đối soát, chưa BPMH, chưa phân loại chênh lệch', () => {
    for (const s of [
      'chưa có màn hình đối soát thuốc',
      'chưa có danh sách tiền sử dùng thuốc tại nhà có cấu trúc',
      'chưa có phân loại chênh lệch có chủ đích và không chủ đích',
      'chưa có chỉ số chất lượng đối soát thuốc',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('khung WHO, Joint Commission, NICE: 24 giờ, từng chênh lệch phải giải quyết', () => {
    for (const s of [
      'NPSG.03.06.01',
      'đối soát trong vòng 24 giờ',
      'mọi thuốc đều có quyết định và mọi chênh lệch đều được phân loại',
      'thuốc không kê đơn và thuốc bổ sung',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic và Oracle Health: chấp nhận thủ công, không đối soát khi chưa có BPMH', () => {
    for (const s of [
      'một danh sách thuốc duy nhất',
      'phải làm trước đối soát nhập viện',
      'công cụ đối soát không mở được cho tới khi tiền sử thuốc đã ghi đầy đủ',
      'mọi thuốc phải được đối soát trước khi ký',
      'tiếp tục hàng loạt',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('MEDITECH và TrakCare: chỉ báo trạng thái, một danh sách thuốc, bằng chứng mỏng', () => {
    for (const s of [
      'chỉ báo trên bảng trạng thái',
      'một danh sách thuốc duy nhất xuyên môi trường',
      'đối soát và lập kế hoạch thuốc',
      'chỉ kết luận phần công khai chưa cho thấy',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: chưa xác minh gốc từng điều, Thông tư 23/2011 neo BPMH', () => {
    for (const s of [
      'Thông tư số 23/2011/TT-BYT',
      'liệt kê các thuốc người bệnh đã dùng trước khi nhập viện trong vòng 24 giờ',
      'chưa xác minh gốc từng điều',
      'Không trình bày ngưỡng 24 giờ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT chưa công bố đối soát thuốc', () => {
    for (const s of [
      'VNPT HIS',
      'Viettel EMR',
      'FPT.eHospital',
      'Cả ba hãng chưa công bố chi tiết đối soát thuốc',
      'Không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: quyết định từng thuốc, BPMH hai nguồn, tạm ngừng có hạn', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Đối soát thuốc là quyết định cho từng thuốc, không phải dấu tích hoàn thành',
      'từ ít nhất hai nguồn',
      'chưa khai thác không bao giờ hiển thị như không dị ứng',
      'Thuốc tạm ngừng là một cam kết có hạn',
      'Nút tiếp tục hàng loạt bị cấm',
      'chênh lệch không chủ đích trên một trăm người bệnh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Màn hình đối soát ba cột',
      'Biểu mẫu BPMH có cấu trúc',
      'Bảng chỉ số đối soát thuốc cho MRQC',
      'Nhận danh sách thuốc từ cơ sở khác',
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
    for (const s of ['[A1]', '[A3]', '[B4]', '[C5]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng đối soát thuốc tại các điểm chuyển tiếp chăm sóc');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
