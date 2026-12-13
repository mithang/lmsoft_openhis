import { describe, expect, it } from 'vitest';
import { redactBody, redactHeaders } from './redact.js';

describe('redact', () => {
  it('redact Authorization/token/password trong header và body', () => {
    expect(redactHeaders({ Authorization: 'Bearer OHIS:abc', 'X-Trace-Id': 't1' })).toEqual({ Authorization: '[REDACTED]', 'X-Trace-Id': 't1' });
    const body = redactBody({ Data: { Username: '000000', Password: 'md5hex' }, token: 'secret' }) as Record<string, unknown>;
    expect((body['Data'] as Record<string, unknown>)['Password']).toBe('[REDACTED]');
    expect((body['Data'] as Record<string, unknown>)['Username']).toBe('000000');
    expect(body['token']).toBe('[REDACTED]');
  });
});
