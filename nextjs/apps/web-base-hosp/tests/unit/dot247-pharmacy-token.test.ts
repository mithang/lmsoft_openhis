import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-247 pharmacy empowerment service-token forwarding', () => {
  it('forwards the authenticated service token to PDS instead of proxy mint', () => {
    const helper = read(
      '../../../Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Infrastructure/SitePdsAPIHelper.cs',
    );
    // Forward path: token already authenticated by HOSP.API CommonExecute,
    // PDS [DefaultAuthorize] still validates it in shared Redis DB0.
    expect(helper).toContain('string forwardToken = null, string forwardTokenType = null');
    expect(helper).toContain('AttachToken(req, forwardToken,');
    // Original web flow keeps proxy mint when no token is forwarded.
    expect(helper).toContain('api/Auth/GetTokenbyProxy');
    // dot-249: shim SUCCESS is "10000"; helper compares against the const.
    expect(helper).toContain('string.Equals(resp.code, APIRequestHelper.ResponseResultCode.SUCCESS');

    const app = read(
      '../../../Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Application/Implementation/SystemManage/SysPharmacyDepartmentApp.cs',
    );
    expect(app).toContain('forwardToken, forwardTokenType');
    expect(app).toContain('apiResp.data == null');

    const ctrl = read(
      '../../../Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Pharmacy.cs',
    );
    expect(ctrl).toContain('Org(r), r.Token, r.TokenType');
    expect(ctrl).toContain('p, r.Token, r.TokenType');
    expect(ctrl).toContain('PList(r, "p", "yfbmList"), r.Token, r.TokenType');
  });
});
