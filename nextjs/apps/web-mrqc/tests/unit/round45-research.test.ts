import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round45-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 45 nghiên cứu chất lượng liên thông dữ liệu web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-44', () => {
    expect(doc).toContain('`fb83c8311`');
    expect(doc).toContain('`dot-mrqc-r45-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng của chính gói dữ liệu liên thông giữa các cơ sở như một đối tượng chất lượng độc lập',
    );
    expect(doc).toContain('đã gửi không đồng nghĩa đã liên thông thành công');
  });

  it('neo hiện trạng: chưa gói dữ liệu, chưa ánh xạ, chưa nguồn gốc, chưa xác nhận tiếp nhận', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng gói dữ liệu chuyển tuyến và liên thông',
      'chưa có kiểm tra ánh xạ thuật ngữ',
      'chưa có truy vết nguồn gốc dữ liệu',
      'chưa có vòng đời xác nhận tiếp nhận',
      'chưa có kiểm tra lan truyền sửa đổi và hủy bỏ sau khi đã gửi',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: trao đổi theo chuẩn, nhập và đối soát', () => {
    for (const s of [
      'Epic công bố Care Everywhere là nền tảng liên thông',
      'Oracle Health công bố mạng thông tin y tế của hãng là mạng trao đổi đủ điều kiện theo khung TEFCA',
      'MEDITECH công bố Traverse Exchange là mạng trao đổi thông tin y tế toàn quốc',
      'hợp nhất, khử trùng lặp và tổ chức dữ liệu',
      'TrakCare và HealthShare của InterSystems chạy trên nền IRIS for Health',
      'tài liệu đọc được nhưng không nhập được ở mức trường là chất lượng liên thông thấp',
      'Chỉ kết luận phần công khai cho thấy hướng sản phẩm',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS, IHE và FHIR Provenance: đúng người, đúng nghĩa, nguồn gốc dữ liệu', () => {
    for (const s of [
      'GP Connect Access Record dạng FHIR',
      'Summary Care Record dạng FHIR R4',
      'kiểm thử lâm sàng là bảo đảm liên thông an toàn',
      'Hồ sơ tích hợp XDS.b của IHE',
      'gói gửi mang cả tài liệu lẫn siêu dữ liệu của nó',
      'tài nguyên Provenance là nền tảng để đánh giá tính xác thực',
      'tác giả, tổ chức của tác giả, bên truyền, tổ chức của bên truyền',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Thông tư 13/2025, Quyết định 130, Nghị định 13/2023, chưa xác minh gốc', () => {
    for (const s of [
      'Thông tư số 13/2025/TT-BYT ngày 06 tháng 6 năm 2025 hướng dẫn triển khai hồ sơ bệnh án điện tử',
      'đầy đủ thông tin theo Chương X Thông tư số 32/2023/TT-BYT',
      'Quyết định số 130/QĐ-BYT ngày 18 tháng 01 năm 2023',
      'Nghị định số 13/2023/NĐ-CP ngày 17 tháng 4 năm 2023 về bảo vệ dữ liệu cá nhân',
      'dữ liệu cá nhân nhạy cảm',
      'chưa xác minh gốc từng điều',
      'Không trình bày định dạng, thời hạn, danh mục hay cơ chế đồng thuận nào như quy định pháp luật đã xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT có nền tảng liên thông, chưa chi tiết chất lượng gói', () => {
    for (const s of [
      'VNPT công bố phần mềm hồ sơ sức khỏe cá nhân VNPT HSSK',
      'Viettel công bố nền tảng hồ sơ sức khỏe cá nhân',
      'FPT IS công bố FPT.EMR Cloud phát triển theo tiêu chuẩn quốc tế HL7 FHIR, SNOMED CT, LOINC và ICD-10',
      'chưa công bố chi tiết kiểm soát chất lượng gói dữ liệu chuyển tuyến',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: gói dữ liệu là đơn vị chấm, nguồn gốc, xác nhận, xung đột, lan truyền sửa đổi', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Gói dữ liệu liên thông và từng mục dữ liệu trong gói là đơn vị chấm',
      'Dữ liệu có cấu trúc và có mã danh mục dùng chung mới tính là liên thông đầy đủ',
      'Mỗi mục dữ liệu phải có nguồn gốc gồm tác giả, tổ chức của tác giả, bên truyền',
      'Xác nhận tiếp nhận có bốn nấc đã nhận, đã nhập, đã đối soát và bị từ chối kèm lý do',
      'Xung đột dữ liệu giữa nơi gửi và nơi nhận phải do người có thẩm quyền đối soát',
      'Sửa đổi, đính chính và hủy bỏ sau khi gửi phải lan truyền tới mọi nơi đã nhận bản cũ',
      'Chia sẻ tối thiểu theo mục đích',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra gói dữ liệu liên thông',
      'Kiểm tra đầy đủ, đúng chuẩn và ánh xạ thuật ngữ trước khi gửi',
      'Truy vết nguồn gốc và phiên bản gói dữ liệu',
      'Vòng đời xác nhận tiếp nhận và đối soát khi nhập',
      'Lan truyền sửa đổi, đính chính và hủy bỏ sau gửi',
      'Chỉ số chất lượng liên thông theo cặp cơ sở',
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
    for (const s of ['[C1]', '[C3]', '[C4]', '[C6]', '[A8]', '[A11]', '[C12]', '[C19]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('chất lượng hồ sơ bệnh án điện tử khi chuyển tuyến');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
