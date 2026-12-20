import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  herpAckMessageText, herpFallbackColumnKeys, herpFallbackLabel,
} from '@/lib/herp-grid-fallback';

/**
 * dot-1741 (xếp chồng dot-1731): residual ackMessage còn tra
 * casing exact trong khi cột fallback đã qua helper dot-1731 —
 * nhãn ack LABELS[k] exact nên DJH/FPH/ZT biến thể casing rơi
 * fieldLabel thô, và câu ack Message/Msg (PascalCase) không được
 * nhận mà lọt extra dạng "Message: …"; message rỗng/null còn che
 * msg có giá trị. Nay ack qua herpAckMessageText (message trước
 * msg, exact trước biến thể, chỉ chuỗi khác rỗng) + nhãn qua
 * herpFallbackLabel; lọc extra bỏ message/msg mọi casing.
 * Không đụng kho/tra-ve, Shell.
 */
describe('dot-1741 Herp residual ack biến thể casing', () => {
  it('Message/Msg biến thể casing là câu ack như message/msg', () => {
    expect(herpAckMessageText({ Message: 'Đã duyệt', DJH: 'CT1' }))
      .toBe('Đã duyệt');
    expect(herpAckMessageText({ Msg: 'Đã lưu' })).toBe('Đã lưu');
    expect(herpAckMessageText({ message: 'Đã duyệt' })).toBe('Đã duyệt');
    expect(herpAckMessageText({ msg: 'Đã lưu' })).toBe('Đã lưu');
  });

  it('exact thắng biến thể, message trước msg, rỗng/null không che giá trị thật', () => {
    expect(herpAckMessageText({ Message: 'b', message: 'a' })).toBe('a');
    expect(herpAckMessageText({ msg: 'b', Message: 'a' })).toBe('a');
    expect(herpAckMessageText({ message: '', msg: 'x' })).toBe('x');
    expect(herpAckMessageText({ message: null, Message: 'b' })).toBe('b');
    expect(herpAckMessageText({ Message: '', Msg: 'x' })).toBe('x');
  });

  it('không câu ack trả undefined, giá trị không phải chuỗi không bịa câu', () => {
    expect(herpAckMessageText({ DJH: 'CT1' })).toBeUndefined();
    expect(herpAckMessageText({ Message: 123 })).toBeUndefined();
    expect(herpAckMessageText({})).toBeUndefined();
  });

  it('nhãn ack biến thể casing giữ nhãn nghiệp vụ như cột fallback', () => {
    const labels = {
      djh: 'Số chứng từ', fph: 'Số hóa đơn', zt: 'Trạng thái',
    };
    expect(herpFallbackLabel(labels, 'DJH')).toBe('Số chứng từ');
    expect(herpFallbackLabel(labels, 'FPH')).toBe('Số hóa đơn');
    expect(herpFallbackLabel(labels, 'ZT')).toBe('Trạng thái');
    expect(herpFallbackLabel(labels, 'djh')).toBe('Số chứng từ');
  });

  it('wiring: ack qua helper, không còn LABELS[k]/message exact; exact13 không vỡ', () => {
    const views = readFileSync(
      join(process.cwd(), 'src/components/HerpViews.tsx'),
      'utf8',
    );
    const ack = views.slice(
      views.indexOf('function ackMessage'),
      views.indexOf('export function HerpGridView'),
    );
    expect(ack).toContain('herpAckMessageText(r as Row)');
    expect(ack).toContain('herpFallbackLabel(LABELS, k) ?? fieldLabel(k)');
    expect(ack).toContain("k.toLowerCase() !== 'message'");
    expect(ack).toContain("k.toLowerCase() !== 'msg'");
    expect(views).not.toContain('LABELS[k]');
    // 2 chỗ cột fallback dot-1731 + 1 chỗ ack dot-1741.
    expect(views.match(/herpFallbackLabel\(LABELS, k\)/g)).toHaveLength(3);
    expect(herpFallbackColumnKeys([{
      name: 'n', a: 1, b: 1, c: 1, d: 1, e: 1, f: 1, g: 1, h: 1,
      i: 1, j: 1, fph: 'HD', parentId: 'p',
      OrganizeId: 'o', entityJson: '{}', isLeaf: true,
    }])).toEqual([
      'name', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j',
      'fph', 'parentId',
    ]);
  });
});
