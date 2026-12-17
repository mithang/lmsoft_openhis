import { describe, expect, it } from 'vitest';
import { sanitizeHerpPayload } from '@/lib/herp-actions';

/** dot-285: sanitize bỏ identity client khai không phân biệt hoa-thường,
 * kể cả lồng trong entity/mảng (backend .NET bind JSON case-insensitive). */
describe('dot285 sanitizeHerpPayload', () => {
  it('bỏ biến thể hoa-thường ở cấp cao nhất, entity và mảng; giữ trường nghiệp vụ', () => {
    const out = sanitizeHerpPayload({
      ORGANIZEID: 'org-khac',
      UserCode: 'hacker',
      keyword: 'gạc',
      entity: { OrganizeID: 'org-khac', DEPTCODE: 'K01', StaffId: 's1', name: 'Kho A' },
      items: [{ RYGH: '999999', Token: 'x', qty: 2 }],
    });
    expect(out).toEqual({
      keyword: 'gạc',
      entity: { name: 'Kho A' },
      items: [{ qty: 2 }],
    });
  });
});
