import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round91-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 91 nghiên cứu sao lưu khôi phục toàn hệ thống HIS web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-90', () => {
    expect(doc).toContain('`f18e9876e`');
    expect(doc).toContain('`dot-r91-baseweb-research`');
    expect(doc).toContain('diễn tập khôi phục theo RPO/RTO (backup and disaster-recovery governance)');
    expect(doc).toContain('vòng 54–90');
    for (const topic of [
      'nhập và xuất Excel an toàn',
      'sao lưu và khôi phục cấu hình quản trị',
      'phê duyệt hai người (maker-checker)',
      'khóa API',
      'bàn hỗ trợ nội bộ HIS',
      'phá kính',
      'thông báo bảo trì',
      'giấy phép hành nghề',
      'hộp thư công việc quản trị kèm SLA',
      'bàn giao ca điện tử',
      'ứng phó sự cố an ninh mạng',
      'điểm sẵn sàng liên thông BHYT',
      'vòng đời chứng thư số và chữ ký số',
      'xác nhận đã đọc',
      'giám sát sức khỏe vận hành',
      'môi trường\nđào tạo giả lập',
      'vận hành liên tục khi HIS gián đoạn',
      'quản trị hệ thống trí tuệ nhân tạo',
      'vòng\nđời trang thiết bị y tế và tài sản',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không khởi động lại dịch vụ');
    expect(doc).toContain('không chạy sao lưu hay khôi phục thật');
  });

  it('phân biệt rõ vòng 63 cấu hình, vòng 79 sự cố và vòng 88 gián đoạn', () => {
    expect(doc).toContain('chỉ thiết kế gói bản chụp cấu hình');
    expect(doc).toContain('lớp toàn hệ thống mà vòng 63 đã nêu là việc của hạ tầng');
    expect(doc).toContain('chuẩn bị và chứng minh khả năng khôi\nphục trước sự cố');
    expect(doc).toContain('đo và rút ngắn chính thời\ngian chưa trở lại đó');
    expect(doc).toContain('sao lưu thành công chưa phải khôi phục được');
  });

  it('đối chiếu đủ Epic, Oracle Health, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Veeam',
      'Oracle Health',
      '724Access Disaster Recovery',
      'một đến hai giờ',
      'MEDITECH',
      'Integrated Serverless\n  Backup (ISB)',
      'Integrated Disaster Recovery (IDR)',
      'TrakCare',
      'InterSystems IRIS',
      'NHS England',
      'Data Security and Protection Toolkit (DSPT)',
      'VNPT',
      'Viettel IDC',
      'Immutable Backup',
      'FPT.eHospital',
      '3-2-1-1-0',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố');
    expect(doc).toContain('không suy diễn');
    expect(doc).toContain('chưa xác minh văn bản gốc');
    expect(doc).toContain('không bịa thành khẳng định');
  });

  it('pháp lý Việt Nam và quyết định tự chọn đo được', () => {
    for (const term of [
      'Thông tư 13/2025/TT-BYT',
      'hiệu lực từ 21/07/2025',
      'lưu trữ dự phòng',
      'sẵn sàng phục hồi dữ liệu',
      'Nghị định 85/2016/NĐ-CP',
      'Dự phòng, ứng cứu sự cố, khôi phục sau thảm họa',
      'Thông tư 12/2022/TT-BTTTT',
      'Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15',
      'hiệu lực từ 01/01/2026',
      'dữ liệu cá nhân nhạy cảm',
      'quyết định tự chọn',
      'không phải quy định pháp luật',
      'RPO tối đa 15 phút, RTO tối đa 4 giờ',
      'RPO tối đa 1 giờ, RTO tối đa\n   8 giờ',
      'RPO tối đa\n   24 giờ, RTO tối đa 72 giờ',
      'giữ tối thiểu 30 ngày',
      'quay lui tối thiểu 7 ngày',
      'AES-256',
      'quá hạn hơn 30 ngày',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('mẫu 3 giữ nguyên và pattern không hợp bị loại bỏ', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('menu ngang');
    expect(doc).toContain('không thanh\nbên');
    expect(doc).toContain('toàn màn hình');
    expect(doc).toContain('trắng trong');
    expect(doc).toContain('bảng và chữ\ntrước');
    expect(doc).toContain('không dựa riêng vào màu');
    expect(doc).toContain('tiếng Việt có dấu đầy đủ');
    expect(doc).toContain('bị loại bỏ');
    expect(doc).toContain('Chỉ hiển thị trạng thái tác vụ sao lưu xanh đỏ');
    expect(doc).toContain('Một lịch sao lưu duy nhất cho mọi hệ thống');
    expect(doc).toContain('Bản sao lưu nằm cùng miền quản trị với hệ thống chính');
    expect(doc).toContain('Diễn tập khôi phục ghi đè thẳng lên sản xuất');
    expect(doc).toContain('Giữ mọi bản sao vô hạn cho an toàn');
  });

  it('hiện trạng thật: chưa sổ sao lưu, chưa phân tầng, chưa diễn tập', () => {
    expect(doc).toContain('chưa có màn hình sổ quản trị sao\nlưu và khôi phục toàn hệ thống');
    expect(doc).toContain('chưa có danh mục hệ thống thiết yếu kèm phân tầng RPO/RTO');
    expect(doc).toContain('chưa\ncó sổ đăng ký bản sao lưu và điểm khôi phục chứng minh được');
    expect(doc).toContain('chưa có lịch diễn tập khôi phục và\nbiên bản đo RPO/RTO thực đạt');
    expect(doc).toContain('chưa có cờ bản sao bất biến hay tách mạng kèm hạn giữ');
    expect(doc).toContain('chưa có quy\ntrình phê duyệt hai người cho khôi phục ghi đè sản xuất');
    expect(doc).toContain('chưa có cảnh báo khi điểm khôi phục\ngần nhất vượt cửa sổ RPO');
  });

  it('thiết kế bốn màn hình tổng quan, sổ điểm khôi phục, diễn tập và phê duyệt', () => {
    for (const term of [
      'Tổng quan sẵn sàng khôi phục',
      'Sổ đăng ký bản sao lưu và điểm khôi phục',
      'Lịch diễn tập và biên bản diễn tập',
      'Phê duyệt khôi phục và đối soát sau khôi phục',
      'Chưa chứng minh được',
      'Diễn tập quá hạn',
      'Điểm khôi phục vượt cửa sổ RPO',
      'Chuỗi nhật ký\n   đứt đoạn',
      'vượt RPO cam kết 15 phút',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100% hệ thống tầng 0 và\n  tầng 1 có người chịu trách nhiệm');
    expect(doc).toContain('phải bằng 0 trong dữ liệu kiểm thử');
    expect(doc).toContain('tối thiểu 6 tiêu chí');
    expect(doc).toContain('bị chặn trong\n  100% trường hợp kiểm thử');
    expect(doc).toContain('dưới 1% tổng số điểm khôi phục mỗi quý');
    expect(doc).toContain('tối thiểu 90% điểm khôi phục được nạp tự động');
  });

  it('nguồn phân hạng A B C, phê duyệt senior và không CJK', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('digital.nhs.uk');
    expect(doc).toContain('wiki.cerner.com');
    expect(doc).toContain('docs.intersystems.com');
    expect(doc).toContain('veeam.com');
    expect(doc).toContain('vnpt.vn');
    expect(doc).toContain('viettelidc.com.vn');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('Senior tự phê duyệt');
    expect(doc).toContain('Residual trung thực còn lại');
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});
