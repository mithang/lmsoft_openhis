import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * dot-1421: CIS.API host không gọi AppConfig.Init (chỉ CIS Web
 * Program.cs:34 gọi) nên mọi AppConfig.Get/thuộc tính tĩnh trong
 * CIS.Infrastructure reachable qua Invoke đều đọc ""/mặc định, lệch gốc
 * Web: Site*APIHost (cross-host Sett/Base/Yfyk/AuthCenter luôn trả
 * default), TopOrganizeId (@TopOrganizeId của spFieldGetNewID), AppId/
 * Token_ApiManage (AuthenManageHelper.GetToken), RedisConnection,
 * returnHisUrl, yysz_esbBM, GuiAnTelemedicinePlatform_his_01/
 * IntegratedModuleUrl (field initializer proxy), LocalFileBaseDir.
 * Fix: Init(builder.Configuration) trong CIS.API Program.cs sau khi nạp
 * đủ appsettings CIS Web + env (điểm tập trung, đúng gốc Web; Bind chỉ
 * sửa được param method). Kèm Bind map HospitalCode<-OrganizeCodeSd,
 * HospitalName<-HospitalName (MedicineController.GetPriorReviewData tự
 * điền từ AppConfig; method interface duy nhất có 2 param này).
 */
const program = readFileSync(
  '../../../Newtouch.HIS.CIS/Newtouch.CIS.API/Program.cs',
  'utf8',
);
const controller = readFileSync(
  '../../../Newtouch.HIS.CIS/Newtouch.CIS.API/Controllers/CisController.cs',
  'utf8',
);

describe('dot-1421 CIS.API Program.cs Init AppConfig như CIS Web', () => {
  it('gọi AppConfig.Init(builder.Configuration) đúng 1 lần', () => {
    const hits = program.match(/^Newtouch\.CIS\.Compat\.AppConfig\.Init\(builder\.Configuration\);$/gm) ?? [];
    expect(hits).toHaveLength(1);
  });

  it('Init sau khi nạp appsettings CIS Web + env, trước khi build/chạy host', () => {
    const init = program.indexOf('Newtouch.CIS.Compat.AppConfig.Init(builder.Configuration);');
    expect(init).toBeGreaterThan(program.indexOf('AddJsonFile(webAppsettings'));
    expect(init).toBeGreaterThan(program.indexOf('builder.Configuration.AddEnvironmentVariables();'));
    expect(init).toBeLessThan(program.indexOf('builder.WebHost.UseUrls'));
    expect(init).toBeLessThan(program.indexOf('var app = builder.Build();'));
  });

  it('không bịa giá trị cấu hình trong Program.cs (không gán host/key cứng)', () => {
    expect(program).not.toMatch(/Site(Sett|Base|Yfyk|Token|Conmon|Herp|OR)APIHost\s*=/);
    expect(program).not.toContain('"EnableLinkToOR"');
  });
});

describe('dot-1421 Bind map param cấu hình server', () => {
  it('map đủ 3 param -> key gốc, case-insensitive', () => {
    expect(controller).toContain(
      'if (string.Equals(name, "conflinktoOR", StringComparison.OrdinalIgnoreCase)) return "EnableLinkToOR";',
    );
    expect(controller).toContain(
      'if (string.Equals(name, "HospitalCode", StringComparison.OrdinalIgnoreCase)) return "OrganizeCodeSd";',
    );
    expect(controller).toContain(
      'if (string.Equals(name, "HospitalName", StringComparison.OrdinalIgnoreCase)) return "HospitalName";',
    );
    expect(controller).toContain('return ServerConfigKey(name) != null;');
  });

  it('Bind trả cấu hình server, thiếu key -> "", đứng trước identity/client', () => {
    const bind = controller.slice(controller.indexOf('private object Bind('));
    const branch = bind.indexOf('if (IsServerConfigParam(p.Name) && t == typeof(string))');
    expect(branch).toBeGreaterThan(-1);
    expect(branch).toBeLessThan(bind.indexOf('if (IsIdentityParam(p.Name)'));
    expect(branch).toBeLessThan(bind.indexOf('if (prop == null'));
    const slice = bind.slice(branch, bind.indexOf('if (IsIdentityParam(p.Name)'));
    expect(slice).toContain('return _config?["EnableLinkToOR"] ?? "";');
    expect(slice).toContain('return _config?[configKey] ?? "";');
    expect(slice).not.toContain('prop');
  });

  it('Score không thưởng điểm client cho param cấu hình', () => {
    const score = controller.slice(controller.indexOf('private static int Score'));
    expect(score.indexOf('if (IsServerConfigParam(p.Name)) s += 1;'))
      .toBeLessThan(score.indexOf('args.Property(p.Name'));
  });
});

describe('dot-1421 mô phỏng AppConfig Init + Bind', () => {
  // Mô phỏng InfraCompat.AppConfig: chưa Init -> Get luôn "", thuộc tính
  // tĩnh "" (Redis mặc định loopback); đã Init -> đọc đúng cấu hình,
  // key thiếu -> "".
  const makeAppConfig = (cfg: Record<string, string> | null) => ({
    get: (key: string) => (cfg ? cfg[key] ?? '' : ''),
    siteSettAPIHost: cfg?.['BusinessConfig:AppAPIHost:SiteSettAPIHost'] ?? '',
    topOrganizeId: cfg?.['BusinessConfig:Top_OrganizeId'] ?? '',
    redis: cfg?.['RedisConfig:Connection'] ?? '127.0.0.1:6379',
  });
  const cfg = {
    'BusinessConfig:AppAPIHost:SiteSettAPIHost': 'http://127.0.0.1:7002/',
    'BusinessConfig:Top_OrganizeId': 'org-top',
    returnHisUrl: 'http://his/return',
  };

  it('chưa Init (base dot-1416): mọi key lệch thành ""', () => {
    const a = makeAppConfig(null);
    expect(a.get('returnHisUrl')).toBe('');
    expect(a.siteSettAPIHost).toBe('');
    expect(a.topOrganizeId).toBe('');
  });

  it('đã Init (dot-1421): đọc đúng cấu hình, key thiếu vẫn ""', () => {
    const a = makeAppConfig(cfg);
    expect(a.get('returnHisUrl')).toBe('http://his/return');
    expect(a.get('EnableLinkToOR')).toBe('');
    expect(a.siteSettAPIHost).toBe('http://127.0.0.1:7002/');
    expect(a.topOrganizeId).toBe('org-top');
    expect(a.redis).toBe('127.0.0.1:6379');
  });

  // Mô phỏng Bind map: param -> key, client tiêm bị ghi đè, thiếu -> "".
  const serverKey: Record<string, string> = {
    conflinktoor: 'EnableLinkToOR',
    hospitalcode: 'OrganizeCodeSd',
    hospitalname: 'HospitalName',
  };
  const bind = (param: string, config: Record<string, string>, _client?: string) =>
    config[serverKey[param.toLowerCase()]] ?? '';

  it.each([
    ['HospitalCode', { OrganizeCodeSd: 'BV01' }, 'TIEM', 'BV01'],
    ['hospitalname', { HospitalName: 'Bệnh viện' }, 'TIEM', 'Bệnh viện'],
    ['HospitalCode', {}, 'TIEM', ''],
    ['conflinktoOR', {}, 'true', ''],
    ['conflinktoOR', { EnableLinkToOR: 'true' }, 'false', 'true'],
  ])('param=%s config=%o client=%s -> %s', (param, config, client, expected) => {
    expect(bind(param, config, client)).toBe(expected);
  });
});
