import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseNoticeSendAck } from '@/lib/notice-client';
import { noticeSendSuccessText } from '@/lib/notice-send';

/**
 * dot-2479 review60: union dot-2473/dot-2474 để lại NoticeSendForm
 * import trùng noticeSendSuccessText (notice-send + notice-client)
 * và khối if(successText) không đóng } trước parseNoticeSendAck —
 * rebuild FAIL cú pháp. Fix hợp nhất MỘT luật ack: thành công chỉ
 * khi cả parseNoticeSendAck lẫn noticeSendSuccessText(json) cùng
 * xác nhận recipientCount (giao hai kiểm tra, giữ trần 500 của
 * dot-2473 + clear message/nhánh ack lệch của dot-2474).
 */
const form = readFileSync(join(process.cwd(), 'src/components/NoticeSendForm.tsx'), 'utf8');

describe('dot2479 NoticeSendForm một luật ack recipientCount', () => {
  it('không import trùng noticeSendSuccessText, một nhánh thành công duy nhất', () => {
    const imports = form.match(/^import .*noticeSendSuccessText.*$/gm) ?? [];
    expect(imports).toHaveLength(1);
    expect(form).toContain('parseNoticeSendAck(json)');
    expect(form).toContain('noticeSendSuccessText(json)');
    expect(form).toContain('if (recipientCount !== null && successText)');
    expect(form.match(/setResult\(\{ ok: true/g) ?? []).toHaveLength(1);
    expect(form).not.toContain('Đã gửi thông báo tới ${user.trim()}');
  });

  it('ack hợp lệ: cả hai kiểm tra cùng qua, text theo recipientCount + caveat phiên kết nối', () => {
    const ack = { ok: true, data: { recipientCount: 2 } };
    expect(parseNoticeSendAck(ack)).toBe(2);
    const text = noticeSendSuccessText(ack);
    expect(text).toContain('2 mã người nhận');
    expect(text).toContain('đang kết nối');
  });

  it('ack lệch (kể cả vượt trần 500): ít nhất một kiểm tra chặn, không thành công giả', () => {
    for (const bad of [
      null,
      {},
      { ok: true },
      { ok: true, data: {} },
      { ok: true, data: { recipientCount: 0 } },
      { ok: true, data: { recipientCount: 1.5 } },
      { ok: true, data: { recipientCount: '2' } },
      { ok: false, data: { recipientCount: 2 } },
      { ok: true, data: { recipientCount: 501 } },
    ]) {
      const passes = parseNoticeSendAck(bad) !== null && noticeSendSuccessText(bad) !== null;
      expect(passes, JSON.stringify(bad)).toBe(false);
    }
  });
});
