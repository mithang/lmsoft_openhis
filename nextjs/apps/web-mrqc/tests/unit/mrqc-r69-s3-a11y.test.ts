import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 69 — S3 tiếp cận (a11y), nền 09a75b320, phạm vi duy
 * nhất UsersClient + UserSelectorClient + test này; không chạm
 * Shell.tsx/globals.css/lib/endpoint/payload/logic tải/lọc/chọn,
 * chữ nhìn thấy giữ nguyên (trừ nút Tải lại cây khi bận đổi sang
 * "Đang xử lý…" như mẫu vòng 53/55/60/62), tiếng Việt đủ dấu,
 * mẫu 3. Ma trận 47/47, review 69/100. Hai màn người dùng này
 * chưa được áp mẫu cứu focus + vùng sống luôn mounted của
 * PatientSearch vòng 66 / DonXinClient vòng 67 / ChamDiem +
 * HangMuc vòng 68.
 *
 * Khiếm khuyết thật còn sót (rà vùng status/alert luôn mounted,
 * Label-in-Name khi bận + placeholder, focus khi tải lại,
 * aria-describedby lý do khóa — phần đúng khóa hồi quy bên dưới):
 * (1) UsersClient: dòng đếm role="status" chỉ mount trong nhánh
 *     bảng, trạng thái thử lại chỉ mount trong nhánh lỗi, tải lần
 *     đầu chỉ có LoadingState mount kèm chữ — chuyển nhánh
 *     lỗi→bảng/lần đầu→bảng thì vùng sống chèn kèm nội dung nên
 *     trình đọc màn hình không thông báo tin cậy kết quả. Sửa:
 *     dòng đếm luôn mounted ngoài ba nhánh (sr-only khi chưa có
 *     bảng), điền chữ đang tải/thử lại/chưa tải được vào chính
 *     vùng đó; dòng "Đang tải lại…" nhìn thấy trong khối lỗi giữ
 *     nguyên nhưng bỏ role="status" để không thông báo trùng.
 * (2) Focus rơi về body khi tải lại: UsersClient kích hoạt tìm
 *     kiếm/sắp xếp/đổi khoa bằng trình đọc màn hình/giọng nói
 *     trong lúc focus ở liên kết dòng bảng — tải lỗi thay cả
 *     bảng + phân trang bằng khối lỗi, tải xong dòng cũ có thể
 *     biến mất. UserSelectorClient đổi tùy chọn cây trong lúc
 *     focus ở checkbox cây/nút Bỏ chọn/nút Sao chép/ô kết quả —
 *     load() xóa kết quả ngay và lỗi tải xóa cây + danh sách đã
 *     chọn. Sửa: div bọc ref không lớp quanh vùng kết quả, load()
 *     chuyển focus đang trong vùng này sang dòng đếm luôn
 *     mounted trước khi bật loading/xóa kết quả; focus ở biểu
 *     mẫu/nút Xác nhận/nút Thử lại không bị cướp,
 *     cơ chế vòng 26/43 (thử lại thành công về dòng đếm) giữ
 *     nguyên.
 * (3) Placeholder đang hiện không nằm trong tên truy cập
 *     (Label-in-Name WCAG 2.5.3, mẫu vòng 66/68): ô tìm người
 *     dùng hiện "Nhập tên nhân viên hoặc tài khoản" nhưng tên
 *     chỉ "Tìm kiếm theo tên nhân viên / mã tài khoản"; ô tìm
 *     cây hiện "Ví dụ: Nguyễn Văn An hoặc BS01" nhưng tên chỉ
 *     "Tìm theo tên hoặc mã". Sửa: aria-label bắt đầu bằng nhãn
 *     đang hiện kèm placeholder trong ngoặc.
 * (4) Nút Tải lại cây người dùng khi bận vẫn hiện "Tải lại" và
 *     tên truy cập tĩnh như còn bấm được (Label-in-Name khi bận,
 *     mẫu vòng 62). Sửa: khi bận chữ hiện + tên truy cập đổi
 *     sang "Đang xử lý… tải lại cây người dùng", aria-describedby
 *     trỏ vùng alert lỗi tải để nghe lý do phải tải lại.
 * (5) Lý do khóa không nghe được: nút Trang trước/Trang sau
 *     aria-disabled khi đang tải lại/ở trang đầu/cuối nhưng
 *     không aria-describedby; nút Tìm kiếm người dùng bấm chồng
 *     được suốt lúc đang tải, không aria-disabled/aria-busy.
 *     Sửa: gợi ý sr-only luôn mounted trong nav phân trang nêu
 *     lý do khóa, hai nút trỏ tới khi bị khóa; nút Tìm kiếm khóa
 *     bằng aria-disabled + aria-busy + aria-describedby dòng đếm
 *     (đang thông báo trạng thái tải) và chặn gửi chồng tại
 *     handler, chữ hiện/tên truy cập giữ nguyên nên Label-in-
 *     Name vẫn đúng.
 *
 * Đã rà, đúng sẵn, không sửa: khối lỗi khoa role="alert" luôn
 * mounted + trả focus về ô Khoa (vòng 38), status từ khóa đã
 * đổi/truncated luôn mounted, phân trang aria-disabled thay
 * disabled gốc (vòng 16), nút Xác nhận aria-describedby dòng
 * đếm nêu lý do khóa khi đang tải + Label-in-Name (vòng 22),
 * alert lỗi tải/xác nhận luôn mounted + nút Tải lại ngoài vùng
 * alert (vòng 43), status kết quả luôn mounted (vòng 58), bỏ
 * chọn trả focus (vòng 22), không disabled gốc ở hai màn.
 *
 * Assertion cũ parent cần cập nhật khi merge: mrqc-r43-s3 ghim
 * nguyên văn aria-label="Tải lại cây người dùng" và
 * <span role="alert">{error ?? ''}</span> (nay nhãn điều kiện
 * theo trạng thái bận, nhánh rảnh giữ nguyên văn phía sau; span
 * alert thêm id đích aria-describedby); mrqc-r54-s3 ghim nguyên
 * văn đuôi thẻ dòng đếm focus-visible..."/role="status" (nay
 * className điều kiện sr-only khi chưa có bảng, nhánh bảng giữ
 * nguyên văn phía sau). mrqc-r6-s2-ui ghim className dòng đếm
 * tĩnh — đã đỏ sẵn trên nền, không phải FAIL mới. Ngoài ra
 * không assertion cũ nào khác bị chạm (div bọc không lớp giữ
 * nguyên thẻ bảng/kết quả đã chọn).
 *
 * Đo regression họ liên quan (mọi mrqc-r*-s3-a11y + mọi test
 * nhắc UsersClient/UserSelectorClient, chạy trên worktree nền
 * 09a75b320 trước sửa, không stash): nền 137 file, 926 test/
 * 141 FAIL đỏ sẵn; sau sửa 138 file gồm test này, 940 test/144
 * FAIL — đúng 3 FAIL mới là 3 test chứa assertion ghim nguyên
 * văn nêu trên (r43 x2, r54 x1), 0 FAIL nào hết, đối chiếu
 * theo tên test; +14 test mới xanh. Test này đỏ trước sửa
 * 12/14, xanh sau sửa 14/14. Cú pháp hai file sửa kiểm bằng
 * transpile TypeScript (worktree không node_modules nên
 * typecheck đầy đủ không chạy được tại chỗ).
 *
 * Residual: trình đọc màn hình thật BLOCKED trong VM (không có
 * NVDA/JAWS/VoiceOver) — chỉ khóa cấu trúc vùng sống/tên truy
 * cập/focus bằng test source như các vòng trước, không giả lập
 * PASS nghe thật.
 */
const users = readFileSync(join(process.cwd(), 'src/app/nguoi-dung/UsersClient.tsx'), 'utf8');
const selector = readFileSync(
  join(process.cwd(), 'src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
  'utf8',
);

describe('MRQC r69 S3 a11y — UsersClient dòng đếm luôn mounted ngoài ba nhánh', () => {
  it('dòng đếm nằm trước nhánh lỗi/tải/bảng và có id đích describedby', () => {
    const countAt = users.indexOf('data-testid="nguoi-dung-count"');
    expect(countAt).toBeGreaterThan(-1);
    expect(countAt).toBeLessThan(users.indexOf('data-testid="nguoi-dung-error"'));
    expect(countAt).toBeLessThan(users.indexOf('data-testid="nguoi-dung-loading"'));
    expect(users).toContain('id="mrqc-nguoi-dung-count"');
    expect(users).toContain(
      "className={rows !== null && !loadError ? 'mb-2 break-words text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'}",
    );
  });

  it('đang tải lần đầu/thử lại/chưa tải được điền chữ vào vùng status đã mounted', () => {
    expect(users).toMatch(/loading && loadError\s*\n\s*\? 'Đang tải lại danh sách người dùng…'/);
    expect(users).toMatch(/loading && rows === null\s*\n\s*\? 'Đang tải danh sách người dùng…'/);
    expect(users).toContain("'Chưa tải được danh sách người dùng.'");
    expect(users).toContain('Tổng số: {rows.length} / {total} người dùng');
  });

  it('dòng đang tải lại nhìn thấy trong khối lỗi giữ nguyên, không còn role status trùng', () => {
    expect(users).toContain(
      "<p aria-hidden=\"true\" className={loading ? 'pb-4 text-center text-sm text-slate-600' : 'sr-only'}>",
    );
    expect(users).toContain("{loading ? 'Đang tải lại danh sách người dùng…' : ''}");
  });
});

describe('MRQC r69 S3 a11y — focus không rơi về body khi tải lại', () => {
  it('UsersClient: div bọc ref quanh bảng + phân trang, thẻ bảng cũ nguyên văn', () => {
    expect(users).toContain('const resultAreaRef = useRef<HTMLDivElement | null>(null);');
    expect(users).toContain('<div ref={resultAreaRef}>');
    expect(users).toContain('<div className="min-w-0 max-w-full" data-testid="nguoi-dung-table">');
    expect(users.indexOf('<div ref={resultAreaRef}>')).toBeLessThan(
      users.indexOf('data-testid="nguoi-dung-table"'),
    );
    expect(users.indexOf('data-testid="nguoi-dung-pagination"')).toBeGreaterThan(
      users.indexOf('<div ref={resultAreaRef}>'),
    );
  });

  it('UsersClient load(): focus trong bảng/phân trang chuyển sang dòng đếm trước loading', () => {
    const load = users.slice(users.indexOf('const load = useCallback'), users.indexOf('useEffect(() => {', users.indexOf('const load = useCallback')));
    expect(load).toContain('const active = document.activeElement;');
    expect(load).toContain('resultAreaRef.current?.contains(active)');
    expect(load.indexOf('countRef.current?.focus()')).toBeLessThan(load.indexOf('setLoading(true)'));
    // Cơ chế vòng 54 giữ nguyên: thử lại thành công về dòng đếm.
    expect(users).toContain('if (focusInError) requestAnimationFrame(() => countRef.current?.focus());');
  });

  it('UserSelectorClient: div bọc ref quanh cây/đã chọn/kết quả, thẻ cũ nguyên văn', () => {
    expect(selector).toContain('const resultAreaRef = useRef<HTMLDivElement | null>(null);');
    expect(selector).toContain('<div ref={resultAreaRef}>');
    expect(selector).toContain('<div className="mt-4 min-w-0 max-w-full" data-testid="selector-selected">');
    expect(selector).toContain('<div className="mt-4 min-w-0 max-w-full" data-testid="selector-result">');
    expect(selector.indexOf('<div ref={resultAreaRef}>')).toBeLessThan(
      selector.indexOf('data-testid="selector-error"'),
    );
  });

  it('UserSelectorClient load(): focus trong vùng kết quả chuyển sang dòng đếm trước khi xóa kết quả', () => {
    const load = selector.slice(selector.indexOf('const load = useCallback'), selector.indexOf('useEffect(() => {', selector.indexOf('const load = useCallback')));
    expect(load).toContain('const active = document.activeElement;');
    expect(load).toContain('active !== acceptButtonRef.current');
    expect(load).toContain('active !== loadRetryRef.current');
    expect(load.indexOf('countRef.current?.focus()')).toBeLessThan(load.indexOf('setResult(null)'));
    expect(selector).toContain(
      'if (document.activeElement === loadRetryRef.current)\n        requestAnimationFrame(() => countRef.current?.focus());',
    );
  });
});

describe('MRQC r69 S3 a11y — placeholder vào tên truy cập (Label-in-Name)', () => {
  it('ô tìm người dùng: aria-label bắt đầu bằng nhãn đang hiện, chứa placeholder', () => {
    expect(users).toContain('placeholder="Nhập tên nhân viên hoặc tài khoản"');
    expect(users).toContain(
      'aria-label="Tìm kiếm theo tên nhân viên / mã tài khoản (Nhập tên nhân viên hoặc tài khoản)"',
    );
  });

  it('ô tìm cây: aria-label bắt đầu bằng nhãn đang hiện, chứa placeholder', () => {
    expect(selector).toContain('placeholder="Ví dụ: Nguyễn Văn An hoặc BS01"');
    expect(selector).toContain(
      'aria-label="Tìm theo tên hoặc mã (Ví dụ: Nguyễn Văn An hoặc BS01)"',
    );
  });
});

describe('MRQC r69 S3 a11y — Label-in-Name khi bận + lý do khóa', () => {
  it('nút Tải lại cây khi bận đổi chữ hiện + tên truy cập, describedby vùng alert lỗi', () => {
    expect(selector).toContain(
      "aria-label={loading ? 'Đang xử lý… tải lại cây người dùng' : 'Tải lại cây người dùng'}",
    );
    expect(selector).toContain("{loading ? 'Đang xử lý…' : 'Tải lại'}");
    expect(selector).toContain('<span id="mrqc-user-selector-load-error" role="alert">');
    expect(selector).toContain('aria-describedby="mrqc-user-selector-load-error"');
    expect(selector).toContain('aria-disabled={loading || undefined}');
  });

  it('phân trang: gợi ý lý do khóa luôn mounted, hai nút describedby khi bị khóa', () => {
    expect(users).toContain('id="mrqc-nguoi-dung-pagination-hint"');
    expect(users).toContain("'Đang tải lại danh sách người dùng, phân trang tạm khóa.'");
    expect(users).toContain("'Đang ở trang đầu, không có trang trước.'");
    expect(users).toContain("'Đang ở trang cuối, không có trang sau.'");
    expect(users).toContain(
      "aria-describedby={loading || page <= 1 ? 'mrqc-nguoi-dung-pagination-hint' : undefined}",
    );
    expect(users).toContain(
      "aria-describedby={loading || page >= totalPages ? 'mrqc-nguoi-dung-pagination-hint' : undefined}",
    );
  });

  it('nút Tìm kiếm khóa khi đang tải, describedby dòng đếm, chặn gửi chồng', () => {
    expect(users).toContain('aria-disabled={loading || undefined}');
    expect(users).toContain('aria-busy={loading || undefined}');
    expect(users).toContain(
      "aria-describedby={loading ? 'mrqc-nguoi-dung-count' : undefined}",
    );
    expect(users).toContain('aria-label="Tìm kiếm người dùng"');
    const submit = users.slice(users.indexOf('onSubmit={(e) => {'), users.indexOf('setAppliedKeyword(keyword);'));
    expect(submit).toContain('if (loading) return;');
  });
});

describe('MRQC r69 S3 a11y — phần đúng khóa hồi quy', () => {
  it('UsersClient: alert khoa + status từ khóa luôn mounted, không disabled gốc', () => {
    expect(users).toContain('role="alert" data-testid="nguoi-dung-dept-error"');
    expect(users).toContain('deptSelectRef.current?.focus();');
    expect(users).toContain('role="status" data-testid="nguoi-dung-reloading"');
    expect(users).not.toMatch(/\sdisabled=\{/);
  });

  it('UserSelectorClient: Xác nhận describedby dòng đếm, status kết quả luôn mounted', () => {
    expect(selector).toContain('aria-describedby="user-selector-count"');
    expect(selector).toContain('<p className="sr-only" role="status" data-testid="selector-result-status">');
    expect(selector).not.toMatch(/\sdisabled=\{/);
  });
});
