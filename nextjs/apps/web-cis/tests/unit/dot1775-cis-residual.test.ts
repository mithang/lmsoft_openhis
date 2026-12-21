import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TreatmentInfoSchema } from '@/lib/cis-api';
import { InHosPatientRowSchema } from '@/lib/settapi';

/**
 * dot-1775 CIS residual (stacked dot-1767 7a5c16752):
 * - settapi census looseStr/looseNum còn union string/number/boolean:
 *   field object/mảng ném vỡ cả danh sách nội trú; zyts '+5'/'.5'/'5.'
 *   thành null. Envelope code chuỗi số/msg object vỡ cả envelope.
 * - Component còn `!json?.ok`: ok:'false'/1 (truthy) từng qua guard
 *   như thành công (LogoutButton đã !== true từ dot-1640). Giữ nguyên
 *   literal LoginForm/RoundingList/OutpRegSearch theo source-lock
 *   dot-1619/1631 — residual ghi trong report.
 * - Form tra cứu còn thiếu name/aria-label; option khu RoundingList
 *   key trùng khi ward trùng tên.
 * - Fix-forward literal stale dot-463 (CisWriteForm đã !json?.ok từ
 *   trước, nay json?.ok !== true).
 * Source-lock dot-1548/1597/1631/1690 giữ nguyên văn.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1775 settapi census object không vỡ danh sách', () => {
  it('field object/mảng/boolean thành null, vô hướng giữ như cũ', () => {
    const row = InHosPatientRowSchema.parse({
      zyh: {},
      xm: ['A'],
      xb: true,
      zybz: 3,
      nl: 25,
      zyts: {},
    });
    expect(row.zyh).toBeNull();
    expect(row.xm).toBeNull();
    expect(row.xb).toBeNull();
    expect(row.zybz).toBe('3');
    expect(row.nl).toBe('25');
    expect(row.zyts).toBeNull();
  });

  it("zyts '+5'/'.5'/'5.' đọc được, hex/khoa học/boolean là thiếu", () => {
    expect(InHosPatientRowSchema.parse({ zyts: '+5' }).zyts).toBe(5);
    expect(InHosPatientRowSchema.parse({ zyts: '.5' }).zyts).toBe(0.5);
    expect(InHosPatientRowSchema.parse({ zyts: '5.' }).zyts).toBe(5);
    expect(InHosPatientRowSchema.parse({ zyts: '0x10' }).zyts).toBeNull();
    expect(InHosPatientRowSchema.parse({ zyts: '1e2' }).zyts).toBeNull();
    expect(InHosPatientRowSchema.parse({ zyts: true }).zyts).toBeNull();
    expect(InHosPatientRowSchema.parse({ zyts: [] }).zyts).toBeNull();
  });

  it('envelope code qua parseDecimalIntParam, msg qua looseMsg', () => {
    const code = src('lib/settapi.ts');
    expect(code).toContain('.transform((v) => parseDecimalIntParam(v))');
    expect(code).toContain('msg: looseMsg');
    expect(code).toContain('sub_msg: looseMsg');
    expect(code).not.toContain('code: z.number()');
    expect(code).not.toContain('union([z.string(), z.number(), z.boolean()])');
    expect(code).not.toContain('union([z.number(), z.string(), z.boolean()])');
  });
});

describe('dot-1775 fix-forward verify dot-1767 FAIL', () => {
  it('nullableStr cis-api: object/mảng thành null thật, không String hoá', () => {
    expect(TreatmentInfoSchema.parse({ xm: {} }).xm).toBeNull();
    expect(TreatmentInfoSchema.parse({ xm: ['A'] }).xm).toBeNull();
    expect(TreatmentInfoSchema.parse({ mjzbz: [] }).mjzbz).toBeNull();
    expect(TreatmentInfoSchema.parse({ mjzbz: ['1'] }).mjzbz).toBeNull();
    expect(TreatmentInfoSchema.parse({ mjzbz: 1 }).mjzbz).toBe('1');
    expect(TreatmentInfoSchema.parse({ xm: 'A' }).xm).toBe('A');
    expect(TreatmentInfoSchema.parse({ xm: true }).xm).toBeNull();
    expect(TreatmentInfoSchema.parse({ xm: NaN }).xm).toBeNull();
  });
});

describe('dot-1775 ok phải đúng true', () => {
  it('component ngoài guard 1619/1631 dùng !== true / === true', () => {
    for (const rel of [
      'components/CatalogClient.tsx',
      'components/CisWorkspace.tsx',
      'components/CisWriteForm.tsx',
      'components/DictionaryLookup.tsx',
      'components/DoctorAdviceSearch.tsx',
      'components/DrugUsageDictionary.tsx',
      'components/InpatientInfoSearch.tsx',
      'components/LisPacsBrowser.tsx',
      'components/PatientRecord360Search.tsx',
      'components/RealMenu.tsx',
      'components/TreatmentInfoSearch.tsx',
      'components/WardBedClient.tsx',
      'app/nguoi-dung/UsersClient.tsx',
      'app/nguoi-dung/[account]/UserDetailClient.tsx',
    ]) {
      expect(src(rel), rel).not.toContain('!json?.ok');
      expect(src(rel), rel).not.toContain('!body?.ok');
      expect(src(rel), rel).toMatch(/(json|body)\?\.ok !== true/);
    }
    for (const rel of [
      'components/EncounterSearch.tsx',
      'components/PatientSearch.tsx',
    ]) {
      expect(src(rel), rel).toContain('json.ok === true');
      expect(src(rel), rel).not.toContain('res.ok && json.ok &&');
    }
  });

  it('literal guard dot-1619/1631 giữ nguyên văn', () => {
    for (const rel of [
      'components/LoginForm.tsx',
      'components/RoundingList.tsx',
      'components/OutpRegSearch.tsx',
    ]) {
      expect(src(rel), rel).toContain('!res.ok || json?.ok !== true');
    }
  });
});

describe('dot-1775 form name/aria-label + key khu', () => {
  it('ô tra cứu có name, ô thiếu aria-label đã bổ sung', () => {
    const checks: Array<[string, string]> = [
      ['components/DictionaryLookup.tsx', 'name="keyword"'],
      ['components/DoctorAdviceSearch.tsx', 'name="zyh"'],
      ['components/DoctorAdviceSearch.tsx', 'name="yzzt"'],
      ['components/DrugUsageDictionary.tsx', 'name="copiedYfCode"'],
      ['components/EncounterSearch.tsx', 'aria-label="Số khám bệnh"'],
      ['components/InpatientInfoSearch.tsx', 'name="xm"'],
      ['components/LisPacsBrowser.tsx', 'name="keyword"'],
      ['components/OutpRegSearch.tsx', 'aria-label="Mã thẻ"'],
      ['components/PatientRecord360Search.tsx', 'name="mzh"'],
      ['components/PatientSearch.tsx', 'name="ksrq"'],
      ['components/PatientSearch.tsx', 'aria-label="Đến ngày"'],
      ['components/RoundingList.tsx', 'name="ward"'],
      ['components/TreatmentInfoSearch.tsx', 'name="mzh"'],
    ];
    for (const [rel, literal] of checks) {
      expect(src(rel), rel).toContain(literal);
    }
    expect(src('components/RoundingList.tsx')).toContain(
      'key={`${w}-${wi}`}',
    );
  });
});
