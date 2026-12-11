/**
 * Unit test env helper server-side (web-sample).
 * Chỉ kiểm tra logic đọc env / default / lỗi thiếu env — không chứa secret thật.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { baseApiAppId, baseApiUrl, sessionSecret, ssoUrl } from '@/lib/env';

let saved: Record<string, string | undefined>;

beforeEach(() => {
  saved = {
    BASE_API_URL: process.env.BASE_API_URL,
    BASE_API_APP_ID: process.env.BASE_API_APP_ID,
    SSO_URL: process.env.SSO_URL,
    BFF_SESSION_SECRET: process.env.BFF_SESSION_SECRET,
  };
});

afterEach(() => {
  for (const [k, v] of Object.entries(saved)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

describe('baseApiUrl', () => {
  it('trả đúng URL, cắt dấu / cuối', () => {
    process.env.BASE_API_URL = 'http://127.0.0.1:7001/';
    expect(baseApiUrl()).toBe('http://127.0.0.1:7001');
  });

  it('thiếu env thì ném lỗi rõ ràng, không default lén sang host khác', () => {
    delete process.env.BASE_API_URL;
    expect(() => baseApiUrl()).toThrow('Thiếu env BASE_API_URL');
  });
});

describe('baseApiAppId', () => {
  it('mặc định HIS.BaseAPI khi không đặt env', () => {
    delete process.env.BASE_API_APP_ID;
    expect(baseApiAppId()).toBe('HIS.BaseAPI');
  });

  it('ưu tiên giá trị env khi có', () => {
    process.env.BASE_API_APP_ID = 'HIS.BaseAPI';
    expect(baseApiAppId()).toBe('HIS.BaseAPI');
  });
});

describe('ssoUrl', () => {
  it('trả đúng URL, cắt dấu / cuối', () => {
    process.env.SSO_URL = 'http://127.0.0.1:5208/';
    expect(ssoUrl()).toBe('http://127.0.0.1:5208');
  });

  it('thiếu env thì ném lỗi rõ ràng', () => {
    delete process.env.SSO_URL;
    expect(() => ssoUrl()).toThrow('Thiếu env SSO_URL');
  });
});

describe('sessionSecret', () => {
  it('mặc định dev-only khi không đặt env', () => {
    delete process.env.BFF_SESSION_SECRET;
    expect(sessionSecret()).toBe('dev-only-change-me');
  });
});
