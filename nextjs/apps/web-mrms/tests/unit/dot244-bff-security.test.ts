import { describe, expect, it } from 'vitest';
import { sanitizeParityParams } from '@/lib/mrms-api';

describe('dot-244 MRMS sanitize đệ quy', () => {
  it('bỏ identity mọi độ sâu', () => {
    expect(
      sanitizeParityParams({ token: 'x', entity: { RYGH: 'hacker', zyh: '01000' } }),
    ).toEqual({ entity: { zyh: '01000' } });
  });
});
