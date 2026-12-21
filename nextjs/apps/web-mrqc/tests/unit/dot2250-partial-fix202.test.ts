import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { objectRows } from '@/lib/code-match';

/**
 * dot-2250 partial-fix202 (verify242): objectRows tang FE web-mrqc
 * con loc lang dong rac (dot-2145) du BFF da fail-closed dot-2248.
 * Spec doi chieu truc tiep:
 * - BFF manage-api typedRows = z.array(rowSchema) strict; list long
 *   bllx/blmb null/thieu -> [] (rong that), WaitProc null -> []
 *   (typedRows(...).nullable() + data ?? []); mrqc-api applyRows =
 *   z.array(MedicalApplySchema) strict (don-xin). Payload FE hop le
 *   luon mang phan tu object (entity/VO .NET: MedicalBlController
 *   List<VO>, QcController ToList(), NoticeJob/MsgQueue/LIS
 *   List<VO> — spec day du comment typedRows dot-2248).
 * - 17 call site o 10 component deu co nhanh null -> throw loi tai
 *   tuong minh san co.
 * Loc lang bien payload lech spec thanh danh sach thieu dong gia
 * thanh cong. Nay bat ky dong rac nao -> null; [] rong that va
 * mang toan object (ke ca {}) giu nguyen.
 */
describe('dot-2250 web-mrqc objectRows FE fail-closed', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

  it('mang toan object giu nguyen thu tu + ban sao, [] rong that giu []', () => {
    const a = { Id: '1' };
    const b = { Id: '2' };
    const input = [a, b];
    const out = objectRows(input);
    expect(out).toEqual([a, b]);
    expect(out).not.toBe(input);
    expect(objectRows([{}])).toEqual([{}]);
    expect(objectRows([])).toEqual([]);
  });

  it('dong rac o bat ky vi tri -> null, khong loc thanh thieu dong gia', () => {
    const a = { Id: '1' };
    for (const junk of [null, undefined, 1, 'x', true, [a]]) {
      expect(objectRows([junk, a])).toBeNull();
      expect(objectRows([a, junk])).toBeNull();
      expect(objectRows([junk])).toBeNull();
    }
  });

  it('khong phai mang -> null nhu cu', () => {
    for (const v of [null, undefined, {}, 'x', 1, true]) expect(objectRows(v)).toBeNull();
  });

  it('17 call site giu nguyen va deu co nhanh null -> throw', () => {
    const files: [string, number][] = [
      ['src/components/DonXinClient.tsx', 1],
      ['src/components/HangMucClient.tsx', 3],
      ['src/components/PatientSearch.tsx', 1],
      ['src/components/StaffByDuty.tsx', 1],
      ['src/components/SysConfigClient.tsx', 1],
      ['src/components/TinNhanClient.tsx', 2],
      ['src/components/ManageBrowse.tsx', 1],
      ['src/components/ChamDiemClient.tsx', 3],
      ['src/components/BllxTree.tsx', 2],
      ['src/components/HangMucTypes.tsx', 2],
    ];
    let total = 0;
    for (const [rel, n] of files) {
      const s = read(rel);
      expect(s.match(/objectRows</g), rel).toHaveLength(n);
      expect(s, rel).toContain('=== null');
      expect(s, rel).toContain('throw new Error');
      total += n;
    }
    expect(total).toBe(17);
  });

  it('source-lock: FE khong con filter loc lang; BFF strict + rong that giu', () => {
    const codeMatch = read('src/lib/code-match.ts');
    expect(codeMatch).not.toContain('value.filter');
    expect(codeMatch).toContain('dot-2250');
    const manage = read('src/lib/manage-api.ts');
    expect(manage).toContain('return z.array(rowSchema);');
    expect(manage).toContain('typedRows(BllxRecordSchema).nullish().transform((rows) => rows ?? [])');
    expect(manage).toContain('typedRows(BlmbRecordSchema).nullish().transform((rows) => rows ?? [])');
    expect(manage).toContain('typedRows(MsgNoticeQueueSchema).nullable()');
    const mrqc = read('src/lib/mrqc-api.ts');
    expect(mrqc).toContain('const applyRows = z.array(MedicalApplySchema);');
  });
});
