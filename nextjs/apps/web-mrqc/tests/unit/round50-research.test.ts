import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round50-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 50 nghiên cứu chất lượng hồ sơ xạ trị web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-49', () => {
    expect(doc).toContain('`67e9957af`');
    expect(doc).toContain('`dot-mrqc-r50-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ xạ trị ung thư như một đối tượng chất lượng độc lập',
    );
    expect(doc).toContain('không đo bằng số buổi đã thanh toán');
  });

  it('neo hiện trạng: chưa chỉ định, chưa thể tích đích, chưa phân liều, chưa độc tính', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ xạ trị ung thư',
      'chưa có kiểm tra chỉ định xạ trị',
      'chưa có kiểm tra mô phỏng và cố định',
      'chưa có kiểm tra vẽ thể tích đích và cơ quan nguy cấp',
      'chưa có kiểm tra kế hoạch và liều phân đoạn',
      'chưa có kiểm tra từng phân liều đã chiếu',
      'chưa có kiểm tra độc tính cấp và muộn',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: hồ sơ toàn viện cạnh hệ chuyên khoa xạ trị', () => {
    for (const s of [
      'Beacon là phân hệ ung bướu và huyết học nằm trong Epic',
      'theo dõi xạ trị cùng các phác đồ hóa trị',
      'Oracle Health Oncology EHR',
      'dòng thời gian ung thư theo thứ tự thời gian',
      'MEDITECH Expanse tại một khoa xạ trị',
      'các hạng mục kỹ thuật điều trị vẫn ở ARIA',
      'TrakCare Oncology hỗ trợ đội ung bướu',
      'kế hoạch hóa trị, xạ trị và chăm sóc chung',
      'không tự điều khiển máy điều trị',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('ARIA, MOSAIQ, NHS và RCR: kiểm chứng độc lập, rà soát đồng cấp thể tích đích', () => {
    for (const s of [
      'ARIA là hệ thông tin ung bướu',
      'lưu lịch sử điều trị gồm liều đã chiếu tới vị trí xác định',
      'kiểm chứng độc lập bởi bác sĩ xạ trị, vật lý y học và kỹ thuật viên xạ trị',
      'sự cố lớn được định nghĩa gồm chỉ định liều xạ trị sai',
      'Royal College of Radiologists về xác định thể tích đích xạ trị và rà soát đồng cấp',
      'rà soát đồng cấp vẽ thể tích và đo liều',
      'bộ dữ liệu xạ trị quốc gia',
      'mắt xích yếu nhất thường là bác sĩ vẽ thể tích đích lâm sàng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: an toàn bức xạ, bệnh án ung bướu, quy trình xạ trị, chưa xác minh gốc', () => {
    for (const s of [
      'Thông tư liên tịch số 13/2014/TTLT-BKHCN-BYT ngày 09 tháng 6 năm 2014',
      'thiết bị xạ trị gồm thiết bị X-quang xạ trị, máy gia tốc tuyến tính',
      'giấy phép tiến hành công việc bức xạ',
      'mẫu Bệnh án Ung bướu mã BA-08',
      'giấy cam kết chấp thuận điều trị bằng hóa trị và xạ trị mã 48/BV2',
      'Quyết định số 1585/QĐ-BYT ngày 03 tháng 6 năm 2026',
      'chưa xác minh gốc từng điều của Thông tư liên tịch 13/2014/TTLT-BKHCN-BYT',
      'chưa xác minh gốc từng điều của Thông tư 32/2023/TT-BYT',
      'chưa xác minh gốc từng điều của Quyết định 1585/QĐ-BYT',
      'Không trình bày giấy phép, liều giới hạn, mẫu biểu hay quy trình kỹ thuật nào như quy định pháp luật đã xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT có bệnh án điện tử, chưa chi tiết chất lượng xạ trị', () => {
    for (const s of [
      'VNPT EMR hỗ trợ số hóa và quản lý bệnh án',
      'bệnh án được tự động khởi tạo theo từng lượt khám',
      'giải pháp bệnh án điện tử EMR phát triển theo quy định chuyên môn của Bộ Y tế',
      'Bệnh viện Ung bướu Thành phố Hồ Chí Minh',
      'chưa công bố chi tiết kiểm soát chất lượng hồ sơ xạ trị',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: đợt là đơn vị chấm, rà soát đồng cấp, liều thực nhận, tóm tắt cuối đợt', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Đợt xạ trị là đơn vị chấm, không phải buổi chiếu',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không điều khiển máy và không lập kế hoạch',
      'Vẽ thể tích đích phải có rà soát đồng cấp ghi nhận được',
      'Kế hoạch chiếu phải là phiên bản đã phê duyệt và đã kiểm tra độc lập',
      'Liều thực nhận quan trọng hơn liều chỉ định',
      'Độc tính phải ghi theo thang, theo cơ quan và theo thời gian',
      'Tóm tắt cuối đợt là sản phẩm bắt buộc cho tương lai',
      'An toàn bức xạ là cổng hồ sơ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra đợt xạ trị',
      'Chỉ định, đồng thuận và mô phỏng',
      'Vẽ thể tích đích và rà soát đồng cấp',
      'Kế hoạch, liều phân đoạn và kiểm tra độc lập',
      'Từng phân liều đã chiếu đối soát chỉ định',
      'Liều tích lũy và tái xạ trị',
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
    for (const s of ['[C1]', '[C4]', '[B7]', '[A9]', '[B10]', '[C12]', '[C15]', '[C17]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ xạ trị ung thư');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
