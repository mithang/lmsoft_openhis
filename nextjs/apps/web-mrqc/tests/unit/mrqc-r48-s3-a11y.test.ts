import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 48 — S3 tiếp cận (a11y), nền 319311344, phạm vi DUY
 * NHẤT ManageBrowse + TinNhanClient + NoticeGroups +
 * UserDetailClient (src/app/nguoi-dung/[account]). Không HO71,
 * không secret dạng thật, không đổi endpoint/payload/logic
 * nghiệp vụ, không disabled gốc.
 *
 * Khuyết thật còn sót:
 * (1) UserDetailClient tải hồ sơ chính vẫn dùng ErrorState dùng
 *     chung: vùng role="alert" chèn kèm nội dung (không thông
 *     báo tin cậy), nút "Thử lại" tên trơ không ngữ cảnh, bấm
 *     thử lại thì load() xóa lỗi ngay nên khối lỗi + nút đang
 *     focus tháo khỏi DOM — focus rơi về body, LoadingState
 *     role="status" cũng chèn kèm nội dung, tải xong hồ sơ hiện
 *     lặng lẽ. Mẫu vòng 33 (ManageBrowse): khối lỗi tự vẽ luôn
 *     mounted (trống sr-only), nút Thử lại ngoài vùng sống giữ
 *     mounted suốt lúc thử lại kèm aria-disabled/aria-busy +
 *     chặn gửi trùng, vùng status sr-only luôn mounted báo
 *     đang tải/đang thử lại/đã tải, thử lại thành công chuyển
 *     focus tới tiêu đề hồ sơ (mục hồ sơ trước đây cũng thiếu
 *     tiêu đề h2 như hai mục Vai trò/Phiên bên dưới).
 * (2) UserDetailClient: vùng status vai trò đang giữ / danh
 *     sách vai trò để gán đổi từ "Đang tải…" sang trống khi có
 *     dữ liệu — tải xong nghe như im lặng, không biết đã có bao
 *     nhiêu vai trò (cùng lý do vòng 45 ghi số bác sĩ). Ghi số
 *     đã tải vào chính vùng status đó (sr-only khi có dữ liệu)
 *     và gắn aria-busy cho hai khối trong lúc đang tải/lưu.
 * (3) ManageBrowse Label in Name: nút gửi khi đang tải hiện
 *     "Đang xử lý…" trơ, tên truy cập mất ngữ cảnh searchLabel
 *     (NoticeGroups: "Tải lại danh sách nhóm thông báo" biến
 *     mất — các màn anh em vòng 37/41/42/45 đã có aria-label
 *     bắt đầu bằng đúng chữ đang hiện); placeholder ô tìm
 *     client-side "Nhập tên hoặc mã để lọc…" và placeholder
 *     trường tìm kiếm (vd "Ví dụ: 01000") là chữ đang hiện
 *     nhưng không nằm trong tên truy cập của ô — người dùng
 *     giọng nói nói theo placeholder không khớp (vòng 45 đã
 *     xử lý placeholder ô mã bác sĩ theo cùng nguyên tắc).
 * (4) ManageBrowse phân trang: dòng "Trang x / y" chỉ hiện bằng
 *     mắt; đổi trang focus vẫn ở nút Trang trước/sau, số trang
 *     mới không được thông báo. Dòng đó thành role="status"
 *     luôn mounted cùng nav phân trang.
 * (5) TinNhanClient focus về ô sai: thiếu mã người nhận thì
 *     vòng 30 chỉ chuyển focus tới ô nhập mã trực tiếp khi
 *     danh sách bác sĩ tải LỖI; đang tải hoặc tải xong mà không
 *     có bác sĩ nào chọn được thì focus vẫn vào ô chọn trống
 *     (ngõ cụt, required mà không chọn được gì) thay vì ô nhập
 *     trực tiếp là đường duy nhất dùng được.
 * (6) NoticeGroups không còn khuyết riêng: nhãn truyền cho
 *     khung dùng chung là chữ đang hiện; các sửa ở (3)/(4) của
 *     ManageBrowse áp cho nó — khóa hồi quy tại đây.
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — residual, không nhận đã kiểm bằng screen reader, không
 * giả PASS; test chỉ khóa cấu trúc ARIA/tên truy cập/focus
 * trong mã. Không login thật, không gửi tin/gán vai trò thật.
 */

const browse = readFileSync(join(process.cwd(), 'src/components/ManageBrowse.tsx'), 'utf8');
const tinNhan = readFileSync(join(process.cwd(), 'src/components/TinNhanClient.tsx'), 'utf8');
const groups = readFileSync(join(process.cwd(), 'src/components/NoticeGroups.tsx'), 'utf8');
const detail = readFileSync(
  join(process.cwd(), 'src/app/nguoi-dung/[account]/UserDetailClient.tsx'),
  'utf8',
);

describe('MRQC r48 S3 a11y — UserDetailClient tải hồ sơ: vùng sống luôn mounted, focus không rơi body', () => {
  it('không còn ErrorState dùng chung cho lỗi tải hồ sơ, khối lỗi tự vẽ luôn mounted', () => {
    expect(detail).not.toContain('<ErrorState');
    expect(detail).toContain('<span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">');
    expect(detail).toContain('Không tải được hồ sơ người dùng: ${loadError}');
  });

  it('vùng status hồ sơ luôn mounted báo đang tải/đang thử lại/đã tải kèm tài khoản', () => {
    expect(detail).toContain('<p role="status" className="sr-only">');
    expect(detail).toContain("'Đang thử lại tải hồ sơ người dùng…'");
    expect(detail).toContain("'Đang tải hồ sơ người dùng…'");
    expect(detail).toContain('`Đã tải hồ sơ người dùng ${account}`');
  });

  it('thử lại giữ khối lỗi mounted, nút có ngữ cảnh + aria-disabled/aria-busy + chặn gửi trùng', () => {
    // load(fromRetry) không xóa lỗi lúc bắt đầu thử lại.
    expect(detail).toContain('const load = useCallback(async (fromRetry = false) => {');
    expect(detail).toContain('if (!fromRetry) {');
    expect(detail).toContain('aria-label={`Thử lại tải hồ sơ người dùng ${account}`}');
    expect(detail).toContain('aria-disabled={loadRetrying || undefined}');
    expect(detail).toContain('aria-busy={loadRetrying || undefined}');
    expect(detail).toContain('if (fromRetry && loadRetryingRef.current) return;');
    expect(detail).toContain('onClick={() => { if (!loadRetrying) void load(true); }}');
  });

  it('thử lại thành công chuyển focus tới tiêu đề hồ sơ thay vì rơi về body', () => {
    expect(detail).toContain('const profileHeadingRef = useRef<HTMLHeadingElement>(null);');
    expect(detail).toContain('const loadRetryRef = useRef<HTMLButtonElement>(null);');
    expect(detail).toContain('if (fromRetry && document.activeElement === loadRetryRef.current)');
    expect(detail).toContain('requestAnimationFrame(() => profileHeadingRef.current?.focus());');
    expect(detail).toContain('<h2 ref={profileHeadingRef} tabIndex={-1}');
    expect(detail).toContain('Hồ sơ người dùng<span className="sr-only"> {account}</span>');
  });
});

describe('MRQC r48 S3 a11y — UserDetailClient vai trò: số đã tải được thông báo, aria-busy', () => {
  it('status vai trò đang giữ ghi số đã tải thay vì đổi sang trống', () => {
    expect(detail).toContain('`Đã tải ${roles.length} vai trò đang giữ`');
    expect(detail).toContain('data-testid="nguoi-dung-roles" aria-busy={(roles === null && !rolesError) || undefined}');
  });

  it('status danh sách vai trò để gán ghi số đã tải, khối gán aria-busy khi tải/lưu', () => {
    expect(detail).toContain('`Đã tải danh sách vai trò: ${options.length} vai trò để chọn`');
    expect(detail).toContain(
      'data-testid="nguoi-dung-role-assign" aria-busy={(saving || (options === null && !loadError)) || undefined}',
    );
  });
});

describe('MRQC r48 S3 a11y — ManageBrowse Label in Name + phân trang', () => {
  it('nút gửi đang tải: tên truy cập bắt đầu bằng chữ đang hiện kèm searchLabel', () => {
    expect(browse).toContain(
      'aria-label={loading ? `Đang xử lý… ${searchLabel}` : undefined}',
    );
    expect(browse).toContain("{loading ? 'Đang xử lý…' : searchLabel}");
    // NoticeGroups hưởng sửa này qua searchLabel của nó.
    expect(groups).toContain('searchLabel="Tải lại danh sách nhóm thông báo"');
  });

  it('placeholder ô tìm client-side nằm trong tên truy cập của ô', () => {
    expect(browse).toContain('placeholder="Nhập tên hoặc mã để lọc…"');
    expect(browse).toContain(
      "aria-label={`${clientSearchLabel ?? 'Tìm kiếm trong danh sách đã tải'} (Nhập tên hoặc mã để lọc…)`}",
    );
    expect(groups).toContain('clientSearchLabel="Tìm nhóm thông báo"');
  });

  it('placeholder trường tìm kiếm nằm trong tên truy cập của trường', () => {
    expect(browse).toContain(
      'aria-label={f.placeholder ? `${f.label} (${f.placeholder})` : undefined}',
    );
    // name/autoComplete của trường giữ nguyên.
    expect(browse).toContain('name={f.name}');
    expect(browse).toContain('autoComplete="off"');
  });

  it('dòng số trang là vùng status để đổi trang được thông báo', () => {
    expect(browse).toContain('<span role="status" className="text-sm text-slate-700">');
    expect(browse).toContain('Trang {effectivePage} / {totalPages}');
  });
});

describe('MRQC r48 S3 a11y — TinNhanClient focus về ô dùng được khi thiếu mã người nhận', () => {
  it('không có bác sĩ nào chọn được (lỗi/đang tải/rỗng) thì focus ô nhập mã trực tiếp', () => {
    expect(tinNhan).toContain(
      "if (!doctors.some((d) => trimmedCode(d.RYDM))) document.getElementById('mrqc-tin-nhan-zyysgh-direct')?.focus(); else document.getElementById('mrqc-tin-nhan-zyysgh')?.focus();",
    );
    // Hai ô vẫn cùng aria-invalid/describedby như vòng 29/30.
    expect(tinNhan).toContain('id="mrqc-tin-nhan-zyysgh" name="zyysgh" autoComplete="off"');
    expect(tinNhan).toContain('id="mrqc-tin-nhan-zyysgh-direct" name="zyysghDirect" autoComplete="off"');
  });
});
