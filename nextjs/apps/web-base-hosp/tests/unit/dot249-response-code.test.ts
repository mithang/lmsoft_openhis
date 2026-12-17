import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-249 ResponseResultCode shim values', () => {
  it('string-code shims use the Lib.Base numeric success code 10000', () => {
    const baseShim = read(
      '../../../Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Shims/LegacyShims.cs',
    );
    expect(baseShim).toContain('public const string SUCCESS = "10000";');
    expect(baseShim).not.toContain('SUCCESS = "success"');

    const settShim = read('../../../Newtouch.Sett.Infrastructure/Domain/Helpers.cs');
    expect(settShim).toContain('public const string SUCCESS = "10000";');
    expect(settShim).not.toContain('SUCCESS = "200"');
  });

  it('SitePdsApiHelper compares against the shim SUCCESS const', () => {
    const helper = read(
      '../../../Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Infrastructure/SitePdsAPIHelper.cs',
    );
    expect(helper).toContain(
      'string.Equals(resp.code, APIRequestHelper.ResponseResultCode.SUCCESS',
    );
  });
});
