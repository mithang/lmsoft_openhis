import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpDashboardExpiredModule } from '@/lib/kho-grid';

/**
 * dot-1708 (xếp chồng dot-1701): residual dashboard hiện cả
 * het-han + Vật tư quá hạn vô điều kiện (verify dot-1686/1693).
 * Gốc HomeApp.AssembleNeedDealHtml chọn đúng một đích theo cấp
 * kho hiện tại: OneLevel=1 -> ExpiredStorageQuery, default (kho
 * khoa phòng) -> WarehouseStorageQuery?ygq=true. Kho hiện tại =
 * kflist[0] (LoginController.OprBeforeSave), CurrentUserKfList
 * trả kfList {kfId,kfName,kfLeve}. Không đụng kho/tra-ve
 * DeliveryOfReturn, productCode, Shell/HO71.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const HERP = 'Newtouch.HIS.Herp/Newtouch.Herp.';

describe('dot-1708 Herp residual dashboard quá hạn theo cấp kho', () => {
  it('provenance gốc: switch cấp kho + kflist[0] + kfLeve', () => {
    const home = readRepo(
      `${HERP}Infrastructure/Application/Implementation/HomeApp.cs`,
    );
    expect(home).toContain('case (int)EnumWarehouseLevel.OneLevel:');
    expect(home).toContain('return AssembleZkfNeedDelaHtml();');
    expect(home).toContain('return AssembleKskfNeedDelaHtml();');
    expect(home).toContain(
      "menuUrl='/StorageManage/Storage/ExpiredStorageQuery'",
    );
    expect(home).toContain(
      "menuUrl='/StorageManage/Storage/WarehouseStorageQuery?ygq=true'",
    );
    const login = readRepo(`${HERP}Web/Controllers/LoginController.cs`);
    expect(login).toContain('currentKfInfo.currentKfLevel = kflist[0].kfLeve;');
    const api = readRepo(
      `${HERP}API/Controllers/HerpController.Storage.cs`,
    );
    expect(api).toContain('resp.data = Constants.CurrentKf.kfList');
  });

  it('cấp 1 -> het-han, cấp khác -> ton-kho ygq, kho đầu quyết', () => {
    expect(herpDashboardExpiredModule([{ kfLeve: 1 }]).href)
      .toBe('/kho/het-han');
    expect(herpDashboardExpiredModule([{ kfLeve: '1' }]).name)
      .toBe('Vật tư hết hạn');
    expect(herpDashboardExpiredModule([{ kfLeve: 2 }]).href)
      .toBe('/kho/ton-kho?ygq=true');
    expect(herpDashboardExpiredModule([{ kfLeve: 3 }]).name)
      .toBe('Vật tư quá hạn');
    expect(
      herpDashboardExpiredModule([{ kfLeve: 2 }, { kfLeve: 1 }]).href,
    ).toBe('/kho/ton-kho?ygq=true');
    expect(
      herpDashboardExpiredModule([{ kfLeve: 1 }, { kfLeve: 2 }]).href,
    ).toBe('/kho/het-han');
  });

  it('rỗng/null/kfLeve lạ -> default gốc kho khoa phòng', () => {
    for (const rows of [[], null, undefined, [{ kfLeve: 'x' }], [{}]]) {
      expect(herpDashboardExpiredModule(rows).href)
        .toBe('/kho/ton-kho?ygq=true');
    }
  });

  it('wiring dashboard: fetch CurrentUserKfList, một entry duy nhất', () => {
    const dash = read('src/app/page.tsx');
    expect(dash).toContain("callHerp('CurrentUserKfList'");
    expect(dash).toContain('herpDashboardExpiredModule(');
    expect(dash).toContain('expiredModule,');
    expect(dash).not.toContain("href: '/kho/het-han'");
    expect(dash).not.toContain("href: '/kho/ton-kho?ygq=true'");
    // Đầu nhận ygq dot-1679 giữ nguyên.
    expect(read('src/app/kho/ton-kho/page.tsx'))
      .toContain('herpWarehouseYgqFromQuery');
  });
});
