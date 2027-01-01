import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round30-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 30 nghiên cứu sao chép-chuyển tiếp và ghi chép nhân bản web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và khác biệt với hai mươi chín vòng trước', () => {
    expect(doc).toContain('`805bad342`');
    expect(doc).toContain('`dot-mrqc-r30-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('chưa vòng nào lấy sao chép-chuyển tiếp làm chủ đề');
    expect(doc).toContain('sao chép không bị cấm, sao chép không truy nguồn và không xác nhận lại mới bị cấm');
  });

  it('neo hiện trạng: toàn văn một khối, chưa siêu dữ liệu đoạn, chưa phát hiện trùng lặp', () => {
    for (const s of [
      '`ToanVanHoSo` đọc qua BFF `/api/qc/toan-van-ho-so`',
      'không có siêu dữ liệu đoạn văn',
      'Chưa có phát hiện trùng lặp',
      'Chưa có chỉ số phình ghi chép',
      'Chưa có quy trình xử lý lỗi lan truyền',
      'chấm từng văn bản như một bức ảnh tĩnh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('AHIMA và CMS: chính sách, truy nguồn, tái xác thực, kiểm toán, rủi ro toàn vẹn', () => {
    for (const s of [
      'dán nhầm lần khám hoặc nhầm người bệnh',
      'người ghi chép chịu trách nhiệm tính đầy đủ và chính xác',
      'chỉ thành một phần hồ sơ sau quá trình tái xác thực',
      'vẫn phải kiểm toán nếu chức năng sao chép trong hệ thống không tắt được',
      'mã hóa từ thông tin cũ hoặc lỗi thời dẫn tới nâng mã thanh toán',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic: truy nguồn từng ký tự, tỷ lệ sao chép đo được, mẫu biểu giảm sao chép', () => {
    for (const s of [
      '23.630 ghi chép diễn tiến của 460 người ghi',
      'chỉ 18% nội dung tự nhập tay, 50% sao chép và 33% nhập từ mẫu biểu',
      '42% ghi chép nội trú có dùng sao chép-dán',
      '86% ghi chép được rà soát chứa ít nhất một lỗi liên quan nội dung sao chép',
      'giảm trung bình 22% tỷ lệ văn bản sao chép-chuyển tiếp',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Oracle Health, MEDITECH, TrakCare, NHS: dấu vết mạnh, truy nguồn đoạn chưa xác minh', () => {
    for (const s of [
      'Oracle Health tách kiểm toán quyền riêng tư truy cập',
      'MEDITECH có báo cáo kiểm toán và truy vết nhưng độ chi tiết phụ thuộc thế hệ nền tảng',
      'chưa thấy công bố cơ chế phát hiện ghi chép nhân bản',
      'không sao chép-dán toàn bộ chuỗi thư điện tử và tài liệu vào ghi chép diễn tiến',
      'không suy diễn tính năng của ba hãng này',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, Viettel, FPT chưa công bố quản trị sao chép ghi chép', () => {
    for (const s of [
      'hệ thống quản lý hồ sơ bệnh án điện tử FPT.EMR',
      'VNPT EMR mô tả tiếp nhận dữ liệu hồ sơ từ HIS',
      'Viettel công bố giải pháp bệnh án điện tử tích hợp dữ liệu và nghiệp vụ HIS',
      'chưa công bố cơ chế truy nguồn đoạn sao chép',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: TT46/2018, chưa xác minh gốc, dự thảo không làm căn cứ', () => {
    for (const s of [
      'Thông tư số 46/2018/TT-BYT ngày 28/12/2018',
      'chữ ký số của người chịu trách nhiệm nội dung thông tin được nhập vào hồ sơ',
      'thời gian cập nhật tối đa 12 giờ',
      'chưa xác minh gốc',
      'đó là dự thảo chưa ban hành trong nguồn đã đọc nên vòng này không dùng làm căn cứ pháp lý',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: ba nhóm nội dung, người ký chịu trách nhiệm, truy nguồn đoạn', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Không cấm sao chép tuyệt đối, quản trị theo rủi ro',
      'Người ký chịu trách nhiệm toàn bộ văn bản mình ký',
      'Ba nhóm nội dung',
      'nhóm cấm sao chép gồm nội dung của người bệnh khác',
      'Truy nguồn ở mức đoạn văn',
      'Tái xác thực trước ký cho nội dung biến thiên',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('nhân bản theo chuỗi, liên người bệnh là sự cố, chỉ số đào tạo, lỗi lan truyền', () => {
    for (const s of [
      'Phát hiện nhân bản theo chuỗi văn bản',
      'Sao chép liên người bệnh là sự cố, không phải lỗi chấm điểm thường',
      'Chỉ số sao chép dùng để đào tạo, không xếp hạng trừng phạt thô',
      'Truy lỗi lan truyền và đính chính từng văn bản',
      'Kiểm toán sao chép định kỳ hai lớp',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Xem chuỗi văn bản cạnh nhau trong chế độ kiểm tra',
      'Tín hiệu sao chép liên người bệnh và đoạn biến thiên nguyên trạng',
      'Hạng mục chấm sao chép theo ba nhóm nội dung',
      'Bảng chỉ số sao chép theo khoa và tác giả',
      'Truy lỗi lan truyền',
      'Xuất gói bằng chứng kiểm toán sao chép',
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
    for (const s of ['[A1]', '[A3]', '[B1]', '[C2]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain(
      'kiểm soát chất lượng ghi chép sao chép-chuyển tiếp và ghi chép nhân bản',
    );
    expect(doc.length).toBeGreaterThan(9000);
  });
});
