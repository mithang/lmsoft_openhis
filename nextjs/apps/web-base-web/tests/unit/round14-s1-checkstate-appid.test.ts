import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sanitizeBasePayload } from '@/lib/base-actions';
import { buildBaseEnvelope } from '@/lib/base-api';
import { identityPayloadHash } from '@/lib/identity-sig';

/**
 * Vòng 14 slice S1 — checkstate ủy quyền cơ sở cho ứng dụng
 * (LC-030/036, họ F3).
 *
 * Bằng chứng vòng 13: lưu ủy quyền có một hàng giả trong SQL nhưng
 * API đọc trả checkstate bằng 0, giao diện hiện 0/1 và danh sách chỉ
 * có một cơ sở cấp cao nhất, cơ sở mới tạo không xuất hiện.
 *
 * Gốc rễ đã kiểm chứng theo khóa:
 * - Đường ghi: Application_UpdateAuthOrganizeList nhận
 *   keyValue là Id ứng dụng và orgList là các Id cơ sở, ghi
 *   Sys_OrganizeApplication(ApplicationId, OrganizeId).
 * - Đường đọc đúng: Organize_GetAuthOrganizeList nhận appid là Id
 *   ứng dụng, GetAuthedOrgListByAppId nối OrganizeId với
 *   Sys_Organize.Id, checkstate đếm theo Id cơ sở. Hai khóa khớp.
 * - Lỗi nằm ở BFF web-base-web: appid bị cắt hai lần (sanitize coi
 *   là trường identity cấm, rồi buildBaseEnvelope coi là khóa
 *   envelope) nên backend không nhận appid, rơi nhánh chỉ liệt kê
 *   cơ sở cấp cao nhất và danh sách đã ủy quyền rỗng.
 *
 * Sửa tối thiểu: chỉ action đọc này được giữ appid scalar cấp cao
 * nhất qua cả hai lớp; mọi action khác, appid lồng sâu và các
 * trường identity còn lại vẫn bị cắt. Secret trong test là giá trị
 * giả cố định, không phải secret thật.
 */

const ACTION = 'Organize_GetAuthOrganizeList';
const IDENTITY = { userCode: '000000', userName: 'Quản trị' };
const TEST_SECRET = 'secret-gia-vong14-s1-du-dai-32-ky-tu-tro-len';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('vòng 14 S1 sanitize giữ appid đúng một action đọc', () => {
  it('giữ appid và appId cấp cao nhất cho Organize_GetAuthOrganizeList', () => {
    expect(sanitizeBasePayload({ appid: 'app-1' }, ACTION)).toEqual({ appid: 'app-1' });
    expect(sanitizeBasePayload({ appId: 'app-1' }, ACTION)).toEqual({ appId: 'app-1' });
  });

  it('action khác hoặc thiếu action vẫn cắt appid như identity envelope', () => {
    expect(sanitizeBasePayload({ appid: 'app-1', keyword: 'x' })).toEqual({ keyword: 'x' });
    expect(
      sanitizeBasePayload({ appid: 'app-1', keyword: 'x' }, 'Application_UpdateAuthOrganizeList'),
    ).toEqual({ keyword: 'x' });
    expect(sanitizeBasePayload({ appId: 'app-1' }, 'Organize_GetGridJson')).toEqual({});
  });

  it('appid lồng entity/mảng và appid không phải scalar đều bị cắt', () => {
    expect(
      sanitizeBasePayload(
        { entity: { appid: 'app-1', Name: 'Cơ sở' }, rows: [{ appid: 'app-2' }] },
        ACTION,
      ),
    ).toEqual({ entity: { Name: 'Cơ sở' }, rows: [{}] });
    expect(sanitizeBasePayload({ appid: { id: 'app-1' } }, ACTION)).toEqual({});
    expect(sanitizeBasePayload({ appid: ['app-1'] }, ACTION)).toEqual({});
    expect(sanitizeBasePayload({ appid: null }, ACTION)).toEqual({});
  });

  it('các trường identity còn lại vẫn bị cắt ngay cả ở action được ngoại lệ', () => {
    expect(
      sanitizeBasePayload(
        {
          appid: 'app-1',
          organizeid: 'org-khac',
          TOKEN: 'token-khac',
          userCode: 'hacker',
          identitySig: 'gia',
          identityNonce: 'gia',
        },
        ACTION,
      ),
    ).toEqual({ appid: 'app-1' });
  });
});

describe('vòng 14 S1 envelope không cắt appid lần hai', () => {
  it('giữ appid khi action đúng, identity envelope vẫn do máy chủ ghi', () => {
    const env = buildBaseEnvelope(
      { appid: 'app-1', OrganizeId: 'org-khac', userCode: 'hacker' },
      'token-server',
      IDENTITY,
      'org-1',
      new Date(Date.UTC(2026, 11, 30, 1, 0, 0)),
      ACTION,
    );
    expect(env['appid']).toBe('app-1');
    expect(env['OrganizeId']).toBe('org-1');
    expect(env['userCode']).toBe('000000');
    expect(env['Token']).toBe('token-server');
  });

  it('action khác hoặc không khai action vẫn cắt appid khỏi envelope', () => {
    const other = buildBaseEnvelope(
      { appid: 'app-1', keyword: 'x' },
      'token-server',
      IDENTITY,
      'org-1',
      new Date(),
      'Organize_GetGridJson',
    );
    expect('appid' in other).toBe(false);
    const noAction = buildBaseEnvelope(
      { appid: 'app-1', keyword: 'x' },
      'token-server',
      IDENTITY,
      'org-1',
    );
    expect('appid' in noAction).toBe(false);
  });

  it('chuỗi sanitize rồi envelope giữ nguyên khóa ứng dụng tới backend', () => {
    const payload = sanitizeBasePayload({ appid: 'app-zzfake' }, ACTION);
    const env = buildBaseEnvelope(payload, 'token-server', IDENTITY, 'org-1', new Date(), ACTION);
    expect(env['appid']).toBe('app-zzfake');
  });

  it('appid nằm trong payload hiệu lực đã ký, chữ ký khớp cách backend kiểm', () => {
    vi.stubEnv('BFF_SESSION_SECRET', TEST_SECRET);
    const env = buildBaseEnvelope(
      { appid: 'app-1' },
      'token-server',
      IDENTITY,
      'org-1',
      new Date(Date.UTC(2026, 11, 30, 1, 0, 0)),
      ACTION,
    );
    const nonce = env['identityNonce'] as string;
    const timestamp = env['Timestamp'] as string;
    expect(nonce).toMatch(/^[A-Za-z0-9_-]{22}$/);
    const parts = [
      'ohis-next-identity:base-hosp:v2',
      'base.api',
      ACTION,
      '000000',
      'Quản trị',
      'org-1',
      timestamp,
      nonce,
      identityPayloadHash({ appid: 'app-1' }),
    ];
    const expected = createHmac('sha256', TEST_SECRET)
      .update(parts.map((p) => `${p.length}:${p}`).join('|'))
      .digest('base64url');
    expect(env['identitySig']).toBe(expected);
  });
});

describe('vòng 14 S1 khóa đọc và ghi phía backend khớp nhau', () => {
  const repoRoot = join(process.cwd(), '..', '..', '..');
  const read = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

  it('đọc theo appid là Id ứng dụng, checkstate đếm theo Id cơ sở', () => {
    const sys = read(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys.cs',
    );
    expect(sys).toContain('var appid = P(r, "appid", "appId");');
    expect(sys).toContain('GetAuthedOrgListByAppId(appid)');
    expect(sys).toContain('checkstate: current.Count(t => t.Id == item.Id)');
    // Nhánh thiếu appid chỉ liệt kê cơ sở cấp cao nhất — đúng dấu
    // hiệu vòng 13 khi BFF cắt mất appid.
    expect(sys).toContain('GetValidTopOrgList()');
  });

  it('ghi theo keyValue là Id ứng dụng và orgList là Id cơ sở, cùng bảng ủy quyền', () => {
    const domain = read(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/SysApplicationDmnService.cs',
    );
    expect(domain).toContain('on a.OrganizeId = b.Id');
    expect(domain).toContain('a.ApplicationId = @appId');
    expect(domain).toContain(
      'insert into Sys_OrganizeApplication(Id, OrganizeId, ApplicationId, CreateTime, CreatorCode,zt)',
    );
    expect(domain).toContain('from Sys_Organize where Id in (');
  });

  it('BFF truyền action vào sanitize để ngoại lệ chỉ áp đúng action đọc', () => {
    const bff = readFileSync(join(process.cwd(), 'src/lib/base-bff.ts'), 'utf8');
    expect(bff).toContain('sanitizeBasePayload(rawInput, action)');
  });
});
