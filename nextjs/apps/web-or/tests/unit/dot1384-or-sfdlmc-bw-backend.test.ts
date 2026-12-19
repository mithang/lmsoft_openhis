import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { lookupNestedRows, lookupObjectRows } from '@/lib/or-lookup';

/**
 * dot-1384 (residual dot-1371): backend OR sfdlmc/bw + tên phẫu thuật kèm theo.
 * - SysList (mau-phi): gốc ChargeTemplate_EditForm hiện 'Vị trí' bw +
 *   'Nhóm thu phí lớn' sfdlmc nhưng luôn rỗng: SQL GetChargeTemplateChargeItemList
 *   select a.bw (xt_sfmbxm) mà SysChargeItemTemplateVO không có property bw
 *   (mapper bỏ); VO có sfdlmc nhưng SQL không select. Nay VO thêm
 *   `string bw` (kiểu bw khắp hệ thống) + SQL join
 *   NewtouchHIS_Base.V_S_xt_sfdl sfdl on dlCode=b.sfdlCode, OrganizeId=@orgId,
 *   zt='1' select sfdl.dlmc sfdlmc (tiền lệ CIS OrderAudit/PrepareMedicine,
 *   Base SysChargeItem dlmc sfdlmc). FE nested thêm bw/sfdlmc đúng thứ tự gốc.
 * - lich-mo/chi-tiet (GetOpApplybyApplyNo): ssdm = mã mọi expand nhưng ssmcn
 *   chỉ [tên chính] (dòng expand-name comment vì entity không có ssmcn,
 *   trường tên là ssmc). Nay ssmcn = ssEty.Select(p => p.ssmc) — cùng index
 *   ssdm, order by px, [0] vẫn tên mổ chính (SubmitApplyForm ghi ety.ssmcn
 *   và expand[0].ssmc cùng công thức dto.ssmcn[0]); edit/delete key không đổi.
 *   FE nhãn 'Phẫu thuật chính' -> 'Tên phẫu thuật' (nối mọi tên).
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const INFRA = 'Newtouch.HIS.OR/Newtouch.OR.Infrastructure';

describe('dot-1384 OR backend sfdlmc/bw + tên phẫu thuật kèm theo', () => {
  it('VO có bw string + sfdlmc; SQL select a.bw và join V_S_xt_sfdl lấy dlmc', () => {
    const vo = readRepo(`${INFRA}/ValueObjects/SysChargeItemTemplateVO.cs`);
    expect(vo).toMatch(/public string bw \{ get; set; \}/);
    expect(vo).toMatch(/public string sfdlmc \{ get; set; \}/);

    const svc = readRepo(`${INFRA}/SysChargeItemDmnService.cs`);
    const sql = svc.slice(svc.indexOf('GetChargeTemplateChargeItemList'));
    expect(sql).toContain('a.bw');
    expect(sql).toContain('sfdl.dlmc sfdlmc');
    expect(sql).toContain(
      "left join NewtouchHIS_Base.[dbo].V_S_xt_sfdl(nolock) sfdl on sfdl.dlCode = b.sfdlCode and sfdl.OrganizeId = @orgId and sfdl.zt = '1'",
    );
    // Join gốc giữ nguyên (không đổi nguồn hạng mục/mẫu).
    expect(sql).toContain('left join NewtouchHIS_Base.[dbo].V_S_xt_sfxm b on a.sfxm = b.sfxmCode');
    expect(sql).toContain("a.zt = '1' and b.zt = '1'");
  });

  it('gốc .NET hiện bw/sfdlmc đúng nhãn FE khai', () => {
    const orig = readRepo(
      'Newtouch.HIS.OR/Newtouch.OR.Web/Areas/SystemManage/Views/SysChargeTemplate/ChargeTemplate_EditForm.cshtml',
    );
    expect(orig).toContain("{ label: 'Vị trí', name: 'bw'");
    expect(orig).toContain("{ label: 'Nhóm thu phí lớn', name: 'sfdlmc'");
    const fe = read('src/app/mau-phi/Client.tsx');
    expect(fe).toContain("{key:'bw',label:'Vị trí'},{key:'sfdlmc',label:'Nhóm thu phí lớn'}");
  });

  it('GetOpApplybyApplyNo: ssmcn = tên mọi expand (ssmc), ssdm/key nguyên', () => {
    const svc = readRepo(`${INFRA}/OPApplyDmnService.cs`);
    const fn = svc.slice(
      svc.indexOf('public OpApplySubmitDTO GetOpApplybyApplyNo'),
      svc.indexOf('public string SubmitApplyForm'),
    );
    expect(fn).toContain('applyInfo.ssdm = ssEty.Select(p => p.ssdm).ToArray()');
    expect(fn).toContain('applyInfo.ssmcn = ssEty.Select(p => p.ssmc).ToArray()');
    expect(fn).not.toContain('//applyInfo.ssmcn');
    // Không expand: vẫn [mã chính]/[tên chính] như cũ.
    expect(fn).toContain('applyInfo.ssdm = new string[] { ety.ssdm }');
    expect(fn).toContain('applyInfo.ssmcn = new string[] { ety.ssmcn }');
    // Entity expand: trường tên là ssmc, không có ssmcn.
    const entity = readRepo(`${INFRA}/Entity/ORApplyInfoExpandEntity.cs`);
    expect(entity).toMatch(/public string ssmc \{ get; set; \}/);
    expect(entity).not.toMatch(/public string ssmcn/);
    // FE nhãn mới; edit/delete key (keyValue) không đổi.
    const fe = read('src/app/lich-mo/chi-tiet/Client.tsx');
    expect(fe).toContain("{key:'ssmcn',label:'Tên phẫu thuật'}");
    expect(fe).not.toContain('Phẫu thuật chính');
    expect(fe).toContain("endpoint=\"/api/OpApply/DeleteApply\"");
    expect(fe).toContain('buildParams={(v) => ({ keyValue: v.keyValue })}');
  });

  it('helper: SysList hiện bw/sfdlmc, ssmcn nối chính + kèm theo', () => {
    const section = {
      key: 'SysList', title: 'Hạng mục thu phí phẫu thuật',
      columns: [
        { key: 'sfxmCode', label: 'Mã hạng mục' }, { key: 'sfxmmc', label: 'Tên hạng mục thu phí' },
        { key: 'dw', label: 'Đơn vị' }, { key: 'sl', label: 'Số lượng' },
        { key: 'bw', label: 'Vị trí' }, { key: 'sfdlmc', label: 'Nhóm thu phí lớn' },
      ],
    };
    expect(lookupNestedRows({
      SysList: [{ sfxmCode: 'XM1', sfxmmc: 'Gây mê', dw: 'lần', sl: 1, bw: 'Bụng', sfdlmc: 'Phí phẫu thuật', OrganizeId: 'org', py: 'gm' }],
    }, section)).toEqual([
      { sfxmCode: 'XM1', sfxmmc: 'Gây mê', dw: 'lần', sl: 1, bw: 'Bụng', sfdlmc: 'Phí phẫu thuật' },
    ]);
    expect(lookupObjectRows(
      { ssmcn: ['Cắt ruột thừa', 'Rửa ổ bụng'], ssdm: ['SS1', 'SS2'] },
      [{ key: 'ssmcn', label: 'Tên phẫu thuật' }, { key: 'ssdm', label: 'Mã phẫu thuật' }],
      (v) => String(v),
    )).toEqual([
      { field: 'Tên phẫu thuật', value: 'Cắt ruột thừa, Rửa ổ bụng' },
      { field: 'Mã phẫu thuật', value: 'SS1, SS2' },
    ]);
  });
});
