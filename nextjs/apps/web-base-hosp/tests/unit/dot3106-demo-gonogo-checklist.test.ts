import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3106 checklist GO/NO-GO demo tối 30/12 web-base-hosp, cơ sở
 * V2.2 599ccbdcf (461/461 mục, pilot 99+1+0). Quy trình 6 bước:
 * Planning (đối chiếu sổ pilot, dot-3099, dot-3093, dot-3095) →
 * Review (senior tự phê duyệt GO có điều kiện sáu chặng, NO-GO bốn
 * tuyên bố, năm residual nói thẳng) → Development (chỉ checklist
 * này + khóa test) → Testing (khóa này: số đếm, điều kiện bắt
 * buộc sát giờ, residual, dự phòng reboot/bộ nhớ thấp; không
 * login, không POST, không dựng bản mới) → Review (chưa chứng
 * minh thì ghi chưa chứng minh) → Publishing (commit cục bộ chờ
 * parent; không merge/push, HO71 không đụng, không sang portal
 * tiếp theo khi người dùng chưa đồng ý).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const doc = read('docs/demo-gonogo-dot3106.md');
const norm = (text: string) => text.replace(/\s+/g, ' ');

describe('dot3106 checklist GO/NO-GO demo tối 30/12', () => {
  it('kết luận GO có điều kiện, NO-GO bốn tuyên bố, ba mức đường lui', () => {
    for (const needle of [
      'Kết luận: GO có điều kiện, kèm giới hạn nói thẳng',
      'GO trình diễn trực tiếp sáu chặng',
      'không phải GO vận hành thật tại bệnh viện',
      'NO-GO tuyên bố pilot đạt tuyệt đối',
      'NO-GO tuyên bố dùng thật ngay',
      'NO-GO trình diễn màn phụ thuộc Sett.API',
      'NO-GO hứa thông báo đẩy thời gian thực đã chứng minh live',
      'GO chỉ bằng bộ ảnh dự phòng',
      'NO-GO hoãn buổi giới thiệu',
      'không đăng nhập thử lại nhiều lần',
      'không chạy cleanup hay seed sát giờ demo',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('trạng thái thật 461/461 mục tách khỏi vòng 174, pilot 99+1+0', () => {
    // Phép cộng sổ pilot phải khớp đúng một trăm vòng.
    expect(99 + 1 + 0).toBe(100);
    for (const needle of [
      'cơ sở V2.2 `599ccbdcf`',
      'Ma trận rà soát: 461/461 mục',
      '461 PASS, 0 PARTIAL, 77 mục SIGNED-OFF',
      '461/461 là số mục, không phải số vòng',
      'vòng rà soát cuối trước khi xóa Web MVC là vòng 174',
      'Pilot demo một trăm vòng: 99+1+0 = 100',
      '99 vòng PASS sạch, 1 vòng PASS* và 0 vòng FAIL',
      'thay thế số cũ 97+1+2',
      'PASS* không phải PASS sạch và không được nâng khống',
      'không tự chứng minh Sett.API đang chạy',
      'chưa tuyên bố đạt tuyệt đối',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    // Số cũ chỉ được nhắc như số đã thay thế, không làm trạng thái hiện hành.
    expect(norm(doc)).not.toContain('pilot ghi 97+1+2 theo chốt');
    expect(norm(doc)).not.toContain('100 vòng PASS sạch');
  });

  it('quy trình sáu bước và tài liệu tham chiếu tồn tại thật', () => {
    for (const needle of [
      'Quy trình sáu bước và phê duyệt của senior',
      'Planning (lập kế hoạch)',
      'Review (rà soát, senior tự phê duyệt)',
      'Development (phát triển)',
      'Testing (kiểm thử)',
      'Review (rà soát lại)',
      'Publishing (phát hành)',
      'không tự hợp nhất, không tự đẩy',
      'không chuyển sang portal tiếp theo khi người dùng chưa đồng ý',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
    for (const rel of [
      'docs/demo-gonogo-final-dot3099.md',
      'docs/kich-ban-demo-toi-30-12-dot3093.md',
      'docs/demo-gonogo-zzfake-dot3095.md',
      'tests/unit/dot3106-demo-gonogo-checklist.test.ts',
    ]) {
      expect(existsSync(join(appRoot, rel)), rel).toBe(true);
    }
    expect(doc).toContain('docs/demo-gonogo-final-dot3099.md');
    expect(doc).toContain('docs/kich-ban-demo-toi-30-12-dot3093.md');
    expect(doc).toContain('docs/demo-gonogo-zzfake-dot3095.md');
  });

  it('điều kiện bắt buộc sát giờ: RAM gate, 36 họ, idle, ảnh, login', () => {
    for (const needle of [
      'Điều kiện bắt buộc sát giờ demo (mục chặn)',
      'Thiếu một mục chặn là không GO trực tiếp',
      '1433',
      '6379',
      '41142',
      '7001',
      '5208',
      '5333',
      'http://127.0.0.1:3533',
      'Cổng bộ nhớ khi dựng lại (rebuild gate RAM)',
      'bộ nhớ khả dụng tối thiểu 1400 MB với heap 1536',
      'một bản dựng tại một thời điểm, không hạ cổng, không ép dựng dưới cổng',
      'Ba mươi sáu họ chức năng đạt trực tiếp',
      '36 họ chức năng ở cả máy tính 1440×900 và điện thoại 390×844',
      'Phiên rảnh (idle) đạt',
      'để phiên rảnh ít nhất mười hai phút không bị đá về đăng nhập',
      'phiên trượt ba mươi phút',
      'Đăng nhập an toàn đúng một lần',
      'http://127.0.0.1:5208',
      'Sai một lần là dừng và điều tra',
      'không tự cập nhật cơ sở dữ liệu để mở khóa',
      'Bộ ảnh dự phòng đủ và mở được ngoại tuyến',
      'mười sáu slug `01-dang-nhap` đến `16-hoi-chan`',
      'ảnh bị đá về trang đăng nhập đội lốt màn chức năng',
      'kiểm tra chỉ đọc ZZFAKE theo dot-3095',
      'Tập dượt trọn mười phút ít nhất một lần',
      'tải lại đúng một lần',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('năm residual nói thẳng: CJK, vendor DDL, Sett, realtime, ZZFAKE', () => {
    for (const needle of [
      'Năm residual phải nói thẳng khi giới thiệu',
      'Residual 1 — Tên tổ chức mẫu còn ký tự Trung Quốc (CJK)',
      'tên tổ chức trong dữ liệu mẫu còn ký tự Trung Quốc',
      'không phải tên bệnh viện thật và không bịa tên thay thế',
      'Residual 2 — DDL và danh mục nhà cung cấp chưa có thật (vendor DDL)',
      'rỗng có kiểm soát không phải dữ liệu bảo hiểm y tế thật',
      'không phải DDL thật của nhà cung cấp',
      'Residual 3 — Sett.API đang tắt theo lệnh tập trung một portal',
      'Sett.API cổng 7002 đang tắt',
      'Không bật Sett.API sát giờ chỉ để làm đẹp buổi demo',
      'Residual 4 — Thông báo thời gian thực chưa chứng minh live',
      'chưa chứng minh live trên bản demo hiện hành',
      'không gửi thông báo thật, không hứa tin đẩy tức thì',
      'Residual 5 — ZZFAKE là dữ liệu mẫu có đánh dấu, chưa phải dữ liệu thật',
      'dữ liệu thật chỉ nhập khi lên production',
      'dọn sạch ZZFAKE đếm về không',
      'không chặn demo nếu nói rõ là dữ liệu mẫu',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('dự phòng máy ảo khởi động lại và bộ nhớ thấp đủ đường lui', () => {
    for (const needle of [
      'Phương án dự phòng khi máy ảo khởi động lại hoặc bộ nhớ thấp',
      'Máy ảo khởi động lại (VM reboot) trước giờ demo',
      'không suy ra đạt từ trạng thái trước reboot',
      'Máy ảo khởi động lại giữa buổi demo',
      'Bộ nhớ khả dụng dưới cổng dựng lại 1400 MB',
      'NO-GO dựng lại; không hạ cổng, không ép dựng, không tạo bộ nhớ ảo',
      'GO chỉ bằng bộ ảnh dự phòng hoặc NO-GO hoãn',
      'không tắt bừa cổng lõi',
      'NO-GO trình diễn chay không đường lui',
      'Đăng nhập sai một lần hoặc tài khoản trình diễn bị khóa',
      'Phiên hết hạn giữa buổi',
      'Kết bằng ảnh `02-tong-quan`',
      'Quyết định GO cuối cùng thuộc parent',
      'Không tuyên bố sẵn sàng dựa trên ma trận 461/461 mục, số pilot 99+1+0',
    ]) {
      expect(norm(doc), needle).toContain(needle);
    }
  });

  it('tiếng Việt có dấu, không ký tự Trung Quốc, không khẳng định sai', () => {
    expect(doc).not.toBe('');
    // Không ký tự CJK trong chính tài liệu checklist.
    expect(doc).not.toMatch(/[㐀-鿿]/);
    // Mật độ ký tự tiếng Việt có dấu phải rõ ràng, không viết không dấu.
    const diacritics = doc.match(
      /[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/gi,
    );
    expect((diacritics ?? []).length).toBeGreaterThan(400);
    for (const banned of [
      'đã sẵn sàng vận hành thật',
      'dữ liệu bệnh viện thật đã nạp',
      'Sett.API đang chạy và đã nối thật',
      'thời gian thực đã chứng minh live trên bản hiện hành nên hứa',
    ]) {
      expect(norm(doc), banned).not.toContain(banned);
    }
  });
});
