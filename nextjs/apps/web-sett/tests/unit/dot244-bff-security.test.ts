import { describe, expect, it } from 'vitest';
import { sanitizeParityParams } from '@/lib/sett-parity';

/** dot-244: identity client khai trong entity/mảng lồng cũng bị bỏ. */
describe('dot-244 Sett sanitize đệ quy', () => {
  it('bỏ identity mọi độ sâu, giữ dữ liệu nghiệp vụ', () => {
    expect(
      sanitizeParityParams({
        organizeId: 'x',
        entity: { OrganizeId: 'y', CreatorCode: 'hacker', patid: '100000' },
        list: [{ userCode: 'hacker', sl: 2 }],
      }),
    ).toEqual({ entity: { patid: '100000' }, list: [{ sl: 2 }] });
  });
});
