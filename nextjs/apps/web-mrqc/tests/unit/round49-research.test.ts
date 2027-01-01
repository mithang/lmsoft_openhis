import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round49-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 49 nghiên cứu chất lượng hồ sơ ngoại trú web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-48', () => {
    expect(doc).toContain('`1cbd1176d`');
    expect(doc).toContain('`dot-mrqc-r49-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ bệnh án điện tử ngoại trú và phòng khám như một đối tượng chất lượng độc lập',
    );
    expect(doc).toContain('không đo bằng số lượt khám đã thanh toán');
  });

  it('neo hiện trạng: chưa lượt khép kín, chưa vấn đề theo dõi, chưa kết quả chờ, chưa hẹn tái khám', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ ngoại trú và phòng khám',
      'chưa có kiểm tra lượt khám khép kín',
      'chưa có kiểm tra danh sách vấn đề đang theo dõi qua nhiều lượt',
      'chưa có kiểm tra kết quả chờ sau khi người bệnh rời cơ sở',
      'chưa có kiểm tra chuyển tuyến và giới thiệu khám chuyên khoa',
      'chưa có kiểm tra hẹn tái khám và mất theo dõi',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: lượt khám là đơn vị tổ chức, ký đóng lượt', () => {
    for (const s of [
      'Epic Ambulatory là mặt ngoại trú của hồ sơ điện tử Epic',
      'lượt khám là đơn vị tổ chức',
      'ghi chép chưa ký có thể không cấu thành hồ sơ pháp lý hoàn chỉnh',
      'Oracle Health, kế thừa Cerner Millennium, bao phủ cấp tính, ngoại trú',
      'MEDITECH Expanse hợp nhất hồ sơ cấp tính và ngoại trú',
      'InterSystems TrakCare phối hợp quy trình nội trú và ngoại trú',
      'Chỉ kết luận phần công khai cho thấy hướng sản phẩm',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS thư ngoại trú, kết quả chờ và giới thiệu: vòng không đóng là lỗi an toàn', () => {
    for (const s of [
      'chuẩn thư khám ngoại trú',
      'thông tin có cấu trúc, có mã về chẩn đoán, thủ thuật và thuốc',
      'Công cụ đánh giá thư Sheffield gồm danh mục hai mươi điểm',
      'khoảng một trên mười bốn xét nghiệm bất thường không thông báo',
      'chỉ khoảng một phần ba kết thúc bằng cuộc hẹn chuyên khoa hoàn thành',
      'một hộp thư kết quả duy nhất với một người chịu trách nhiệm nêu tên',
      'không ai theo dõi sự vắng mặt của tin tức',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Thông tư 46/2018, 32/2023, 13/2025, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Thông tư số 46/2018/TT-BYT ngày 28 tháng 12 năm 2018',
      'hồ sơ bệnh án điện tử gồm hồ sơ bệnh án nội trú, hồ sơ bệnh án ngoại trú',
      'Bệnh án Ngoại trú chung mã 15/BV1',
      'Thông tư số 13/2025/TT-BYT',
      'chưa xác minh gốc từng điều của Thông tư 46/2018/TT-BYT',
      'chưa xác minh gốc từng điều của Thông tư 32/2023/TT-BYT',
      'chưa xác minh gốc từng điều của Thông tư 13/2025/TT-BYT',
      'Không trình bày hạn mười hai giờ, mốc triển khai bệnh án điện tử, mẫu bệnh án hay điều kiện thanh toán nào như quy định pháp luật đã xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT có bệnh án ngoại trú, chưa chi tiết chất lượng lượt khám', () => {
    for (const s of [
      'VNPT EMR hỗ trợ số hóa và quản lý bệnh án',
      'bệnh án được tự động khởi tạo theo từng lượt khám',
      'Viettel Digital Hospital nêu hệ thống quản lý tổng thể',
      'quản lý khám chữa bệnh nội trú và ngoại trú',
      'hệ thống bệnh án điện tử triển khai cho cả người bệnh nội trú và ngoại trú',
      'chưa công bố chi tiết kiểm soát chất lượng hồ sơ ngoại trú',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: lượt và quá trình theo dõi, ký đóng lượt, việc chưa xảy ra', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Lượt khám và quá trình theo dõi dài hạn là hai đơn vị chấm',
      'Ký xác nhận là cổng đóng lượt khám',
      'Việc chưa xảy ra cũng phải bị kiểm tra',
      'Danh sách vấn đề đang theo dõi là hồ sơ sống',
      'Ngắn và đúng quan trọng hơn dài và đủ mẫu',
      'Chẩn đoán, thuốc và chỉ định phải khớp nhau trong cùng lượt',
      'Bản tóm tắt lượt khám là sản phẩm chất lượng bắt buộc',
      'Kiểm tra ngoại trú phải theo khối lượng và rủi ro',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra lượt khám ngoại trú',
      'Lượt khám khép kín trong ngày',
      'Kết quả chờ sau khi người bệnh về',
      'Chuyển tuyến và giới thiệu khám chuyên khoa',
      'Danh sách vấn đề đang theo dõi qua nhiều lượt',
      'Hẹn tái khám và mất theo dõi',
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
    for (const s of ['[C1]', '[B2]', '[C3]', '[A4]', '[A5]', '[B6]', '[C7]', '[C10]', '[C13]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ bệnh án điện tử ngoại trú');
    expect(doc.length).toBeGreaterThan(9000);
  });
});
