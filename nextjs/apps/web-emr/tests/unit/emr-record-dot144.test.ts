import { describe, expect, it } from 'vitest';
import {
  BlmbDataSchema,
  MedDiagSchema,
  MedRecordTreeSchema,
  MedicalPatientSchema,
  filterTemplates,
  groupRecordTree,
  parsePatientQuery,
  parseZyhQuery,
  sexLabel,
} from '@/lib/emr-record';

// Mẫu rút từ probe-gate dot-144 (Manage 8016, zyh 01000).
const PATIENT = {
  DeptCode: 'KS01', DeptName: 'Khoa Noi', BedName: '01', Xm: 'A Binh', Sex: '1',
  Age: '25 tuoi', Ryrq: '2024-10-16 16:28:56.000', Cyrq: null, Zyh: '01000', Fylb: 'Tu chi tra',
};

describe('dot-144 EMR parity — schema/parse', () => {
  it('schema khớp dữ liệu probe thật', () => {
    expect(MedicalPatientSchema.parse(PATIENT).Zyh).toBe('01000');
    expect(MedDiagSchema.parse({ Zyh: '01000', ZdOrder: '1', Zddm: '0.001', Zdmc: 'Cho xac dinh' }).Zdmc).toContain('Cho');
    expect(MedRecordTreeSchema.parse({ Blmc: 'Trang dau benh an', IsRoot: '1' }).IsRoot).toBe('1');
    const blmb = BlmbDataSchema.parse({ blmbRecord: [{ Mbbm: '00338', Mbmc: 'Nhap vien Ghi chep', Bllx: '1' }] });
    expect(blmb.blmbRecord).toHaveLength(1);
  });

  it('parsePatientQuery: mặc định rộng, chặn ngày sai/đảo khoảng', () => {
    expect(parsePatientQuery(new URLSearchParams())).toEqual({
      ksrq: '2020-01-01', jsrq: '2026-12-31', srz: '', brbz: '',
    });
    expect(parsePatientQuery(new URLSearchParams('ksrq=16/10/2024'))).toBeNull();
    expect(parsePatientQuery(new URLSearchParams('ksrq=2026-01-02&jsrq=2026-01-01'))).toBeNull();
    expect(parsePatientQuery(new URLSearchParams('srz=%20A%20'))?.srz).toBe('A');
  });

  it('parseZyhQuery: mặc định 01000, chặn rỗng/quá dài', () => {
    expect(parseZyhQuery(new URLSearchParams())).toEqual({ zyh: '01000' });
    expect(parseZyhQuery(new URLSearchParams('zyh=%20'))).toBeNull();
    expect(parseZyhQuery(new URLSearchParams(`zyh=${'x'.repeat(33)}`))).toBeNull();
  });

  it('filterTemplates theo bllx + từ khóa, groupRecordTree tách gốc/văn bản', () => {
    const rows = [
      { Mbbm: '00338', Mbmc: 'Nhap vien', Bllx: '1', Bllxmc: 'Van thu Noi tru' },
      { Mbbm: '00365', Mbmc: 'Benh trinh', Bllx: '2', Bllxmc: 'Ho so dien bien benh' },
    ];
    expect(filterTemplates(rows, '1', '')).toHaveLength(1);
    expect(filterTemplates(rows, '', 'benh trinh')).toHaveLength(1);
    expect(filterTemplates(rows, '', 'khong-co')).toHaveLength(0);
    const { roots, docs } = groupRecordTree([
      { Blmc: 'Vao/ra vien', IsRoot: '1' },
      { Blmc: '181437', IsRoot: '0', BlId: 'x' },
    ] as never[]);
    expect(roots).toHaveLength(1);
    expect(docs).toHaveLength(1);
  });

  it('sexLabel 1=Nam 2=Nữ, còn lại nguyên văn', () => {
    expect(sexLabel('1')).toBe('Nam');
    expect(sexLabel('2')).toBe('Nữ');
    expect(sexLabel(null)).toBe('');
  });
});
