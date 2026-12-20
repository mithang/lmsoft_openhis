import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1835 (stacked dot-1826 998cf0df4, base V2.2 544f734ca; chưa có
 * verify dot-1826 trong vòng nên không fix-forward bắt buộc) — tu-dien
 * 3 panel bổ sung cột audit gốc Dictionaries còn thiếu sau zt. Trước
 * syyy chỉ syyy/sybz/px/zt, Fypz chỉ ykCode/yfCode/zt, KsFypz chỉ
 * ksCode/yfCode/zt nên không đối chiếu được người/thời gian tạo/sửa
 * cuối của nguyên nhân lãi/lỗ và cấu hình phát thuốc.
 * syyy/Fypz đủ CreatorCode 'Người tạo'/CreateTime 'Thời gian tạo'/
 * LastModifierCode 'Người sửa cuối'/LastModifyTime 'Thời gian sửa
 * cuối' đúng colModel gốc: SQL GetPagintionList của cả hai select đủ
 * 4 cột và entity đủ field nên dữ liệu thật, không sửa backend.
 * KsFypz chỉ CreatorCode/CreateTime: SQL GetPagintionList chỉ select
 * 2 cột này và SysYpksfypzEntity không có LastModifierCode/
 * LastModifyTime — cần sửa backend riêng, không bịa cột rỗng như
 * quay-thuoc dot-1826. Audit là cột đọc, không thành form field;
 * endpoint/rowKey/form/placeholder giữ nguyên, money2 tổng portal
 * giữ 23 cột dot-1787. Không đụng Shell/HO71/#106/gys/Shell1495/
 * lsze-money2/UpdateFph/shzt-mặc-định.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

const AUDIT4 = [
  "{ key: 'CreatorCode', header: 'Người tạo' }",
  "{ key: 'CreateTime', header: 'Thời gian tạo' }",
  "{ key: 'LastModifierCode', header: 'Người sửa cuối' }",
  "{ key: 'LastModifyTime', header: 'Thời gian sửa cuối' }",
];
const ZT =
  "{ key: 'zt', header: 'Hiệu lực', align: 'center', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } }";

describe('dot-1835 PDS cột audit tu-dien gốc Dictionaries', () => {
  it('gốc: cả 3 colModel syyy/Fypz/KsFypz có audit sau zt đúng nhãn/thứ tự', () => {
    for (const view of ['syyy.cshtml', 'FypzIndex.cshtml', 'KsFypzIndex.cshtml']) {
      const src = readRepo(
        `Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Dictionaries/${view}`,
      );
      let at = src.indexOf('name: "zt"');
      expect(at, view).toBeGreaterThan(-1);
      for (const lit of [
        "{ label: 'Người tạo', name: 'CreatorCode', autowidth: true, align: 'left' }",
        "{ label: 'Thời gian tạo', name: 'CreateTime', autowidth: true, align: 'left', formatter: \"date\", formatoptions: { srcformat: 'Y-m-d H:i:s', newformat: 'Y-m-d H:i:s' } }",
        "{ label: 'Người sửa cuối', name: 'LastModifierCode', autowidth: true, align: 'left' }",
        "{ label: 'Thời gian sửa cuối', name: 'LastModifyTime', autowidth: true, align: 'left', formatter: \"date\", formatoptions: { srcformat: 'Y-m-d H:i:s', newformat: 'Y-m-d H:i:s' } }",
      ]) {
        const idx = src.indexOf(lit);
        expect(idx, `${view} ${lit}`).toBeGreaterThan(at);
        at = idx;
      }
    }
  });

  it('SQL/entity: syyy+Fypz select/đủ 4 audit, KsFypz chỉ CreatorCode/CreateTime', () => {
    const syyyRepo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysMedicineProfitLossReasonRepo.cs',
    );
    for (const lit of ['[CreatorCode]', '[CreateTime]', '[LastModifyTime]', '[LastModifierCode]']) {
      expect(syyyRepo, lit).toContain(lit);
    }
    const fypzRepo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysDispensingaConfigRepo.cs',
    );
    for (const lit of ['a.[CreatorCode]', 'a.[CreateTime]', 'a.[LastModifierCode]', 'a.[LastModifyTime]']) {
      expect(fypzRepo, lit).toContain(lit);
    }
    for (const entity of [
      'SysMedicineProfitLossReasonEntity.cs',
      'SysDispensingaConfigEntity.cs',
    ]) {
      const src = readRepo(
        `Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/Entity/PharmacyDrugStorage/${entity}`,
      );
      expect(src, entity).toContain('public string CreatorCode { get; set; }');
      expect(src, entity).toContain('public DateTime CreateTime { get; set; }');
      expect(src, entity).toContain('public string LastModifierCode { get; set; }');
      expect(src, entity).toContain('public DateTime? LastModifyTime { get; set; }');
    }

    const ksRepo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysYpksfypzEntityRepo.cs',
    );
    expect(ksRepo).toContain('a.[CreatorCode]');
    expect(ksRepo).toContain('a.[CreateTime]');
    expect(ksRepo).not.toContain('LastModifierCode');
    expect(ksRepo).not.toContain('LastModifyTime');
    const ksEntity = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/Entity/PharmacyDrugStorage/SysYpksfypzEntity.cs',
    );
    expect(ksEntity).toContain('public string CreatorCode { get; set; }');
    expect(ksEntity).toContain('public DateTime CreateTime { get; set; }');
    expect(ksEntity).not.toContain('LastModifierCode');
    expect(ksEntity).not.toContain('LastModifyTime');
  });

  it('FE: syyy/Fypz audit 4 cột, KsFypz 2 cột sau zt; endpoint/form giữ nguyên, money2 giữ 23', () => {
    const src = readApp('src/app/tu-dien/page.tsx');
    // Thứ tự xuyên file: zt -> audit4 (syyy), zt -> audit4 (Fypz),
    // zt -> audit2 (KsFypz, không cột LastModifier bịa ở panel cuối).
    let at = -1;
    for (const lit of [ZT, ...AUDIT4, ZT, ...AUDIT4, ZT, ...AUDIT4.slice(0, 2)]) {
      const idx = src.indexOf(lit, at + 1);
      expect(idx, lit).toBeGreaterThan(at);
      at = idx;
    }
    expect(count(src, AUDIT4[0])).toBe(3);
    expect(count(src, AUDIT4[1])).toBe(3);
    expect(count(src, AUDIT4[2])).toBe(2);
    expect(count(src, AUDIT4[3])).toBe(2);
    // Audit là cột đọc, không thành form field sửa.
    for (const key of ['CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime']) {
      expect(src).not.toContain(`{ name: '${key}',`);
    }
    for (const lit of [
      "listEndpoint: '/api/Dictionaries/GetPagintionGridJson', paged: true,",
      "rowKey: 'syyyId'",
      "submitEndpoint: '/api/Dictionaries/SubmitSyyyForm'",
      "listEndpoint: '/api/Dictionaries/GetFypzPagintionGridJson', paged: true,",
      "submitEndpoint: '/api/Dictionaries/SubmitFypzForm'",
      "listEndpoint: '/api/Dictionaries/GetKsFypzGridJson', paged: true,",
      "submitEndpoint: '/api/Dictionaries/SubmitKsFypzForm'",
      "searchPlaceholder: 'Nguyên nhân lãi/lỗ'",
      "searchPlaceholder: 'Kho thuốc/Nhà thuốc'",
      "searchPlaceholder: 'Tên nhà thuốc'",
    ]) {
      expect(src, lit).toContain(lit);
    }
    // money2 không đổi: tu-dien 0 cột, tổng portal giữ 23 cột dot-1787.
    expect(src).not.toContain(`format: 'money2'`);
    let money2 = 0;
    const walk = (dir: string) => {
      for (const entry of readdirSync(join(process.cwd(), dir), { withFileTypes: true })) {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(rel);
        else if (entry.name.endsWith('.tsx')) {
          money2 += count(readApp(rel), `format: 'money2'`);
        }
      }
    };
    walk('src/app');
    expect(money2).toBe(23);
  });
});
