import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 29 slice S3 web-base-web — a11y/form, họ disjoint: biểu
 * mẫu đổi mật khẩu cá nhân (ChangePasswordClient, mới ở vòng 28
 * S2, chưa qua rà a11y nào; các vòng 22–28 đã xử lưới CRUD, tab,
 * hộp thoại, panel chọn, nút tải lại/đăng xuất/đăng nhập — không
 * chạm file này).
 * Quy trình sáu bước: (1) Planning: rà WCAG 2.2 AA trên file —
 * 2.4.3 thứ tự tiêu điểm, 3.3.1 nhận diện lỗi, 3.3.2 nhãn/gợi ý,
 * 1.3.5 xác định mục đích nhập, 4.1.3 thông báo trạng thái.
 * Lỗi thật tìm được: (a) nút gửi + hai ô mật khẩu tự vô hiệu
 * bằng disabled gốc khi đang gửi — bấm nút hoặc Enter trong ô
 * xác nhận thì phần tử đang giữ tiêu điểm bị vô hiệu, tiêu điểm
 * rơi về đầu trang; lỗi máy chủ/thông báo thành công hiện ra
 * không nhận tiêu điểm nên người dùng bàn phím không biết kết
 * quả (đúng mẫu lỗi vòng 28 S4 nhưng ở file mới). (b) Không có
 * thẻ form: Enter ở ô mật khẩu mới không gửi được, chỉ ô xác
 * nhận có handler Enter riêng. (c) Lỗi validate hiện hai lần
 * (banner role=alert + dòng lỗi dưới ô) và banner không xóa khi
 * sửa ô, trình đọc màn hình đọc trùng rồi đọc lỗi cũ. (d) Gợi ý
 * quy tắc mật khẩu không gắn aria-describedby vào ô nào; ô tài
 * khoản không id/htmlFor/name/autocomplete; dấu * bắt buộc nằm
 * trong nhãn đọc thành tiếng.
 * Senior tự duyệt: sửa đúng một file ChangePasswordClient theo
 * mẫu đã chốt vòng 25 S4b/28 S4 — aria-disabled + guard busyRef
 * sẵn có, ô nhập readOnly khi đang gửi (giữ tiêu điểm, không sửa
 * giữa chừng), lỗi máy chủ/thông báo nhận tiêu điểm qua vùng
 * tabIndex -1 sau khi hết bận, thẻ form thật (Enter gửi ở mọi
 * ô), lỗi validate chỉ ở đúng ô, gợi ý gắn aria-describedby,
 * nhãn htmlFor tường minh, dấu * aria-hidden. Không đổi nghiệp
 * vụ/API/route/window.confirm/thứ tự validate, không sửa Shell,
 * không tabIndex dương. DOD: test đỏ trước, targeted xanh, tsc
 * phạm vi xanh, đích chạm ≥44px giữ nguyên, tiếng Việt có dấu.
 * (2) Review kế hoạch: 1 file mã + test này + tài liệu, disjoint
 * slice khác vòng 29. (3) Development như trên. (4) Testing:
 * test này + dot-r28-s2-mustchange + a11y vòng 27/28 + tsc phạm
 * vi, không build/login/POST thật. (5) Review kết quả: đối
 * chiếu guard gửi lặp, tiêu điểm, nhãn, không mất khóa cũ.
 * (6) Publishing: parent merge/push, worker chỉ commit trên
 * nhánh dot-r29-baseweb-s3-a11y, không merge/push.
 * Residual trung thực: chưa kiểm bằng trình đọc màn hình thật
 * (NVDA/VoiceOver/Orca không có trong VM) và chưa kiểm live
 * trong slice này; web-checker live của vòng cần xác nhận bằng
 * bàn phím thật trên trang đổi mật khẩu (Enter ở ô mật khẩu mới
 * gửi được, tiêu điểm không rơi về đầu trang khi đang gửi, lỗi
 * máy chủ/thông báo thành công nhận tiêu điểm).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const client = read('src/app/doi-mat-khau/ChangePasswordClient.tsx');

describe('vòng 29 S3: đổi mật khẩu không mất tiêu điểm khi đang gửi', () => {
  it('nút gửi dùng aria-disabled + guard busyRef, không disabled gốc tự vô hiệu', () => {
    expect(client).not.toContain(' disabled={busy}');
    expect(client).toContain('aria-disabled={busy}');
    expect(client).toContain('aria-busy={busy || undefined}');
    // Guard gửi lặp đồng bộ vẫn đứng đầu submit, trước mọi xóa lỗi.
    expect(client.indexOf('if (busyRef.current) return;')).toBeLessThan(
      client.indexOf("setError('');"),
    );
    expect(client).toContain('aria-disabled:cursor-not-allowed aria-disabled:opacity-70');
  });

  it('hai ô mật khẩu readOnly khi đang gửi thay disabled, giữ tiêu điểm và không sửa giữa chừng', () => {
    expect(client.match(/readOnly=\{busy\}/g)).toHaveLength(2);
    expect(client.match(/aria-readonly=\{busy \? true : undefined\}/g)).toHaveLength(2);
  });

  it('lỗi máy chủ và thông báo thành công nhận tiêu điểm sau khi hết bận', () => {
    expect(client).toContain('const errorRef = useRef<HTMLParagraphElement | null>(null);');
    expect(client).toContain('const noticeRef = useRef<HTMLParagraphElement | null>(null);');
    expect(client).toContain('const pendingResultFocusRef = useRef(false);');
    expect(client).toContain('pendingResultFocusRef.current = true;');
    expect(client).toContain('if (busy || !pendingResultFocusRef.current) return;');
    expect(client).toContain('(errorRef.current ?? noticeRef.current)?.focus();');
    expect(client).toContain('ref={errorRef}');
    expect(client).toContain('ref={noticeRef}');
    expect(client.match(/tabIndex=\{-1\}/g)?.length).toBeGreaterThanOrEqual(3);
    expect(client).not.toMatch(/tabIndex=\{[1-9]/);
  });
});

describe('vòng 29 S3: thẻ form thật, Enter gửi ở mọi ô', () => {
  it('form noValidate có nhãn, onSubmit chặn mặc định rồi gọi submit', () => {
    expect(client).toContain('<form');
    expect(client).toContain('noValidate');
    expect(client).toContain('aria-label="Biểu mẫu đổi mật khẩu cá nhân"');
    expect(client).toContain('onSubmit={(e) => { e.preventDefault(); void submit(); }}');
    expect(client).toContain('type="submit"');
    // Bỏ handler Enter riêng của ô xác nhận: form lo cả hai ô.
    expect(client).not.toContain("e.key === 'Enter'");
    expect(client).not.toContain('onClick={() => void submit()}');
  });

  it('giữ nguyên nghiệp vụ: validate, confirm, BFF, xóa ô khi thành công, chuyển trang khi phiên hạn chế', () => {
    expect(client).toContain('validatePersonalPassword(newpwd, renewpwd)');
    expect(client).toContain("window.confirm('Đổi mật khẩu của tài khoản đang đăng nhập?')");
    expect(client).toContain("fetch('/api/doi-mat-khau'");
    expect(client).toContain("setNewpwd('');");
    expect(client).toContain("setRenewpwd('');");
    expect(client).toContain("window.location.assign('/');");
    expect(client).toContain('Hệ thống buộc đổi mật khẩu');
  });
});

describe('vòng 29 S3: lỗi validate một chỗ, gợi ý và nhãn gắn đúng ô', () => {
  it('lỗi validate chỉ ở dòng dưới ô sai, không banner trùng không tự xóa', () => {
    const failField = client.slice(
      client.indexOf('function failField'),
      client.indexOf('function clearFieldError'),
    );
    expect(failField).not.toContain('setError(');
    expect(failField).toContain('setFieldError({ name, message });');
    expect(failField).toContain('change-password-${name}');
    expect(client).toContain("aria-invalid={fieldError?.name === 'newpwd' ? true : undefined}");
    expect(client).toContain("aria-invalid={fieldError?.name === 'renewpwd' ? true : undefined}");
  });

  it('gợi ý quy tắc mật khẩu gắn aria-describedby vào cả hai ô, kèm id lỗi khi có', () => {
    expect(client).toContain('id="change-password-hint"');
    expect(client).toContain(
      "aria-describedby={fieldError?.name === 'newpwd' ? 'change-password-hint change-password-newpwd-error' : 'change-password-hint'}",
    );
    expect(client).toContain(
      "aria-describedby={fieldError?.name === 'renewpwd' ? 'change-password-hint change-password-renewpwd-error' : 'change-password-hint'}",
    );
    expect(client).toContain('Mật khẩu mới 6-16 ký tự, phải bao gồm chữ cái và số.');
  });

  it('nhãn htmlFor tường minh, ô tài khoản có mục đích nhập, dấu * không đọc thành tiếng', () => {
    expect(client).toContain('htmlFor="change-password-account"');
    expect(client).toContain('id="change-password-account"');
    expect(client).toContain('name="username"');
    expect(client).toContain('autoComplete="username"');
    expect(client).toContain('htmlFor="change-password-newpwd"');
    expect(client).toContain('htmlFor="change-password-renewpwd"');
    expect(client.match(/<span aria-hidden="true"> \*<\/span>/g)).toHaveLength(2);
    expect(client).not.toContain('Mật khẩu mới *');
    expect(client).not.toContain('Xác nhận mật khẩu mới *');
    expect(client.match(/aria-required="true"/g)).toHaveLength(2);
  });

  it('đích chạm ≥44px và viền tiêu điểm mẫu 3 giữ nguyên, không Shell', () => {
    expect(client).toContain('min-h-[48px]');
    expect(client).toContain('focus:border-[#003087] focus:ring-2 focus:ring-[#003087]');
    expect(client).not.toContain('#0A5C8C');
    expect(client).not.toContain("from '@/components/Shell'");
  });
});
