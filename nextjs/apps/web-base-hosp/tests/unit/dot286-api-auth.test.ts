import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-286: scaffold mẫu không nghiệp vụ phải trả NOT_IMPLEMENTED,
 * không trả thành công giả "value1"/"value2" không xác thực. */
const root = resolve(__dirname, '../../../../..');
const scaffoldFiles = [
  'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/ChargeCategoryController.cs',
  'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/MedicineController.cs',
  'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/MedicineFormulationController.cs',
  'Newtouch.HIS.CIS/Newtouch.CIS.API/Controllers/TestsController.cs',
  'Newtouch.HIS.EMR/Newtouch.EMR.API/Controllers/DefaultController.cs',
  'Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/DefaultController.cs',
];

describe('dot286 scaffold NOT_IMPLEMENTED', () => {
  it('không còn trả value1/value2 và có NOT_IMPLEMENTED', () => {
    for (const f of scaffoldFiles) {
      const src = readFileSync(resolve(root, f), 'utf8');
      expect(src, f).not.toContain('"value1", "value2"');
      expect(src, f).not.toContain('return "value"');
      expect(src, f).not.toContain('Content("value")');
      expect(src, f).toContain('NOT_IMPLEMENTED');
    }
  });

  it('trang chủ PDS không còn ghi .NET 6', () => {
    const src = readFileSync(
      resolve(root, 'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/HomeController.cs'),
      'utf8',
    );
    expect(src).not.toContain('.NET 6');
    expect(src).toContain('.NET 8');
  });
});
