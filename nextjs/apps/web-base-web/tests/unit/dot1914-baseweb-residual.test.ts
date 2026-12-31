import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { isDecimalPrecisionLost } from '@/lib/decimal-precision';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1914 — residual BaseWeb, stacked dot-1906 (65a1a7308),
 * base V2.2 (544f734ca). dot-1906-verify-report.md: verdict
 * PASS tĩnh, không fix-forward code bắt buộc; giữ nguyên fix
 * dot1366 (4 ngoại lệ required + exact 28), pin
 * formFields(config.fields) = 8, trần Int32 dot-1896 và trần
 * decimal dot-1906.
 *
 * Residual: cùng 15 field decimal/decimal? gốc dot-1906 còn
 * mất chính xác qua Number(v) ở payload — form gốc ô text
 * post chuỗi nguyên văn bind decimal giữ đúng chữ số đã gõ
 * (ChargeItemForm dj type="text", SysCommonMedicineAdd
 * lsj/zycls type="text"), còn double chỉ giữ ~15-17 chữ số
 * có nghĩa: zycls=9007199254740993 qua regex nguyên dương
 * dot-1745 + dưới trần dot-1906 nhưng serialize thành
 * 9007199254740992, dj=123456789.123456789 thành
 * 123456789.12345679, ghi sai lặng lẽ. Nay client chặn khi
 * chuỗi đã gõ khác giá trị thập phân của String(Number(v))
 * (lib/decimal-precision chuẩn hóa sign/digits/exponent nên
 * 1.5000/1e3/-2300/giá trị cũ nạp sửa qua nguyên), rỗng giữ
 * đường xóa tùy chọn dot-1644, nhóm int? không áp (trần
 * Int32 nằm trong miền nguyên exact của double). Không bịa
 * precision cột DB (chưa DDL vendor), không mở
 * flCode/badlCode/nbdlCode/isKss/kssId, không đụng
 * Application keyword/sn onkeyup/zhxz/jzlx/ypcd/zt.
 */
const CLIENT = 'src/components/BaseCrudClient.tsx';

function allPages(dir: string, prefix = ''): { rel: string; src: string }[] {
  const out: { rel: string; src: string }[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...allPages(join(dir, e.name), rel));
    else if (e.name === 'page.tsx') {
      out.push({ rel, src: readFileSync(join(dir, e.name), 'utf8') });
    }
  }
  return out;
}

describe('dot-1914 chặn mất chính xác decimal qua Number(v) cho 15 field decimal gốc', () => {
  it('provenance gốc: 15 field decimal/decimal? + ô text post chuỗi ở form gốc', () => {
    const charge = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/SysChargeItemEntity.cs',
    );
    for (const decl of [
      'public decimal dj { get; set; }',
      'public decimal zfbl { get; set; }',
      'public decimal? cxjje { get; set; }',
    ]) {
      expect(charge).toContain(decl);
    }
    const med = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysMedicineEntity.cs',
    );
    for (const decl of [
      'public decimal? jl { get; set; }',
      'public decimal bzs { get; set; }',
      'public decimal? mzcls { get; set; }',
      'public decimal? zycls { get; set; }',
      'public decimal lsj { get; set; }',
      'public decimal? pfj { get; set; }',
      'public decimal zfbl { get; set; }',
      'public decimal?cxjje { get; set; }',
    ]) {
      expect(med).toContain(decl);
    }
    const prop = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysMedicinePropertyEntity.cs',
    );
    for (const decl of [
      'public decimal? mrjl { get; set; }',
      'public decimal? dcxl { get; set; }',
      'public decimal? mbxl { get; set; }',
    ]) {
      expect(prop).toContain(decl);
    }
    const category = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/SysChargeCategoryEntity.cs',
    );
    expect(category).toContain('public decimal? sn { get; set; }');
    // Form gốc ô text: chuỗi đã gõ post nguyên văn, không qua double.
    const hosp = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/';
    expect(readRepo(`${hosp}CommonLibrary/ChargeItemForm.cshtml`)).toContain(
      '<input id="dj" name="dj" type="text"',
    );
    const medAdd = readRepo(`${hosp}CommonLibrary/SysCommonMedicineAdd.cshtml`);
    expect(medAdd).toContain('<input type="text" id="lsj" name="lsj"');
    expect(medAdd).toContain('<input type="text" id="zycls" name="zycls"');
  });

  it('FE exact: 45 field number = 30 int? dot1896 + 15 decimal chịu guard', () => {
    const all: string[] = [];
    const decimalFields: string[] = [];
    for (const { rel, src } of allPages(join(root, 'src/app'))) {
      for (const m of src.matchAll(/\{ name: '([^']+)'[^}]*?type: 'number'([^}]*)\}/g)) {
        all.push(`${rel}:${m[1]}`);
        if (!(m[0].includes("step: '1'") && !m[0].includes('positiveInteger'))) {
          decimalFields.push(`${rel}:${m[1]}`);
        }
      }
    }
    expect(all).toHaveLength(45);
    expect(decimalFields.sort()).toEqual([
      'danh-muc-thu-phi/page.tsx:cxjje',
      'danh-muc-thu-phi/page.tsx:dj',
      'danh-muc-thu-phi/page.tsx:zfbl',
      'danh-muc-thuoc/page.tsx:bzs',
      'danh-muc-thuoc/page.tsx:cxjje',
      'danh-muc-thuoc/page.tsx:dcxl',
      'danh-muc-thuoc/page.tsx:jl',
      'danh-muc-thuoc/page.tsx:lsj',
      'danh-muc-thuoc/page.tsx:mbxl',
      'danh-muc-thuoc/page.tsx:mrjl',
      'danh-muc-thuoc/page.tsx:mzcls',
      'danh-muc-thuoc/page.tsx:pfj',
      'danh-muc-thuoc/page.tsx:zfbl',
      'danh-muc-thuoc/page.tsx:zycls',
      'du-lieu-co-ban/nhom-thu-phi/page.tsx:sn',
    ]);
  });

  it('helper: chỉ chặn khi double làm tròn thật, dạng tương đương qua nguyên', () => {
    // Qua nguyên: rỗng không vào helper (guard v !== '' phía client).
    for (const v of [
      '0', '-0', '1.5000', '1e3', '+5', '.5', '5.', '-2300',
      '9007199254740992', '1e21', '0.0000001', '7.9e28',
      '100000000000000000000', '1.2345678901234567',
    ]) {
      expect(isDecimalPrecisionLost(v), v).toBe(false);
    }
    // Mất chính xác thật: serialize Number(v) khác chuỗi đã gõ.
    for (const v of [
      '9007199254740993', '123456789.123456789',
      '0.123456789012345678', '12345678901234567890',
      '79228162514264337593543950335', '0x10', 'Infinity',
    ]) {
      expect(isDecimalPrecisionLost(v), v).toBe(true);
    }
    expect(String(Number('9007199254740993'))).toBe('9007199254740992');
    expect(String(Number('123456789.123456789'))).toBe('123456789.12345679');
  });

  it('client chặn sau trần decimal dot-1906, trước payload Number(v)', () => {
    const client = read(CLIENT);
    expect(client).toContain(
      "import { isDecimalPrecisionLost } from '@/lib/decimal-precision';",
    );
    expect(client).toContain(
      "if (f.type === 'number' && v !== '' && (f.step !== '1' || f.positiveInteger) && isDecimalPrecisionLost(v)) {",
    );
    expect(client).toContain(
      'failField(f.name, `Trường ${f.label} có quá nhiều chữ số thập phân, hệ thống không giữ đúng giá trị đã nhập`);',
    );
    expect(client.indexOf('có quá nhiều chữ số thập phân')).toBeGreaterThan(
      client.indexOf('vượt giới hạn số thập phân'),
    );
    expect(client.indexOf('có quá nhiều chữ số thập phân')).toBeLessThan(
      client.indexOf("const value = f.type === 'number' ? Number(v) : v;"),
    );
    // Trần cũ giữ nguyên: Int32 dot-1896 + decimal dot-1906.
    expect(client).toContain('Number(v) > 2147483647');
    expect(client).toContain(
      'Math.abs(Number(v)) >= DECIMAL_MAX_NUMBER',
    );
  });

  it('giữ fix dot1366 exact 28 + 4 ngoại lệ, pin 9, blocked vắng mặt', () => {
    const t = read('tests/unit/dot1366-baseweb-issynch-locked.test.ts');
    for (const key of [
      'danh-muc-thu-phi/page.tsx:mzzybz',
      'danh-muc-thu-phi/page.tsx:ssdj',
      'danh-muc-thu-phi/page.tsx:ybbz',
      'danh-muc-thuoc/page.tsx:ybbz',
    ]) {
      expect(t.split(`'${key}'`).length - 1, key).toBe(2);
    }
    const client = read(CLIENT);
    expect(client.split('formFields(config.fields)').length - 1).toBe(9);
    for (const banned of [
      "{ name: 'flCode'",
      "{ name: 'badlCode'",
      "{ name: 'nbdlCode'",
      "{ name: 'isKss'",
      "{ name: 'kssId'",
    ]) {
      expect(client).not.toContain(banned);
    }
  });
});
