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
      expect(cfg.note.toLowerCase()).toContain('gốc');
    }
  });
  it('dot-161: danh-muc VisitDeptSet + vat-ly-tri-lieu Rehab nối method gốc', () => {
    expect(CIS_WORKSPACES['danh-muc'].service).toBe('IVisitDeptSetDmnService');
    expect(CIS_WORKSPACES['danh-muc'].method).toBe('SelectVisitDeptSet');
    expect(CIS_WORKSPACES['danh-muc'].fields.map((f) => f.name)).toEqual(['keyword']);
    expect(CIS_WORKSPACES['vat-ly-tri-lieu'].service).toBe('IDoctorserviceDmnService');
    expect(CIS_WORKSPACES['vat-ly-tri-lieu'].method).toBe('GetSfxmZxksSelectJson');
    // interface (zyh, kspy): zyh=orgId do BFF tiêm, field tra cứu là kspy
    expect(CIS_WORKSPACES['vat-ly-tri-lieu'].fields.map((f) => f.name)).toEqual(['kspy']);
  });
  it('PatientList/MedicalRecord hết stub', () => {
    expect(CIS_WORKSPACES['danh-sach-benh-nhan'].method).toBe('GetPatientVisitList');
    expect(CIS_WORKSPACES['kham-benh'].service).toBe('ITreatmentDmnService');
  });
});
