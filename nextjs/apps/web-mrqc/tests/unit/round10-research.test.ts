import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round10-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 10 nghiên cứu quản trị toàn vẹn định danh người bệnh và đối soát liên thông hồ sơ web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1 tới vòng 9', () => {
    expect(doc).toContain('`60d77db5b`');
    expect(doc).toContain('`dot-mrqc-r10-researchb`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('Vòng 10 không lặp lại');
  });

  it('đặt vấn đề: trùng, chồng chéo, phủ chồng, tài liệu mồ côi, hợp nhất tách ẩu', () => {
    for (const s of [
      'trùng hồ sơ trong cùng một hệ thống',
      'chồng chéo định danh giữa các hệ thống',
      'phủ chồng hai người vào một mã',
      'tài liệu mồ côi và tài liệu gắn sai chỗ',
      'hợp nhất và tách hồ sơ làm ẩu',
      'lỗi nguy hiểm nhất',
      'thuật toán chỉ đề xuất cặp nghi trùng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('AHIMA và NHS PDS: định nghĩa lỗi, tỷ lệ trùng, số định danh quốc gia, hồ sơ lẫn', () => {
    for (const s of [
      'AHIMA',
      'liên kết là xác định cứng',
      'tỷ lệ trùng trung bình bệnh viện khoảng 10%',
      'chưa xác minh gốc từ ấn phẩm AHIMA hiện hành',
      'Personal Demographics Service',
      'hồ sơ lẫn là một số NHS bị hai hay nhiều người bệnh dùng chung',
      'có số quốc gia không tự động hết trùng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic và Oracle: hàng đợi trùng, điểm trọng số, so sánh song song, tách hợp nhất', () => {
    for (const s of [
      'Epic',
      'hàng đợi trùng tiềm năng gom cặp theo trọng số điểm',
      'đánh dấu không phải trùng',
      'chưa xác minh gốc của Epic',
      'Oracle',
      'xem dữ liệu trùng song song',
      'lịch sử hợp nhất',
      'chưa xác minh gốc rằng mọi triển khai Oracle Health Millennium',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('MEDITECH, HL7 FHIR, TrakCare và hãng Việt Nam ghi rõ giới hạn bằng chứng gốc', () => {
    for (const s of [
      'MEDITECH',
      'sự kiện ADT A40 hợp nhất danh sách định danh người bệnh',
      'thao tác hợp nhất người bệnh của FHIR',
      'InterSystems TrakCare',
      'chưa xác minh gốc của InterSystems',
      'VNPT HIS',
      'Viettel HIS',
      'FPT.eHospital',
      'chưa thấy bằng chứng công khai kiểm chứng được ở VNPT HIS, Viettel HIS và FPT.eHospital',
      'HIS, LIS, RIS-PACS, EMR',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: TT13/2025 số định danh, Luật 15/2023 Điều 69, Luật 91/2025', () => {
    for (const s of [
      'Thông tư 13/2025/TT-BYT',
      'kết nối thông tin hồ sơ bệnh án điện tử với số định danh cá nhân',
      'chậm nhất 30/9/2025',
      'hoàn thành chậm nhất 31/12/2026',
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'Điều 69',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
      'tình trạng sức khỏe vào dữ liệu cá nhân nhạy cảm',
      'chưa xác minh văn bản gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 sổ định danh, phòng ngừa, hàng đợi bốn loại, hợp nhất, tách, lan truyền', () => {
    for (const s of [
      'Sổ định danh chuẩn và không gian mã',
      'Phòng ngừa trùng tại tiếp đón, tìm trước khi tạo mới',
      'Hàng đợi đối soát định danh phân loại bốn loại lỗi',
      'Hợp nhất có kiểm soát, không xóa cứng',
      'Tách hồ sơ phủ chồng như sự cố',
      'Lan truyền và đối soát sau hợp nhất, tách',
      '0 mã đã đóng được cấp lại cho người khác',
      '0 hợp nhất tự động ở vùng xám',
      '0 giao dịch đóng khi còn hệ thống chưa xác nhận',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 chỉ số, thuật toán hai lớp, mã tạm; P2 gợi ý, liên cơ sở, kiểm toán', () => {
    for (const s of [
      'Chỉ số toàn vẹn định danh theo định nghĩa cố định',
      'Thuật toán khớp hai lớp và hiệu chuẩn ngưỡng',
      'Định danh tạm cấp cứu, sơ sinh và người chưa có số định danh',
      'cảnh báo anh chị em sinh đôi',
      'Gợi ý đối soát bằng trí tuệ nhân tạo và bằng chứng bổ sung',
      'Trí tuệ nhân tạo không tự hợp nhất, không tự tách',
      'Liên thông định danh liên cơ sở và chuẩn trao đổi',
      'Kiểm toán toàn vẹn định danh định kỳ và diễn tập phủ chồng',
    ]) {
      expect(doc).toContain(s);
    }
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
    expect(doc).toContain('một người bệnh một định danh chuẩn');
    for (const s of ['[A1]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('toàn vẹn định danh người bệnh');
    expect(doc.length).toBeGreaterThan(8000);
  });
});
