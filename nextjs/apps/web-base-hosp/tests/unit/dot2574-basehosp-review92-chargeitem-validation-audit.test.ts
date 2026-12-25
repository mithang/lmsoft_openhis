import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateSysChargeItemAuditWrite } from '../../src/lib/sys-charge-item-audit-submit';

/**
 * dot-2574 (review92 slice2 X-22/X-23): họ ChargeItem ghi còn lại
 * sau ReportManagement dot-2566 + Consult dot-2568 + auth-organize
 * dot-2571. SubmitForm đã guard cắt audit/alias dot-2504; hai
 * action ghi SysChargeItem_UpdateZt + SysChargeItem_SaveYbblValue
 * mới có validator dot-2468 (zt 0/1, entityList không rỗng, tỉ lệ
 * 0-100) nhưng chưa audit-prune/alias: API ExtraToken/P/PInt lấy
 * khóa đầu không phân biệt hoa/thường nên EntityList=[] đặt trước
 * entityList hợp lệ -> token rỗng -> service xóa sạch Sh_Ybfyxzbl
 * rồi insert 0 dòng (vắng/rỗng list thành xóa lặng qua alias),
 * XMBM/xmbm lệch chuyển đích xóa/ghi sang hạng mục khác,
 * sfxmId/keyValue lệch mơ hồ, dòng kèm Id/zt/xmcode/audit/identity
 * client khai lọt (service chỉ ghi đè xmcode/xmmc/OrganizeId/zt/
 * CreateTime/CreatorCode, không ghi đè Id/LastModifierCode/
 * LastModifyTime), xzId trùng insert trùng. Gốc: Web
 * SysChargeItemController.SaveYbblValue(entity,xmbm,xmmc) +
 * Index toggleZt; UI Next BaseDot160Tools gửi {xmbm,xmmc,
 * entityList:[{Code,xmcode,xmmc,xzId,xzmc,zfbl,fyxe,cxbl}]},
 * rowAction UpdateZt gửi {keyValue,zt}.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');

const ROW = {
  xzId: 'xz-1',
  xzmc: 'BHYT bắt buộc',
  zfbl: 20,
  fyxe: 0,
  cxbl: '37.5',
};

describe('dot-2574 ChargeItem UpdateZt validation/audit', () => {
  it('payload UI hợp lệ qua, chuẩn hóa sfxmId/zt, cắt audit/identity thừa', () => {
    const p: Record<string, unknown> = {
      keyValue: '5',
      zt: 1,
      entity: { CreatorCode: 'fake', OrganizeId: 'org-x' },
      CreatorCode: 'fake',
      LastModifyTime: '2000-01-01',
      scopeOrganizeId: 'org-x',
      page: 1,
      rows: 500,
    };
    expect(validateSysChargeItemAuditWrite('SysChargeItem_UpdateZt', p)).toBeNull();
    expect(p).toEqual({ sfxmId: 5, zt: '1' });
  });

  it('alias sfxmId/keyValue mọi hoa/thường khớp thì gộp, lệch thì chặn', () => {
    const ok: Record<string, unknown> = { SFXMID: 7, keyValue: '7', ZT: '0', zt: 0 };
    expect(validateSysChargeItemAuditWrite('SysChargeItem_UpdateZt', ok)).toBeNull();
    expect(ok).toEqual({ sfxmId: 7, zt: '0' });
    for (const p of [
      { sfxmId: 7, keyValue: 8, zt: '1' },
      { sfxmId: 7, SFXMID: 8, zt: '1' },
      { keyValue: 7, zt: '1', ZT: '0' },
    ]) {
      expect(
        validateSysChargeItemAuditWrite('SysChargeItem_UpdateZt', { ...p }),
      ).not.toBeNull();
    }
  });

  it('khóa/zt thiếu, sai kiểu, ngoài 0/1 bị chặn fail-closed', () => {
    for (const p of [
      { zt: '1' },
      { keyValue: 5 },
      { keyValue: 0, zt: '1' },
      { keyValue: -3, zt: '0' },
      { keyValue: 1.5, zt: '1' },
      { keyValue: true, zt: '1' },
      { keyValue: [5], zt: '1' },
      { keyValue: '5x', zt: '1' },
      { keyValue: 5, zt: '2' },
      { keyValue: 5, zt: true },
      { keyValue: 5, zt: '' },
    ]) {
      expect(
        validateSysChargeItemAuditWrite('SysChargeItem_UpdateZt', { ...p }),
        JSON.stringify(p),
      ).not.toBeNull();
    }
  });
});

describe('dot-2574 ChargeItem SaveYbblValue validation/audit', () => {
  it('payload UI hợp lệ qua, cắt Code/xmcode/audit/Id khỏi dòng + top-level', () => {
    const p: Record<string, unknown> = {
      xmbm: ' XM01 ',
      xmmc: ' Hạng mục 1 ',
      entityList: [
        {
          Code: '01',
          xmcode: '',
          xmmc: '',
          Id: 999,
          zt: '0',
          OrganizeId: 'org-x',
          CreatorCode: 'fake',
          CreateTime: '2000-01-01',
          LastModifierCode: 'fake',
          LastModifyTime: '2000-01-01',
          ...ROW,
        },
      ],
      scopeOrganizeId: 'org-x',
      page: 1,
    };
    expect(
      validateSysChargeItemAuditWrite('SysChargeItem_SaveYbblValue', p),
    ).toBeNull();
    expect(p).toEqual({
      xmbm: 'XM01',
      xmmc: 'Hạng mục 1',
      entityList: [ROW],
    });
  });

  it('vắng/rỗng list bị chặn, kể cả alias rỗng đặt cạnh list hợp lệ', () => {
    const good = { xmbm: 'XM01', xmmc: 'Hạng mục 1', entityList: [ROW] };
    for (const p of [
      { xmbm: 'XM01', xmmc: 'Hạng mục 1' },
      { ...good, entityList: [] },
      { ...good, entityList: null },
      { ...good, entityList: 'x' },
      // Lệch thật tại base: ExtraToken lấy khóa đầu không phân
      // biệt hoa/thường, EntityList=[] trước -> xóa sạch lặng.
      { EntityList: [], ...good },
      { ...good, list: [] },
      { ...good, data: [{ ...ROW, xzId: 'xz-2' }] },
    ]) {
      expect(
        validateSysChargeItemAuditWrite('SysChargeItem_SaveYbblValue', {
          ...p,
        }),
        JSON.stringify(p),
      ).not.toBeNull();
    }
  });

  it('alias list/xmbm/xmmc khớp thì gộp canonical, lệch thì chặn', () => {
    const ok: Record<string, unknown> = {
      XMBM: 'XM01',
      xmbm: ' XM01 ',
      xmmc: 'Hạng mục 1',
      EntityList: [{ ...ROW }],
      entityList: [{ ...ROW }],
    };
    expect(
      validateSysChargeItemAuditWrite('SysChargeItem_SaveYbblValue', ok),
    ).toBeNull();
    expect(ok).toEqual({
      xmbm: 'XM01',
      xmmc: 'Hạng mục 1',
      entityList: [ROW],
    });
    for (const p of [
      { xmbm: 'XM01', XMBM: 'XM02', xmmc: 'A', entityList: [ROW] },
      { xmbm: 'XM01', xmmc: 'A', XMMC: 'B', entityList: [ROW] },
      { xmbm: 'XM 01', xmmc: 'A', entityList: [ROW] },
      { xmbm: 123, xmmc: 'A', entityList: [ROW] },
      { xmbm: 'XM01', entityList: [ROW] },
    ]) {
      expect(
        validateSysChargeItemAuditWrite('SysChargeItem_SaveYbblValue', {
          ...p,
        }),
        JSON.stringify(p),
      ).not.toBeNull();
    }
  });

  it('dòng lệch: xzId trùng, alias trường lệch, tỉ lệ ngoài 0-100 bị chặn', () => {
    const base = { xmbm: 'XM01', xmmc: 'Hạng mục 1' };
    for (const entityList of [
      [ROW, { ...ROW, xzmc: 'Khác' }],
      [ROW, { ...ROW, xzId: 'XZ-1' }],
      [{ ...ROW, XZID: 'xz-2' }],
      [{ ...ROW, zfbl: 101 }],
      [{ ...ROW, fyxe: -1 }],
      [{ ...ROW, cxbl: true }],
      [{ ...ROW, cxbl: '' }],
      [{ ...ROW, xzId: 'xz 1' }],
      [{ ...ROW, xzmc: ' ' }],
      [null],
      [['x']],
    ]) {
      expect(
        validateSysChargeItemAuditWrite('SysChargeItem_SaveYbblValue', {
          ...base,
          entityList,
        }),
        JSON.stringify(entityList),
      ).not.toBeNull();
    }
  });

  it('action ngoài họ trả null, không sửa payload', () => {
    const p: Record<string, unknown> = { keyValue: 5, zt: '9', extra: 1 };
    expect(validateSysChargeItemAuditWrite('SysChargeItem_SubmitForm', p)).toBeNull();
    expect(p).toEqual({ keyValue: 5, zt: '9', extra: 1 });
  });
});

describe('dot-2574 đối chiếu gốc + nối dispatch', () => {
  it('gốc API/service/UI đúng param và nghĩa xóa-rồi-ghi của SaveYbbl', () => {
    const api = readFileSync(
      join(
        repoRoot,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs',
      ),
      'utf8',
    );
    expect(api).toContain('ExtraToken(r, "entityList")');
    expect(api).toContain('ExtraToken(r, "list")');
    expect(api).toContain('PInt(r, "sfxmId", "keyValue")');
    const svc = readFileSync(
      join(
        repoRoot,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/Settlement/SysChargeItemDmnService.cs',
      ),
      'utf8',
    );
    expect(svc).toContain('db.Delete<Sh_YbfyxzblEntity>');
    expect(svc).toContain('data.CreatorCode = CreatorCode');
    const ui = readFileSync(
      join(appRoot, 'src/components/BaseDot160Tools.tsx'),
      'utf8',
    );
    expect(ui).toContain("bffPost('SysChargeItem_SaveYbblValue'");
    expect(ui).toContain('entityList: rows.map');
  });

  it('base-bff: 1 import + 1 khối if trước validator dot-2468', () => {
    const bff = readFileSync(join(appRoot, 'src/lib/base-bff.ts'), 'utf8');
    expect(bff).toContain(
      "import { validateSysChargeItemAuditWrite } from './sys-charge-item-audit-submit';",
    );
    const auditIdx = bff.indexOf('validateSysChargeItemAuditWrite(action, payload)');
    const legacyIdx = bff.indexOf('const sysChargeItemValidator =');
    expect(auditIdx).toBeGreaterThan(-1);
    expect(legacyIdx).toBeGreaterThan(auditIdx);
    expect(bff).toContain("action === 'SysChargeItem_UpdateZt'");
    expect(bff).toContain("action === 'SysChargeItem_SaveYbblValue'");
  });
});
