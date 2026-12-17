import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-245: 3 action Empowerment* PDS bat buoc token (helper Base da gan token F14). */
const root = join(process.cwd(), '..', '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

describe('dot-245 PDS Empowerment auth', () => {
  it('ca 3 action Empowerment co DefaultAuthorize', () => {
    const s = read('Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PharmacyDepartmentController.cs');
    for (const a of [
      'EmpowermentPharmacyDepartmentQuery',
      'EmpowermentPharmacyDepartment',
      'EmpowermentPharmacyDepartmentAndRemoveOld',
    ]) {
      expect(s).toContain(`[HttpPost("${a}")]\n        [DefaultAuthorize]`);
    }
  });
});
