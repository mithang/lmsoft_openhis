import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cardtypeLabel, ryfsLabel } from '@/lib/pat-enum-labels';

/**
 * dot-1434 (chồng dot-1424, residual dot-1403): provenance ryfs/cardtype.
 * Truy gốc OR cshtml/controller/SQL/VO + writer CIS/Sett/EMR:
 * - OR: OPApplyDmnService GetPatList/GetPatInfobyzyh SELECT ryfs/cardtype
 *   từ [Newtouch_CIS].[dbo].[zy_brxxk] vào PatListVO (string); cshtml OR
 *   gốc không hiển thị 2 cột này (không formatter gốc để mượn).
 * - ryfs writer duy nhất trong repo: CIS EntryRegistrationDmnService
 *   3 insert InpatientPatientInfoEntity đều ryfs=patInfoRes.ryfs, nguồn
 *   Sett API /api/patient/InPatientDetailQuery (DTO ryfs; implementation
 *   vendor không có trong repo). Phía Sett: Register.cshtml dropdown rytj
 *   = EnumRYTJ Sett (hệ med_type 21/24/9925/23/9902/52/9904/9907/9921/
 *   9922/9) lưu zy_brjbxx.rytj; InPatientQuery sel_ryfs 21/9925;
 *   ZFToYBForm med_type: ryfs (21/9925). Hệ EMR/MRMS EnumRYTJ 1/2/3/4/9
 *   chỉ cho trường RYTJ trang đầu bệnh án (MainPatInfo/MRHomePage), không
 *   writer ghi zy_brxxk -> map med_type đúng hệ, 1/2/3/4 giữ mã lạ.
 * - cardtype: không writer trong repo cho zy_brxxk.cardtype (3 insert CIS
 *   không gán; DTO có CardType nhưng CIS chỉ copy idCardNo->cardno; EMR
 *   copy CardType vào bảng EMR riêng) -> cột NULL hiện hành. Hệ duy nhất
 *   trong repo là EnumCardType Sett/Base 0-6/0-5 -> map giữ nguyên.
 * Test parse enum gốc .NET và khóa chuỗi writer; payload/filter nguyên.
 */
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

/** Parse thân enum C# -> { member: value } (implicit = previous + 1). */
function parseEnum(src: string, name: string): Record<string, number> {
  const start = src.indexOf(`enum ${name}`);
  expect(start, name).toBeGreaterThan(-1);
  const open = src.indexOf('{', start);
  const close = src.slice(open).search(/\n[ \t]*\}/);
  expect(close, name).toBeGreaterThan(-1);
  const body = src.slice(open + 1, open + close);
  const out: Record<string, number> = {};
  let next = 0;
  for (const raw of body.split('\n')) {
    const line = raw.replace(/\/\/.*$/, '').trim();
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*(?:=\s*(-?\d+))?\s*,?$/);
    if (!m) continue;
    const value = m[2] !== undefined ? Number(m[2]) : next;
    out[m[1]] = value;
    next = value + 1;
  }
  return out;
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((e) => {
    const p = join(dir, e);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe('dot-1434 OR provenance ryfs/cardtype', () => {
  it('OR SQL/VO đọc zy_brxxk, cshtml OR gốc không formatter ryfs/cardtype', () => {
    const svc = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/OPApplyDmnService.cs');
    expect(svc).toContain('FROM [Newtouch_CIS].[dbo].[zy_brxxk] a');
    expect(svc).toContain('[ryfs],[cyfs]');
    expect(svc).toContain('[cardno],[cardtype]');
    const vo = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/ValueObjects/PatListVO.cs');
    expect(vo).toContain('public string ryfs { get; set; }');
    expect(vo).toContain('public string cardtype { get; set; }');
    const views = walk(join(process.cwd(), '../../../Newtouch.HIS.OR/Newtouch.OR.Web'))
      .filter((f) => f.endsWith('.cshtml'));
    expect(views.length).toBeGreaterThan(0);
    for (const f of views) {
      const s = readFileSync(f, 'utf8');
      expect(s, f).not.toContain('ryfs');
      expect(s, f).not.toContain('cardtype');
    }
  });

  it('ryfs: writer CIS duy nhất từ Sett DTO, Sett rytj/med_type cùng hệ', () => {
    const cis = readRepo(
      'Newtouch.HIS.CIS/Newtouch.CIS.Infrastructure/DomainServices/Inpatient/EntryRegistrationDmnService.cs',
    );
    expect(cis.split('ryfs = patInfoRes.ryfs').length - 1).toBe(3);
    expect(cis).toContain('"/api/patient/InPatientDetailQuery"');
    // cardtype không được gán ở bất kỳ insert CIS nào (cột chết hiện hành).
    expect(cis).not.toContain('cardtype');
    const dto = readRepo(
      'Newtouch.HIS.CIS/Newtouch.CIS.Infrastructure/Domain/DTO/InputDto/Inpatient/InPatientQueryDto.cs',
    );
    expect(dto).toContain('public string ryfs { get; set; }');
    expect(dto).toContain('public string CardType { get; set; }');
    // Sett: dropdown rytj = EnumRYTJ Sett; sel_ryfs + med_type:ryfs 21/9925.
    expect(
      readRepo('Newtouch.Sett.Web/Areas/PatientManage/Views/HospiterRes/Register.cshtml'),
    ).toContain('@Html.DropDownList("rytj", EnumRYTJ.mz.ToDescSelectList()');
    const query = readRepo(
      'Newtouch.Sett.Web/Areas/PatientManage/Views/Inpatient/InPatientQueryIndex.cshtml',
    );
    expect(query).toContain('<option value="21">');
    expect(query).toContain('<option value="9925">');
    expect(
      readRepo('Newtouch.Sett.Web/Areas/PatientManage/Views/Inpatient/ZFToYBForm.cshtml'),
    ).toContain('med_type: ryfs,');
    expect(readRepo('Newtouch.Sett.Infrastructure/Domain/Entities.cs')).toContain(
      '[SugarTable("zy_brjbxx")]',
    );
  });

  it('parse EnumRYTJ gốc: Sett/Base hệ med_type, EMR/MRMS hệ 1/2/3/4 riêng', () => {
    const sett = parseEnum(readRepo('Newtouch.Sett.Infrastructure/Domain/Enums.cs'), 'EnumRYTJ');
    const base = parseEnum(
      readRepo('Newtouch.HIS.Center/NewtouchHIS.Base.Domain/EnumExtend/ClientEnum.cs'),
      'EnumRYTJ',
    );
    const expected = {
      mz: 21, jz: 24, qtyljg: 9925, zwzzzy: 23, dbry: 9902, syzy: 52,
      etlb: 9904, ndyzy: 9907, xsesmzy: 9921, jj120: 9922, Else: 9,
    };
    expect(sett).toEqual(expected);
    expect(base).toEqual(expected);
    // Mọi mã med_type đều có nhãn thật (không rơi mã chưa xác minh).
    for (const v of Object.values(expected)) {
      expect(ryfsLabel(v), String(v)).not.toContain('chưa xác minh');
    }
    const emr = parseEnum(
      readRepo('Newtouch.HIS.EMR/Newtouch.EMR.Infrastructure/Infrastructure/EnumMR.cs'),
      'EnumRYTJ',
    );
    expect(emr).toEqual({ mz: 1, jz: 2, qtyljg: 3, Else: 9 });
    const mrms = parseEnum(
      readRepo('Newtouch.HIS.MRMS/Newtouch.MRMS.Infrastructure/Infrastructure/EnumDB.cs'),
      'EnumRYTJ',
    );
    expect(mrms).toEqual({ mz: 1, jz: 2, qtyljg: 3, jj120: 4, Else: 9 });
    // Hệ EMR chỉ cho RYTJ trang đầu bệnh án, không phải zy_brxxk.ryfs.
    expect(
      readRepo('Newtouch.HIS.EMR/Newtouch.EMR.Web/Areas/MRHomePage/Views/MRHomePage/MainPatInfo.cshtml'),
    ).toContain('data-enumtype="EnumRYTJ"');
    for (const emrCode of ['1', '2', '3', '4']) {
      expect(ryfsLabel(emrCode)).toBe(`Mã ${emrCode} (chưa xác minh ý nghĩa)`);
    }
    expect(ryfsLabel('9')).toBe('Khác'); // Else=9 trùng nghĩa cả 2 hệ
  });

  it('parse EnumCardType gốc Sett/Base: map 0-6 đủ, lạ giữ mã, rỗng —', () => {
    const sett = parseEnum(readRepo('Newtouch.Sett.Infrastructure/Domain/Enums.cs'), 'EnumCardType');
    expect(sett).toEqual({ CTK: 0, XNK: 1, YBJYK: 2, ybdzpz: 3, sfz: 4, XNHJYK: 5, YBfACE: 6 });
    const base = parseEnum(
      readRepo('Newtouch.HIS.Center/NewtouchHIS.Base.Domain/EnumExtend/ClientEnum.cs'),
      'EnumCardType',
    );
    expect(base).toEqual({ CTK: 0, XNK: 1, YBJYK: 2, ybdzpz: 3, sfz: 4, XNHJYK: 5 });
    for (const v of Object.values(sett)) {
      expect(cardtypeLabel(v), String(v)).not.toContain('chưa xác minh');
    }
    expect(cardtypeLabel('7')).toBe('Mã 7 (chưa xác minh ý nghĩa)');
    expect(cardtypeLabel(null)).toBe('—');
    expect(cardtypeLabel('')).toBe('—');
    // EMR copy CardType vào bảng EMR riêng, không phải zy_brxxk (CIS).
    expect(
      readRepo('Newtouch.HIS.EMR/Newtouch.EMR.Infrastructure/DomainServices/DocumentManage/ZybrjbxxDmnService.cs'),
    ).toContain('ety.cardtype = item.CardType;');
  });
});
