import { describe, expect, it } from 'vitest';
import { parityEnvelope, sanitizeParityParams } from '@/lib/pds-parity';

/** dot-244: envelope không để client ghi đè identity (thường/nested). */
describe('dot-244 PDS sanitize đệ quy', () => {
  it('bỏ identity mọi độ sâu + envelope giữ session', () => {
    expect(
      sanitizeParityParams({ organizeId: 'x', entity: { UserCode: 'hacker', ypCode: 'A' } }),
    ).toEqual({ entity: { ypCode: 'A' } });
    const env = parityEnvelope({ organizeId: 'org-session', userCode: '000000' }, { organizeId: 'x' });
    expect(env.OrganizeId).toBe('org-session');
    expect(env).not.toHaveProperty('organizeId');
  });
});
