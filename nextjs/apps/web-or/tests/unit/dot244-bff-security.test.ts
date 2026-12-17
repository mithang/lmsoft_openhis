import { describe, expect, it } from 'vitest';
import { sanitizeParityParams } from '@/lib/or-api';

describe('dot-244 OR sanitize đệ quy', () => {
  it('bỏ identity mọi độ sâu', () => {
    expect(
      sanitizeParityParams({ appId: 'x', list: [{ CreatorCode: 'hacker', room: 'P1' }] }),
    ).toEqual({ list: [{ room: 'P1' }] });
  });
});
