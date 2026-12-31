import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 7 — S2 UI mẫu 3 trong src/app (không Shell/components/lib/
 * globals.css/docs). Planning/Review: khuyết thật còn sót sau vòng 1–6
 * trên nền ac05fc8e5 —
 * (1) Biểu mẫu cách dùng thuốc trang chủ chỉ có nhãn sr-only: người dùng
 *     sáng mắt mất ngữ cảnh khi placeholder biến mất sau khi nhập, lệch
 *     biểu mẫu người dùng vốn có nhãn hiện rõ trên từng ô.
 * (2) Ba khối trang chủ bọc AppCard trong <section aria-label> trùng tên
 *     với chính AppCard (section + h2 cùng tên) nên trình đọc màn hình
 *     nghe hai vùng landmark lồng nhau cùng một tên.
 * (3) Lời chào trang chủ hiện khoảng trắng khi tên/mã chỉ là đệm trắng
 *     và lặp mã khi tên trùng mã ("Xin chào 000000 (000000)").
 * (4) Trang lỗi hứa "mã lỗi bên dưới" kể cả khi error.digest vắng mặt
 *     nên không có mã nào bên dưới để báo kỹ thuật.
 * (5) Tên mô-đun trang chủ và vài câu giới thiệu viết tắt "QC" trong khi
 *     tiêu đề trang đích đã viết đầy đủ "kiểm soát chất lượng" — lệch
 *     tên, khó hiểu với nhân viên mới; mẫu 3 nghiêm túc viết đầy đủ.
 * Development sửa tối thiểu trong src/app, Testing targeted + tsc,
 * Review tự kiểm, Publishing do parent. Không đổi nghiệp vụ/API/testid/
 * điều hướng/màu mẫu 3 (#003087, trắng, chữ ≥14px, không gradient/chip
 * màu mè, tiếng Việt có dấu).
 */

const appDir = join(process.cwd(), 'src/app');
const read = (rel: string) => readFileSync(join(appDir, rel), 'utf8');

describe('mrqc r7 s2 — biểu mẫu trang chủ có nhãn hiện rõ, không landmark trùng tên', () => {
  it('nhãn tìm kiếm/loại thuốc hiện rõ trên ô nhập như biểu mẫu người dùng', () => {
    const home = read('page.tsx');
    expect(home).not.toContain('<label className="sr-only" htmlFor="q">');
    expect(home).not.toContain('<label className="sr-only" htmlFor="yplx">');
    expect(home).toContain(
      '<label className="flex min-w-0 grow flex-col gap-1 text-sm font-medium text-slate-800" htmlFor="q">',
    );
    expect(home).toContain(
      '<label className="flex min-w-0 max-w-full flex-col gap-1 text-sm font-medium text-slate-800" htmlFor="yplx">',
    );
    expect(home).toContain('className="mb-4 flex flex-wrap items-end gap-2"');
  });

  it('khối bọc AppCard không còn aria-label trùng tên thẻ bên trong', () => {
    const home = read('page.tsx');
    expect(home).not.toContain('<section aria-label="Mô-đun kiểm soát chất lượng"');
    expect(home).not.toContain('<section aria-label="Trạng thái kết nối hệ thống"');
    expect(home).not.toContain('<section aria-label="Cách dùng thuốc">');
    expect(home).toContain('<section className="mb-6" data-testid="connection-status">');
  });
});

describe('mrqc r7 s2 — lời chào và trang lỗi không hứa nội dung không có', () => {
  it('lời chào cắt đệm trắng, không lặp mã trùng tên, vắng tên thì không chào trống', () => {
    const home = read('page.tsx');
    expect(home).toContain("const greetingName = operator.userName?.trim() || operator.userCode?.trim() || '';");
    expect(home).toContain("const greetingCode = operator.userCode?.trim() ?? '';");
    expect(home).toContain('greetingCode && greetingCode !== greetingName');
    expect(home).not.toContain('{operator.userName ?? operator.userCode ?? \'\'}');
  });

  it('trang lỗi chỉ nhắc mã lỗi bên dưới khi thật sự có mã', () => {
    const error = read('error.tsx');
    expect(error).toContain(
      "{error?.digest ? ' nếu lỗi lặp lại, báo cho bộ phận kỹ thuật kèm mã lỗi bên dưới.' : ' nếu lỗi lặp lại, báo cho bộ phận kỹ thuật.'}",
    );
    expect(error).not.toContain('kèm mã lỗi bên dưới.\n');
  });
});

describe('mrqc r7 s2 — viết đầy đủ kiểm soát chất lượng, khớp tên trang đích', () => {
  it('tên mô-đun trang chủ khớp tiêu đề trang đích, không viết tắt QC', () => {
    const home = read('page.tsx');
    expect(home).toContain("name: 'Danh sách hồ sơ chờ kiểm soát chất lượng'");
    expect(home).toContain("name: 'Chấm điểm kiểm soát chất lượng'");
    expect(home).toContain("name: 'Tin nhắn kiểm soát chất lượng'");
    expect(home).toContain("name: 'Bảo trì hạng mục kiểm soát chất lượng'");
    for (const abbr of ['chờ QC', 'Chấm điểm QC', 'Tin nhắn QC', 'Hạng mục QC', 'mô-đun QC khác', 'số liệu QC']) {
      expect(home).not.toContain(abbr);
    }
    expect(read('ho-so/page.tsx')).not.toContain('gửi tin QC');
    // Residual: emptyDescription trang Hộp tin nhắn còn "tin QC" vì test
    // dot1584 khóa nguyên văn câu đó; đổi chữ cần parent cập nhật test cũ
    // khi merge (ngoài phạm vi test riêng của slice này).
  });
});
