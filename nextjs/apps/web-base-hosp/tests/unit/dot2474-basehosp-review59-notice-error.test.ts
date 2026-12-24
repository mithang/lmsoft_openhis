import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2474 review vòng 59 slice 2 (Notice A114/A115 + Error A067).
 * Đối chiếu gốc: HOSP.Web ErrorController.Forbidden chỉ
 * Content("Forbidden"); HandlerAuthorizeAttribute từ chối quyền bằng
 * Content alert "không đủ quyền, truy cập bị từ chối" thay toàn bộ
 * kết quả action (không redirect, [HandlerAuthorize] ở HOSP.Web bị
 * comment); FrameworkAuthorizationFilter phiên chết -> /Login/Index.
 * HOSP.API SendNoticeToUser: FindUser không thấy/không kết nối vẫn
 * SUCCESS, resp.data = message — "gửi thành công" không có nghĩa
 * người nhận đã nhận, backend không lưu hộp tin.
 * Defect Next còn lại sau dot-2459 (validator/403 page):
 * 1. Trang /forbidden mồ côi — không đường nào dẫn tới; BFF 403
 *    (NO_ORGANIZE/NO_USER) ở NoticeCenter/NoticeRealtime hiện lỗi
 *    inline kèm nút Thử lại/kết nối lại không bao giờ thành công,
 *    realtime còn tự nối lại 12 lần cho cả 401/403 terminal và cả
 *    khi hub handshake từ chối (onclose lên lịch nối lại đè error).
 * 2. NoticeSendForm bỏ qua recipientCount của ack dot-2459, echo
 *    nguyên mã người nhận và báo "Đã gửi thông báo tới <mã>" như đã
 *    giao tận tay, kể cả ack hỏng/thiếu count vẫn báo thành công.
 */
describe('dot2474 lib/notice-client thuần', () => {
  it('403 -> /forbidden; 401/400/502 không redirect forbidden', async () => {
    const { forbiddenRedirectPath } = await import('@/lib/notice-client');
    expect(forbiddenRedirectPath(403)).toBe('/forbidden');
    for (const s of [200, 400, 401, 404, 502]) {
      expect(forbiddenRedirectPath(s), String(s)).toBeNull();
    }
  });

  it('negotiate: 401/403 terminal không tự nối lại; 502/lỗi mạng được nối lại', async () => {
    const { isRetryableNoticeStatus } = await import('@/lib/notice-client');
    expect(isRetryableNoticeStatus(401)).toBe(false);
    expect(isRetryableNoticeStatus(403)).toBe(false);
    expect(isRetryableNoticeStatus(502)).toBe(true);
    expect(isRetryableNoticeStatus(500)).toBe(true);
    expect(isRetryableNoticeStatus(null)).toBe(true);
  });

  it('ack gửi: chỉ ok+recipientCount nguyên >=1; text trung thực, không echo mã/nội dung', async () => {
    const { parseNoticeSendAck, noticeSendSuccessText } = await import('@/lib/notice-client');
    expect(parseNoticeSendAck({ ok: true, data: { recipientCount: 2 } })).toBe(2);
    for (const bad of [
      null,
      'ok',
      { ok: true },
      { ok: true, data: {} },
      { ok: true, data: { recipientCount: 0 } },
      { ok: true, data: { recipientCount: 1.5 } },
      { ok: true, data: { recipientCount: '2' } },
      { ok: false, data: { recipientCount: 2 } },
    ]) {
      expect(parseNoticeSendAck(bad), JSON.stringify(bad)).toBeNull();
    }
    const text = noticeSendSuccessText(2);
    expect(text).toContain('2');
    expect(text).toContain('đang kết nối');
    expect(text).not.toContain('000000');
  });
});

describe('dot2474 wiring component (đọc source)', () => {
  const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

  it('NoticeCenter + NoticeRealtime wire 403 -> /forbidden, realtime không retry terminal/handshake-error', () => {
    const center = read('src/components/NoticeCenter.tsx');
    expect(center).toContain('forbiddenRedirectPath');
    expect(center).toContain('window.location.assign');
    const realtime = read('src/components/NoticeRealtime.tsx');
    expect(realtime).toContain('forbiddenRedirectPath');
    expect(realtime).toContain('isRetryableNoticeStatus');
    expect(realtime).toContain('terminalRef');
  });

  it('NoticeSendForm dùng ack recipientCount, bỏ echo mã người nhận + báo giao tận tay', () => {
    const form = read('src/components/NoticeSendForm.tsx');
    expect(form).toContain('parseNoticeSendAck');
    expect(form).toContain('noticeSendSuccessText');
    expect(form).not.toContain('Đã gửi thông báo tới ${user.trim()}');
  });
});
