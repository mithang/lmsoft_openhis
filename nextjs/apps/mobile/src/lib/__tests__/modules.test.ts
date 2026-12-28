import { FEATURE_MODULES, getFeatureModule } from '../modules';

describe('feature modules (9 portal)', () => {
  it('đủ 9 mô-đun, id duy nhất, đúng port .NET gốc', () => {
    expect(FEATURE_MODULES).toHaveLength(9);
    const ids = FEATURE_MODULES.map((m) => m.id);
    expect(new Set(ids).size).toBe(9);
    const byId = Object.fromEntries(FEATURE_MODULES.map((m) => [m.id, m]));
    expect(byId['cis']?.dotNetPort).toBe(5234);
    expect(byId['pds']?.dotNetPort).toBe(5237);
    expect(byId['herp']?.dotNetPort).toBe(5236);
    expect(byId['emr']?.dotNetPort).toBe(5235);
    expect(byId['mrms']?.dotNetPort).toBe(5232);
    expect(byId['or']?.dotNetPort).toBe(5231);
    expect(byId['mrqc']?.dotNetPort).toBe(5220);
    expect(byId['sett']?.dotNetPort).toBe(5221);
    expect(byId['base']?.dotNetPort).toBeUndefined();
    expect(byId['base']?.apiPort).toBe(5333);
  });

  it('mọi mô-đun đều SHELL + có lý do chặn + cách mở khóa + ít nhất 1 chức năng dự kiến', () => {
    for (const m of FEATURE_MODULES) {
      expect(m.status).toBe('SHELL');
      expect(m.summary).not.toBe('');
      expect(m.unlock).not.toBe('');
      expect(m.actions.length).toBeGreaterThan(0);
    }
  });

  it('getFeatureModule trả đúng mô-đun, id lạ trả undefined', () => {
    expect(getFeatureModule('cis')?.shortName).toBe('CIS');
    expect(getFeatureModule('khong-co')).toBeUndefined();
  });
});
