import { describe, expect, it } from 'vitest';
import { buildPersonalPasswordPayload, validatePersonalPassword } from '@/lib/hosp-api';
import { hospApiUrl } from '@/lib/env';

describe('dot-162 hosp-api — đổi mật khẩu cá nhân Sett', () => {
  it('validate đúng gốc SubmitPersonalPassword(newpwd, renewpwd), không mật khẩu cũ', () => {
    expect(validatePersonalPassword('abc123', 'abc123')).toBeNull();
    expect(validatePersonalPassword('', '')).toContain('mật khẩu mới');
    expect(validatePersonalPassword('abc123', 'abc124')).toContain('không khớp');
    expect(validatePersonalPassword('123456', '123456')).toContain('phức tạp');
    expect(validatePersonalPassword('abcdef', 'abcdef')).toContain('phức tạp');
    expect(validatePersonalPassword('ab1', 'ab1')).toContain('phức tạp');
  });

  it('payload chỉ newpwd + envelope, userCode từ session operator', () => {
    const payload = buildPersonalPasswordPayload(
      'abc123',
      'tok',
      { userCode: '000000', userName: 'Admin', organizeId: 'org-1' } as never,
      new Date(2026, 11, 16, 6, 30, 0),
    );
    expect(payload.newpwd).toBe('abc123');
    expect(payload.userCode).toBe('000000');
    expect(payload.OrganizeId).toBe('org-1');
    expect(payload.TokenType).toBe('base.api');
    expect(payload).not.toHaveProperty('renewpwd');
    expect(payload).not.toHaveProperty('oldPassword');
  });

  it('HOSP_API_URL mặc định 127.0.0.1:5333', () => {
    const prev = process.env.HOSP_API_URL;
    delete process.env.HOSP_API_URL;
    try {
      expect(hospApiUrl()).toBe('http://127.0.0.1:5333');
    } finally {
      if (prev !== undefined) process.env.HOSP_API_URL = prev;
    }
  });
});
