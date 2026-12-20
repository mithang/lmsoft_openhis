import { describe, expect, it } from 'vitest';
import {
  DEMO_ORGANIZE_ID,
  MANAGE_APP_ID,
  formatManageTimestamp,
  manageEnvelope,
} from '@/lib/manage-api';
import { normalizeRegApp } from '@/lib/reg-apps';

describe('app-detail — envelope ApplicationQuery (dot-103 #102)', () => {
  it('envelope AppId = AppId của app cần tra cứu, KHÔNG phải AppId caller', () => {
    // ApplicationQuery dùng request.AppId làm khóa tra cứu (probe-gate
    // dot-103: His.NextJS → dòng His.NextJS, HIS.BaseAPI → dòng HIS.BaseAPI).
    const env = manageEnvelope('', DEMO_ORGANIZE_ID, 'HIS.BaseAPI');
    expect(env.AppId).toBe('HIS.BaseAPI');
    expect(env.OrganizeId).toBe(DEMO_ORGANIZE_ID);
    expect(env.Data).toBe('');
  });

  it('mặc định envelope AppId = AppId BFF His.NextJS (các action khác)', () => {
    expect(manageEnvelope('', DEMO_ORGANIZE_ID).AppId).toBe(MANAGE_APP_ID);
    expect(MANAGE_APP_ID).toBe('His.NextJS');
  });

  it('timestamp envelope đúng format vendor yyyy-MM-dd HH:mm:ss', () => {
    expect(formatManageTimestamp(new Date(Date.UTC(2026, 11, 13, 10, 30, 5)) /* dot-2050: instant UTC -> giờ ICT */)).toBe('2026-12-13 17:30:05');
    expect(formatManageTimestamp()).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it('chuẩn hóa đúng 1 dict ApplicationQuery thật (probe-gate dot-103)', () => {
    expect(
      normalizeRegApp({
        AuthId: '1E9D6934-490C-4303-9D94-D192FB2EC28A',
        AppId: 'His.NextJS',
        AppName: 'Next.js BFF Portal',
        Domain: '',
        Host: '',
        AuthType: 2,
      }),
    ).toEqual({
      authId: '1E9D6934-490C-4303-9D94-D192FB2EC28A',
      appId: 'His.NextJS',
      appName: 'Next.js BFF Portal',
      domain: '',
      host: '',
      authType: 2,
    });
  });

  it('chuẩn hóa đúng app .NET thứ hai — trang chi tiết không hardcode His.NextJS', () => {
    const app = normalizeRegApp({
      AuthId: 'fb1213af-8646-4518-9cf2-b73cea59712b',
      AppId: 'HIS.BaseAPI',
      AppName: 'Ma nguon mo Y te He thong Base Giao dien',
      Domain: '',
      Host: '',
      AuthType: 2,
    });
    expect(app.appId).toBe('HIS.BaseAPI');
    expect(app.appName).toContain('Base');
    expect(app.authId).not.toBe('1E9D6934-490C-4303-9D94-D192FB2EC28A');
  });

  it('Domain/Host rỗng giữ rỗng — trang hiện "—", không bịa giá trị', () => {
    const app = normalizeRegApp({ AppId: 'His.NextJS', Domain: '', Host: '' });
    expect(app.domain).toBe('');
    expect(app.host).toBe('');
  });
});
