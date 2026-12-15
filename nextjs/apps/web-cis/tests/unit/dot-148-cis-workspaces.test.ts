import { describe, expect, it } from 'vitest';
import { CIS_WORKSPACES } from '@/lib/cis-workspaces';

describe('dot-148 CIS workspaces', () => {
  it('mọi trang stub đã nối có service/method domain gốc', () => {
    const entries = Object.entries(CIS_WORKSPACES);
    expect(entries.length).toBeGreaterThanOrEqual(30);
    for (const [slug, cfg] of entries) {
      expect(slug).toMatch(/^[a-z0-9-]+$/);
      expect(cfg.service).toMatch(/^I[A-Z]/);
      expect(cfg.method.length).toBeGreaterThan(2);
      expect(cfg.note).toContain('gốc');
    }
  });
  it('PatientList/MedicalRecord hết stub', () => {
    expect(CIS_WORKSPACES['danh-sach-benh-nhan'].method).toBe('GetPatientVisitList');
    expect(CIS_WORKSPACES['kham-benh'].service).toBe('ITreatmentDmnService');
  });
});
