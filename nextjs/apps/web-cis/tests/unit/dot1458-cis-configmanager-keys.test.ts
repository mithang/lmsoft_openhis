import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * dot-1458 (residual verify dot-1421): GetBashData/GetDrgData trong
 * DoctorserviceDmnService đọc OrganizeCodeSd/HospitalName qua
 * ConfigurationManager.AppSettings (System.Configuration). Trên .NET
 * Core nguồn đó chỉ đọc app.config/web.config — deployment CIS không
 * có file nào như vậy, AppConfig.Init (Web Program.cs + API Program.cs
 * dot-1421) cũng không chạm tới nó — nên 2 key luôn null ở cả Web lẫn
 * API, kể cả khi operator đặt trong appsettings/env. Trong khi đó
 * MedicineController.GetPriorReviewData đọc cùng 2 key qua
 * AppConfig.Get (appsettings CIS Web + env, env thắng; thiếu -> "").
 *
 * Bằng chứng nguồn thật tại base dot-1448: appsettings.json duy nhất
 * của CIS (Newtouch.CIS.Web; CIS.API nạp chính file này) KHÔNG có
 * OrganizeCodeSd/HospitalName, và không config/script commit nào trong
 * repo có 2 key này — nên hiện tại giá trị hiệu lực vẫn rỗng, không
 * bịa mã/tên bệnh viện. Fix chỉ đổi đường đọc sang AppConfig.Get nhất
 * quán dot-1421: khi operator đặt key (appsettings/env) thì
 * GetBashData/GetDrgData nhận đúng giá trị như GetPriorReviewData;
 * thiếu key -> "" như AppConfig gốc (trước đây null — delta duy nhất,
 * cùng semantics dot-1421 Bind). Payload/route/SQL param không đổi.
 * Khi bệnh viện thật đặt 2 key vào config commit, cập nhật test
 * "key vắng mặt" dưới đây cùng lúc.
 */
const service = readFileSync(
  '../../../Newtouch.HIS.CIS/Newtouch.CIS.Infrastructure/DomainServices/Inpatient/DoctorserviceDmnService.cs',
  'utf8',
);
const infraCompat = readFileSync(
  '../../../Newtouch.HIS.CIS/Newtouch.CIS.Infrastructure/Compat/InfraCompat.cs',
  'utf8',
);
const medicine = readFileSync(
  '../../../Newtouch.HIS.CIS/Newtouch.CIS.Web/Areas/DoctorManage/Controllers/MedicineController.cs',
  'utf8',
);
const webProgram = readFileSync(
  '../../../Newtouch.HIS.CIS/Newtouch.CIS.Web/Program.cs',
  'utf8',
);
const apiProgram = readFileSync(
  '../../../Newtouch.HIS.CIS/Newtouch.CIS.API/Program.cs',
  'utf8',
);
const appsettings = readFileSync(
  '../../../Newtouch.HIS.CIS/Newtouch.CIS.Web/appsettings.json',
  'utf8',
);

const count = (haystack: string, needle: string) =>
  haystack.split(needle).length - 1;

describe('dot-1458 GetBashData/GetDrgData đọc qua AppConfig', () => {
  it('không còn ConfigurationManager/System.Configuration trong service', () => {
    expect(service).not.toContain('ConfigurationManager');
    expect(service).not.toContain('System.Configuration');
  });

  it('đúng 2 site (mỗi method 1 cặp) AppConfig.Get cùng key gốc', () => {
    expect(count(service, 'string HospitalCode = AppConfig.Get("OrganizeCodeSd");')).toBe(2);
    expect(count(service, 'string HospitalName = AppConfig.Get("HospitalName");')).toBe(2);
  });

  it('cặp đọc nằm trong GetBashData và GetDrgData, trước SQL dùng @yljgdm/@yljgmc', () => {
    const bash = service.slice(
      service.indexOf('public string GetBashData('),
      service.indexOf('public string GetDrgData('),
    );
    const drg = service.slice(
      service.indexOf('public string GetDrgData('),
      service.indexOf('public string DeletePriorReview('),
    );
    for (const body of [bash, drg]) {
      expect(body).toContain('AppConfig.Get("OrganizeCodeSd")');
      expect(body).toContain('AppConfig.Get("HospitalName")');
      expect(body.indexOf('AppConfig.Get("OrganizeCodeSd")'))
        .toBeLessThan(body.indexOf('"@yljgdm", HospitalCode'));
      expect(body.indexOf('AppConfig.Get("HospitalName")'))
        .toBeLessThan(body.indexOf('"@yljgmc", HospitalName'));
    }
    // Payload DRG giữ nguyên field gán từ 2 biến cấu hình.
    expect(drg).toContain('dRGDIPQTXX.YBJBJG_BM = HospitalCode;');
    expect(drg).toContain('dRGDIPQTXX.YBJBJG_MC = HospitalName;');
  });

  it('nhất quán MedicineController gốc: cùng 2 key qua AppConfig.Get', () => {
    expect(medicine).toContain('AppConfig.Get("OrganizeCodeSd")');
    expect(medicine).toContain('AppConfig.Get("HospitalName")');
  });
});

describe('dot-1458 nguồn cấu hình đã Init ở cả Web và API', () => {
  it('AppConfig.Get đọc _config[key] ?? "" và Init lưu IConfiguration', () => {
    expect(infraCompat).toContain('_ => _config?[key] ?? "",');
    expect(infraCompat).toContain('_config = cfg;');
  });

  it('Web và API đều Init AppConfig (API từ dot-1421)', () => {
    expect(webProgram).toContain('Newtouch.CIS.Compat.AppConfig.Init(builder.Configuration);');
    expect(apiProgram).toContain('Newtouch.CIS.Compat.AppConfig.Init(builder.Configuration);');
  });

  it('key vắng mặt trong appsettings commit — không bịa bệnh viện', () => {
    const cfg = JSON.parse(appsettings) as Record<string, unknown>;
    expect(cfg).not.toHaveProperty('OrganizeCodeSd');
    expect(cfg).not.toHaveProperty('HospitalName');
    expect(appsettings).not.toContain('OrganizeCodeSd');
    expect(appsettings).not.toContain('HospitalName');
  });
});

describe('dot-1458 mô phỏng đọc cấu hình', () => {
  // Mô phỏng AppConfig.Get sau Init: appsettings + env (env thắng,
  // API Program.cs AddEnvironmentVariables sau AddJsonFile), thiếu -> "".
  const read = (
    fileCfg: Record<string, string>,
    env: Record<string, string>,
  ) => {
    const merged = { ...fileCfg, ...env };
    return {
      hospitalCode: merged['OrganizeCodeSd'] ?? '',
      hospitalName: merged['HospitalName'] ?? '',
    };
  };

  it.each([
    [{}, {}, '', ''],
    [{ OrganizeCodeSd: 'BV01', HospitalName: 'Bệnh viện A' }, {}, 'BV01', 'Bệnh viện A'],
    [
      { OrganizeCodeSd: 'BV01', HospitalName: 'Bệnh viện A' },
      { HospitalName: 'Bệnh viện B' },
      'BV01',
      'Bệnh viện B',
    ],
    [{}, { OrganizeCodeSd: 'BV02' }, 'BV02', ''],
  ])('file=%o env=%o -> code=%s name=%s', (fileCfg, env, code, name) => {
    expect(read(fileCfg, env)).toEqual({ hospitalCode: code, hospitalName: name });
  });
});
