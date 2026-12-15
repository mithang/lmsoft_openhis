import { describe, expect, it } from 'vitest';
import { CIS_WRITE_ACTIONS, coerceWriteArgs, findCisWriteAction } from '@/lib/cis-write';

describe('dot-149 CIS write allowlist', () => {
  it('có form ghi cho các trang action chính', () => {
    for (const slug of ['kham-benh', 'duyet-y-lenh', 'thuc-hien-y-lenh', 'nhap-vien',
      'truyen-dich', 'don-thuoc', 'chi-dinh', 'sinh-hieu', 'di-ung', 'hoi-chan',
      'lich-hen-phong-kham', 'dang-ky-kham']) {
      expect(CIS_WRITE_ACTIONS[slug]?.length, slug).toBeGreaterThan(0);
    }
  });

  it('SaveMedicalRecord map đúng domain gốc', () => {
    const cfg = findCisWriteAction('kham-benh', 'SaveMedicalRecord');
    expect(cfg?.service).toBe('IMedicalRecordDmnService');
    expect(cfg?.method).toBe('SaveMedicalRecord');
    expect(cfg?.irreversible).toBe(true);
  });

  it('action ngoài allowlist bị chặn', () => {
    expect(findCisWriteAction('kham-benh', 'DeleteEverything')).toBeNull();
    expect(findCisWriteAction('trang-khong-co', 'SaveMedicalRecord')).toBeNull();
  });

  it('coerce JSON/number và chặn thiếu trường bắt buộc', () => {
    const cfg = findCisWriteAction('di-ung', 'SaveAllergyInfo')!;
    expect(coerceWriteArgs(cfg, {})).toHaveProperty('error');
    expect(coerceWriteArgs(cfg, { entity: '{sai json' })).toHaveProperty('error');
    const ok = coerceWriteArgs(cfg, { entity: '{"blh":"01000","xmmc":"Penicillin"}' });
    expect(ok).toEqual({ args: { entity: { blh: '01000', xmmc: 'Penicillin' } } });

    const audit = findCisWriteAction('duyet-y-lenh', 'submitOrderListbyPat')!;
    const coerced = coerceWriteArgs(audit, { patList: '01000', Yzxz: '1', orderList: '[]' });
    expect(coerced).toEqual({ args: { patList: '01000', Yzxz: 1, orderList: [] } });
  });

  it('mọi action có service/method/field đúng tên gốc', () => {
    for (const [slug, actions] of Object.entries(CIS_WRITE_ACTIONS)) {
      for (const a of actions) {
        expect(a.service, `${slug}/${a.action}`).toMatch(/^I[A-Z]/);
        expect(a.method.length, `${slug}/${a.action}`).toBeGreaterThan(0);
        expect(a.fields.length, `${slug}/${a.action}`).toBeGreaterThan(0);
      }
    }
  });
});
