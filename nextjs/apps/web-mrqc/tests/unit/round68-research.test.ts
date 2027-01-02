import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round68-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 68 nghiên cứu chất lượng hồ sơ truyền máu web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 39, 59', () => {
    expect(doc).toContain('`c98efe757`');
    expect(doc).toContain('`dot-mrqc-r68-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 68/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('truyền máu không phải chủ đề mới của web-mrqc');
    expect(doc).toContain('không đo bằng số phiếu truyền máu đã ký');
  });

  it('neo hiện trạng: chỉ định, hòa hợp, truy vết theo lô, phản ứng, đồng thuận, bàn giao, kết cục', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ truyền máu đối soát chéo bốn nguồn',
      'chưa có kiểm tra chỉ định gồm hemoglobin và xét nghiệm trước truyền',
      'chưa có kiểm tra nhóm máu và xét nghiệm hòa hợp gồm định nhóm hai lần độc lập',
      'chưa có kiểm tra truy vết đơn vị máu theo lô gồm mã đơn vị duy nhất',
      'chưa có kiểm tra phản ứng truyền máu gồm phân loại phản ứng',
      'chưa có kiểm tra đồng thuận và từ chối gồm lợi ích, nguy cơ ngắn hạn và dài hạn',
      'chưa có kiểm tra bàn giao truyền máu gồm bàn giao giữa ngân hàng máu và khoa lâm sàng',
      'chưa có kiểm tra kết cục gồm đáp ứng hemoglobin và lâm sàng sau truyền',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: quét mã, số phận cuối, TAR, ISBT 128', () => {
    for (const s of [
      'mô đun Blood Product Administration Module, gọi tắt BPAM',
      'ký xác nhận hai người trước truyền được hoàn thành trong Epic thay vì trên giấy',
      'tuân thủ ba chỉ số ghi chép định danh người bệnh',
      'cải thiện lên trên 96 phần trăm',
      'theo dõi điện tử máu và chế phẩm máu từ tiếp nhận tới số phận cuối',
      'máu chéo mẫu, máu chéo điện tử',
      'Transfusion Administration Record cập nhật mọi dữ liệu liên quan truyền máu theo thời gian thực',
      'chuẩn mã hóa ISBT 128',
      'cắt giảm 75 phần trăm thời gian tiếp nhận và ghi nhận chế phẩm máu',
    ]) expect(doc).toContain(s);
  });

  it('NHS SHOT, SaBTO, NICE, AABB: họ lỗi, đồng thuận từng chế phẩm, ngưỡng', () => {
    for (const s of [
      'SHOT là chương trình giám sát nguy cơ truyền máu độc lập của Vương quốc Anh',
      '83,1 phần trăm lỗi được báo cáo là hoàn toàn phòng tránh được',
      'hướng dẫn SaBTO phê duyệt ngày 4 tháng 6 năm 2025',
      'nếu đồng thuận một số chế phẩm mà không đồng thuận chế phẩm khác thì phải ghi trong cả hồ sơ lâm sàng và hồ sơ phòng xét nghiệm truyền máu',
      'Tuyên bố chất lượng NICE yêu cầu người có thể cần truyền máu hoặc đã truyền máu được cung cấp thông tin bằng lời và văn bản',
      'hồng cầu cho người lớn nằm viện khi hemoglobin dưới 7,0 g/dL',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Thông tư 26/2013, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Thông tư 26/2013/TT-BYT ngày 16 tháng 9 năm 2013 hướng dẫn hoạt động truyền máu',
      'có thể truy tìm túi máu từ mẫu máu và ngược lại',
      'chưa xác minh gốc từng điều của Thông tư 26/2013/TT-BYT',
      'chưa xác minh gốc từng điều của Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'Không trình bày điều khoản, ngưỡng hemoglobin, thời hạn hiệu lực mẫu',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT, HiTechCloud và khoảng trống công bố', () => {
    for (const s of [
      'quản lý máu và chế phẩm máu trong nhóm tính năng bổ sung nâng cao',
      'phân hệ quản lý vật tư, thiết bị y tế, máu và chế phẩm máu, xét nghiệm',
      'HiTechCloud, công bố mô đun Blood Bank quản lý toàn chuỗi máu',
      'mọi đơn vị máu truy vết được hai chiều từ người hiến tới người nhận',
      'chưa thấy hãng nào công bố lớp kiểm soát chất lượng hồ sơ truyền máu đối soát chéo bốn nguồn',
      'công bố tiếp thị của hãng và bài tổng hợp thứ cấp, chưa phải bằng chứng độc lập',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: bốn nguồn, số phận cuối, truy vết hai chiều, bàn giao xác nhận', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'senior tự phê duyệt 9 quyết định',
      'Chuỗi truyền máu đối soát chéo bốn nguồn là đơn vị chấm, không phải phiếu truyền máu',
      'Mọi đơn vị máu đã cấp phải có số phận cuối xác định',
      'Truy vết theo lô phải chạy được cả hai chiều trong một lần tra cứu',
      'Chỉ định chấm theo hemoglobin kèm lâm sàng và ngưỡng nhóm người bệnh',
      'Sàng lọc kháng thể dương tính mà vẫn máu chéo điện tử là lỗi chặn',
      'Đồng thuận và từ chối ghi theo từng chế phẩm, hiện ở cả hồ sơ lâm sàng và ngân hàng máu',
      'Bàn giao truyền máu chỉ khép kín khi người nhận xác nhận đã nhận đơn vị',
      'MRQC chỉ kiểm tra và đối soát hồ sơ truyền máu, không điều hành ngân hàng máu và không quyết định thay lâm sàng',
    ]) expect(doc).toContain(s);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng đối soát chuỗi truyền máu theo đơn vị máu',
      'Chỉ định và hòa hợp',
      'Truy vết theo lô',
      'Đồng thuận và từ chối',
      'Phản ứng truyền máu',
      'Bàn giao truyền máu',
      'Kết cục và truy ngược',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[B1]','[B2]','[B3]','[B4]','[B5]','[B6]','[B7]','[A8]','[A9]','[A10]','[B11]','[C12]','[C13]','[C14]','[C15]','[C16]','[C17]','[C18]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ truyền máu');
    expect(doc.length).toBeGreaterThan(12000);
  });
});
