import { describe, expect, it } from 'vitest';
import { authTypeLabel, filterRegApps, normalizeRegApp, type RegApp } from '@/lib/reg-apps';

/**
 * Unit dot-123 #135 — ứng dụng hệ thống (GetRegAppList).
 * Fixture = dòng THẬT probe-gate dot-123 (12 dòng; EMR/CIS authType 2,
 * Oh_Newtouch_Clinic authType 1 duy nhất, MRQC domain localhost:28341,
 * host rỗng cả 12). KHÔNG gọi mạng.
 */
const ROWS: RegApp[] = [
  normalizeRegApp({ authId: '0f185a21-2039-4e66-8ea7-3836643e07e9', appId: 'EMR', appName: 'Newtouch Y te dam may Benh an dien tu', domain: '', host: '', authType: 2 }),
  normalizeRegApp({ authId: 'a1', appId: 'His.NextJS', appName: 'Next.js BFF Portal', domain: '', host: '', authType: 2 }),
  normalizeRegApp({ authId: 'a2', appId: 'Oh_Newtouch_Clinic', appName: 'Ma nguon mo Y te Phong kham dam may', domain: '', host: '', authType: 1 }),
  normalizeRegApp({ authId: 'a3', appId: 'MRQC', appName: 'Ma nguon mo Y te dam may Kiem soat chat luong He thong', domain: 'http://localhost:28341/', host: '', authType: 2 }),
];

describe('normalizeRegApp', () => {
  it('giữ nguyên văn field thật probe', () => {
    expect(ROWS[0]).toEqual({
      authId: '0f185a21-2039-4e66-8ea7-3836643e07e9',
      appId: 'EMR',
      appName: 'Newtouch Y te dam may Benh an dien tu',
      domain: '',
      host: '',
      authType: 2,
    });
  });
  it('chấp nhận PascalCase + null/missing không crash', () => {
    expect(normalizeRegApp({ AppId: 'CIS', AppName: 'x', AuthType: 2 }).appId).toBe('CIS');
    expect(normalizeRegApp(null)).toEqual({ authId: '', appId: '', appName: '', domain: '', host: '', authType: null });
    expect(normalizeRegApp({ appId: 123, authType: '2' })).toMatchObject({ appId: '', authType: null });
  });
});

describe('authTypeLabel', () => {
  it('1=Web, 2=WebApi, lạ hiện nguyên số', () => {
    expect(authTypeLabel(1)).toBe('Web');
    expect(authTypeLabel(2)).toBe('WebApi');
    expect(authTypeLabel(9)).toBe('Không rõ (9)');
    expect(authTypeLabel(null)).toBe('Không rõ');
  });
});

describe('filterRegApps', () => {
  it('keyword rỗng/trắng trả đủ', () => {
    expect(filterRegApps(ROWS, '')).toHaveLength(4);
    expect(filterRegApps(ROWS, '  ')).toHaveLength(4);
  });
  it('lọc theo AppId/tên/domain không phân biệt hoa/thường', () => {
    expect(filterRegApps(ROWS, 'his.nextjs').map((r) => r.appId)).toEqual(['His.NextJS']);
    expect(filterRegApps(ROWS, 'phong kham').map((r) => r.appId)).toEqual(['Oh_Newtouch_Clinic']);
    expect(filterRegApps(ROWS, '28341').map((r) => r.appId)).toEqual(['MRQC']);
  });
  it('không khớp → rỗng', () => {
    expect(filterRegApps(ROWS, 'khong-ton-tai-xyz')).toHaveLength(0);
  });
});
