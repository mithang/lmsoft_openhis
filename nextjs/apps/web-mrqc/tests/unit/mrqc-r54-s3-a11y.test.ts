import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 54 — S3 tiếp cận (a11y), nền 94b0401c8, phạm vi
 * nhóm người dùng + nhật ký + cấu hình + thông tin cá nhân;
 * không chạm Shell.tsx, globals.css, nhóm hồ sơ/chấm điểm/hạng
 * mục (S2), lib session/secret, HO71. Không đổi endpoint/
 * payload/điều kiện lọc/phân trang, không disabled gốc, chữ
 * nhìn thấy giữ nguyên, tiếng Việt đủ dấu, mẫu 3 (#003087).
 *
 * Khiếm khuyết thật còn tồn tại (residual đã ghi ở vòng 38 S3):
 * focus retention sau thử lại danh sách người dùng
 * (UsersClient). load() xóa loadError ngay lúc bắt đầu nên
 * khối lỗi kèm nút "Thử lại" của ErrorState đang được focus bị
 * tháo khỏi DOM, focus rơi về body suốt lúc tải lại; tải lại
 * thành công cũng không có đích trả focus. Các màn anh em đã
 * sửa đúng mẫu này: SsoAdminGrids (nhật ký, vòng 27/47),
 * SysConfigClient (cấu hình, vòng 26/46), UserDetailClient
 * (chi tiết người dùng, vòng 48) — chỉ danh sách người dùng
 * còn sót. Sửa tối thiểu theo đúng mẫu anh em, không sửa
 * ErrorState dùng chung (packages/ui-web, ngoài phạm vi):
 * (1) không xóa loadError lúc bắt đầu tải — khối lỗi kèm nút
 *     Thử lại còn mounted suốt lúc thử lại, chỉ xóa khi tải
 *     thành công, lỗi lại thì cập nhật chữ tại chỗ;
 * (2) vùng role="status" luôn mounted trong khối lỗi (trống
 *     sr-only) thông báo đang tải lại, như SsoAdminGrids vòng
 *     47 — trước đây bấm Thử lại xong màn hình lặng lẽ chuyển
 *     sang LoadingState, trình đọc không được thông báo;
 * (3) thử lại thành công thì khối lỗi biến mất — focus đang ở
 *     nút Thử lại trong khối lỗi thì chuyển tới dòng đếm kết
 *     quả (tabIndex -1 + vòng focus mẫu 3), tải bằng tìm kiếm/
 *     phân trang/đổi bộ lọc không cướp focus;
 * (4) bấm Thử lại chồng khi đang tải lại bị chặn tại handler
 *     (nút của ErrorState dùng chung không có aria-disabled),
 *     nút vẫn mounted + focus được nên focus không rơi.
 *
 * Assertion cũ bị thay thế có chủ đích, parent cập nhật khi
 * merge ngữ nghĩa (không sửa test slice khác):
 * - mrqc-r6-s2-ui khóa nguyên văn className dòng đếm
 *   'className="mb-2 break-words text-sm text-slate-600"
 *   role="status" data-testid="nguoi-dung-count"' — nay dòng
 *   đếm thêm lớp vòng focus-visible mẫu 3 vì thành đích trả
 *   focus; role/testid giữ nguyên. Test chứa assertion này đã
 *   đỏ sẵn trên nền vì assertion khác, nên không phát sinh
 *   FAIL mới.
 *
 * Đo regression bộ liên quan (mọi mrqc-r*-s3-a11y +
 * users-dot111 + dot1592/dot1624/dot2033 + r6-s2/r10-s2/
 * r14-s2): 59 file/408 test — nền 81 đỏ (gồm 4 test của file
 * này đỏ trước khi sửa), sau sửa 77 đỏ, tập FAIL sau sửa bằng
 * tập FAIL trên nền trừ đúng 4 test mới; 77 đỏ còn lại là đỏ
 * sẵn tích lũy từ các vòng trước, không sửa test slice khác.
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — không khẳng định đã kiểm bằng screen reader, không giả
 * PASS; test chỉ khóa cấu trúc ARIA/focus trong mã nguồn.
 * Residual: nút Thử lại của ErrorState dùng chung vẫn không
 * đổi chữ hiện/tên truy cập khi bận và không có aria-disabled/
 * aria-busy (packages/ui-web ngoài phạm vi slice) — vùng
 * status trong khối lỗi bù thông báo đang tải lại; chờ vòng
 * được sửa component dùng chung.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const users = read('src/app/nguoi-dung/UsersClient.tsx');

describe('MRQC r54 S3 a11y — UsersClient giữ focus khi thử lại danh sách', () => {
  it('load() không xóa lỗi lúc bắt đầu, chỉ xóa khi tải thành công', () => {
    expect(users).not.toContain('setLoading(true);\n    setLoadError(null);');
    const rowsAt = users.indexOf('setRows(pageState.rows);');
    const clearAt = users.indexOf('setLoadError(null);');
    expect(rowsAt).toBeGreaterThan(-1);
    expect(clearAt).toBeGreaterThan(rowsAt);
  });

  it('khối lỗi còn mounted suốt lúc thử lại kèm vùng status luôn mounted', () => {
    expect(users).toContain('data-testid="nguoi-dung-error" ref={errorRef}');
    expect(users).toContain(
      "className={loading ? 'pb-4 text-center text-sm text-slate-600' : 'sr-only'}",
    );
    expect(users).toContain('Đang tải lại danh sách người dùng…');
    expect(users).toContain('title="Không tải được danh sách người dùng"');
  });

  it('thử lại chồng khi đang tải bị chặn tại handler, nút không disabled gốc', () => {
    expect(users).toContain('onRetry={() => { if (!loading) void load(); }}');
    expect(users).not.toContain('onRetry={() => void load()}');
    expect(users).not.toMatch(/\sdisabled=\{/);
  });

  it('thử lại thành công chuyển focus từ khối lỗi tới dòng đếm kết quả', () => {
    expect(users).toContain(
      'const focusInError = errorRef.current?.contains(document.activeElement) ?? false;',
    );
    expect(users).toContain(
      'if (focusInError) requestAnimationFrame(() => countRef.current?.focus());',
    );
    expect(users).toContain('<p ref={countRef} tabIndex={-1}');
    expect(users).toContain('focus-visible:outline-[#003087]" role="status" data-testid="nguoi-dung-count"');
  });

  it('regression: endpoint, tìm kiếm, phân trang aria-disabled, thử lại khoa giữ nguyên', () => {
    expect(users).toContain('fetch(`/api/nguoi-dung?${params.toString()}`');
    expect(users).toContain('aria-label="Tìm kiếm người dùng"');
    expect(users).toContain('aria-disabled={loading || page <= 1 || undefined}');
    expect(users).toContain('aria-disabled={loading || page >= totalPages || undefined}');
    expect(users).toContain('deptSelectRef.current?.focus();');
    expect(users).toContain('role="alert" data-testid="nguoi-dung-dept-error"');
  });
});
