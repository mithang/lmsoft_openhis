import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round19-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 19 nghiên cứu đóng vòng kiểm tra hồ sơ web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1 tới vòng 18', () => {
    expect(doc).toContain('`283bb1b24`');
    expect(doc).toContain('`dot-mrqc-r19-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 19 không lặp lại mười tám chủ đề đó');
  });

  it('bằng chứng tại gốc: PASS mã nguồn khác PASS live, loại trừ chưa có quy trình, dữ liệu giả chưa có vòng đời', () => {
    for (const s of [
      'PASS mức mã nguồn chưa phải PASS live',
      '56 route chết tại gốc của web-base-hosp',
      'endpoint DCWriter chết của mục 9',
      'dữ liệu giả đánh dấu ZZFAKE',
      'kiểm tra không còn dữ liệu giả trước go-live',
      'không mục nào được đóng bằng cách hạ chuẩn bằng chứng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare ghi rõ giới hạn bằng chứng thứ cấp', () => {
    for (const s of [
      'Epic, Oracle Health (Cerner) và MEDITECH',
      'không còn lỗi an toàn người bệnh đang mở khi go-live',
      'kiểm thử chấp nhận người dùng (UAT)',
      'cái gì ngoài phạm vi một cách tường minh',
      'TrakCare và MEDITECH Expanse',
      'tiêu chí chấp nhận cho từng quy trình trước khi chuyển đổi',
      'Chưa xác minh gốc quy trình nghiệm thu nội bộ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS: tiêu chí go-live ba cấp, DCB0160 rủi ro còn lại, bằng chứng bàn giao theo môi trường', () => {
    for (const s of [
      'tiêu chí đo được ở ba cấp',
      'DCB0160',
      'rủi ro còn lại phải được ghi nhận và chấp nhận',
      'demo chạy được không phải bằng chứng nghiệm thu',
      'bằng chứng phải ghi rõ đến từ môi trường nào',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('dữ liệu giả lập: môi trường chưa từng chứa dữ liệu thật, tài khoản theo vai trò, đặt lại dữ liệu', () => {
    for (const s of [
      'môi trường chưa từng chứa thông tin sức khỏe được bảo vệ',
      'mỗi vai trò một tài khoản kiểm thử riêng',
      'đặt lại dữ liệu giữa các lần chạy',
      'không bao giờ lấy hồ sơ thật khử nhận dạng vội',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, Viettel, FPT ghi rõ tuyên bố của hãng', () => {
    for (const s of [
      'VNPT HIS và VNPT EMR',
      'Viettel HIS và bệnh án điện tử Viettel',
      'hơn 200 bệnh viện',
      'FPT.EMR',
      'không dùng làm mốc cam kết',
      'hồ sơ nghiệm thu truy vết được',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: TT13/2025, Điều 69, dữ liệu nhạy cảm 91/2025 và Nghị định 356/2025', () => {
    for (const s of [
      'Thông tư 13/2025/TT-BYT ngày 06/6/2025',
      'hiệu lực từ ngày 21/7/2025',
      'truy xuất hồ sơ phục vụ kiểm tra và thanh tra',
      'Điều 69 quy định hồ sơ bệnh án phải được lưu giữ và giữ bí mật',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị định 356/2025/NĐ-CP',
      'tình trạng sức khỏe là dữ liệu cá nhân nhạy cảm',
      'máy chủ thử nghiệm chứa bản sao dữ liệu thật là một bề mặt rủi ro pháp lý',
      'chưa xác minh gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định đóng vòng: bằng chứng bốn tầng, loại trừ năm yếu tố, kiểm thử ghi vòng đời khép kín', () => {
    for (const s of [
      'Bằng chứng nghiệm thu phân bốn tầng',
      'không tầng nào được suy diễn từ tầng dưới',
      'quyết định phê duyệt ghi đủ năm yếu tố',
      'Trạng thái ghi là loại trừ có căn cứ, không ghi PASS',
      'Nếu chưa có phê duyệt, mục giữ nguyên BLOCKED',
      'Kiểm thử ghi chỉ trên dữ liệu giả lập có vòng đời khép kín',
      'Không kiểm thử ghi trên hồ sơ thật',
      'không tự tuyên bố sẵn sàng go-live tại bệnh viện thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 sổ bằng chứng, P1 UAT và hồ sơ an toàn, P2 bộ sinh dữ liệu giả', () => {
    for (const s of [
      'Sổ bằng chứng nghiệm thu theo mục',
      'Mẫu quyết định loại trừ có phê duyệt',
      'Quy chuẩn ca kiểm thử ghi trên dữ liệu giả lập',
      'Kịch bản UAT theo vai trò kiểm soát chất lượng',
      'Hồ sơ an toàn và rủi ro còn lại của cổng kiểm soát chất lượng',
      'Môi trường kiểm thử ghi tách khỏi trình diễn',
      'Bộ sinh dữ liệu giả lập hồ sơ theo chuyên khoa',
      'Bảng điều khiển nghiệm thu cho bệnh viện',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
    expect(doc).toContain('P1');
    expect(doc).toContain('P2');
  });

  it('mẫu 3 một xanh #003087, senior tự phê duyệt, nguồn B/C, không CJK, có residual', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('nền trắng nghiêm túc');
    expect(doc).toContain('Quyết định senior tự phê duyệt');
    for (const s of ['[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain(
      'đóng vòng kiểm tra hồ sơ bằng bằng chứng nghiệm thu phân tầng, loại trừ tính năng không khả thi có phê duyệt và kiểm thử ghi trên dữ liệu giả lập',
    );
    expect(doc.length).toBeGreaterThan(8000);
  });
});
