import { describe, expect, it } from 'vitest';
import {
  emrDate, emrDocData, emrEntity, emrHtml, emrPage, emrReqStr, emrResultCount, emrRows, emrStr,
} from '@/lib/emr-bff';

describe('dot-145 — zod schema BFF /api/emr/*', () => {
  it('emrStr mặc định rỗng, cắt khoảng trắng, giới hạn độ dài', () => {
    expect(emrStr.parse(undefined)).toBe('');
    expect(emrStr.parse('  abc ')).toBe('abc');
    expect(emrStr.safeParse('x'.repeat(513)).success).toBe(false);
  });

  it('emrReqStr bắt buộc không rỗng', () => {
    expect(emrReqStr.safeParse('').success).toBe(false);
    expect(emrReqStr.safeParse('   ').success).toBe(false);
    expect(emrReqStr.parse('01000')).toBe('01000');
  });

  it('emrDate chỉ nhận yyyy-MM-dd (kèm giờ tùy chọn); rỗng → undefined để bỏ field khỏi payload', () => {
    expect(emrDate.parse(undefined)).toBeUndefined();
    expect(emrDate.parse('')).toBeUndefined();
    // Payload grid điều dưỡng không được chứa kssj:''/jsrq:'' (backend DateTime?
    // binding '' fail → 40004, dot-145 reverify).
    const payload = JSON.parse(JSON.stringify({
      hllx: '', kssj: emrDate.parse(undefined), jsrq: emrDate.parse(''), zyh: '01000',
    }));
    expect(payload).toEqual({ hllx: '', zyh: '01000' });
    expect(emrDate.parse('2026-12-15')).toBe('2026-12-15');
    expect(emrDate.parse('2026-12-15 08:30:00')).toBe('2026-12-15 08:30:00');
    expect(emrDate.safeParse('15/12/2026').success).toBe(false);
    expect(emrDate.safeParse('hôm nay').success).toBe(false);
  });

  it('emrPage/emrRows ép kiểu từ query string và chặn ngoài khoảng', () => {
    expect(emrPage.parse(undefined)).toBe(1);
    expect(emrPage.parse('3')).toBe(3);
    expect(emrPage.safeParse('0').success).toBe(false);
    expect(emrRows.parse(undefined)).toBe(50);
    expect(emrRows.parse('100')).toBe(100);
    expect(emrRows.safeParse('501').success).toBe(false);
    expect(emrRows.safeParse('abc').success).toBe(false);
  });

  it('entity/html/docData đúng kiểu ghi', () => {
    expect(emrEntity.parse({ zyh: '01000', px: 1 })).toEqual({ zyh: '01000', px: 1 });
    expect(emrEntity.safeParse([1, 2]).success).toBe(false);
    expect(emrHtml.parse('<p>x</p>')).toBe('<p>x</p>');
    expect(emrDocData.parse(undefined)).toEqual([]);
    expect(emrDocData.parse([{ k: 'v' }])).toEqual([{ k: 'v' }]);
  });

  it('emrResultCount: paged/mảng/object/null', () => {
    expect(emrResultCount({ rows: [1, 2, 3], total: 9 })).toBe(3);
    expect(emrResultCount([1, 2])).toBe(2);
    expect(emrResultCount({ html: '<p>x</p>' })).toBe(1);
    expect(emrResultCount(null)).toBe(0);
    expect(emrResultCount(true)).toBe(1);
  });
});
