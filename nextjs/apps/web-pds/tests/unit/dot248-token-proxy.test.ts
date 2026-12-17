import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-248 GetTokenbyProxy/helper code + token forwarding', () => {
  it('shim ResponseResultCode values match the 10000/40004/20000 API envelopes', () => {
    const pdsShim = read(
      '../../../Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/Shims/UtilShims.cs',
    );
    expect(pdsShim).toContain('SUCCESS = 10000, FAILED = 40004, ERROR = 20000');

    const cisShim = read(
      '../../../Newtouch.HIS.CIS/Newtouch.CIS.Infrastructure/Compat/BinaryStubs.cs',
    );
    expect(cisShim).toContain('SUCCESS = 10000');
    expect(cisShim).toContain('FAIL = 40004');
    expect(cisShim).toContain('ERROR = 20000');
  });

  it('SiteCisAPIHelper forwards an authenticated GUID token, keeps proxy mint otherwise', () => {
    const helper = read(
      '../../../Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/SiteCisAPIHelper.cs',
    );
    expect(helper).toContain('string forwardToken = null, string forwardTokenType = null');
    // JWT (BFF web-pds) is not forwarded: CIS.API only validates GUID tokens.
    expect(helper).toContain('!IsJwtShape(forwardToken)');
    expect(helper).toContain('api/Auth/GetTokenbyProxy');

    const ctrl = read(
      '../../../Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/HospitalizationPharmacyController.cs',
    );
    expect(ctrl).toContain('forwardToken: req.Token, forwardTokenType: req.TokenType');
  });

  it('CIS hospitalized update returns data on success and helpers guard null data', () => {
    const cis = read(
      '../../../Newtouch.HIS.CIS/Newtouch.CIS.API/Controllers/HospitalizedBusinessController.cs',
    );
    expect(cis.match(/resp\.data = true;/g)).toHaveLength(2);

    const baseHelper = read(
      '../../../Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/SiteBaseAPIHelper.cs',
    );
    expect(baseHelper).toContain('resp != null && resp.code == ResponseResultCode.SUCCESS && resp.data != null');

    const settHelper = read(
      '../../../Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/SiteSettAPIHelper.cs',
    );
    expect(settHelper).toContain('resp != null && resp.code == ResponseResultCode.SUCCESS && resp.data != null');
  });
});
