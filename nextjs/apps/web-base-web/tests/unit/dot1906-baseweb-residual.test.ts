import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1906 — residual BaseWeb, stacked dot-1896 (94902315c),
 * base V2.2 (544f734ca). dot-1896-verify-report.md xuất hiện
 * trước commit: verdict PASS tĩnh, không fix-forward code
 * bắt buộc; giữ nguyên fix dot1366 (4 ngoại lệ required +
 * exact 28) và pin formFields(config.fields) = 9.
 *
 * Residual: 15 field number còn lại sau nhóm int? dot-1896
 * đều là decimal/decimal? gốc (dj/zfbl/cxjje
 * SysChargeItemEntity, lsj/jl/zfbl/pfj/cxjje + positiveInteger
 * zycls/mzcls/bzs SysMedicineEntity, mrjl/dcxl/mbxl
 * SysMedicinePropertyEntity, sn SysChargeCategoryEntity) —
 * dot-1896 loại trừ trần Int32 nhưng trần decimal.MaxValue
 * 79228162514264337593543950335 vẫn còn: 1e29 (zfbl -1e29,
 * zycls 30 chữ số qua regex nguyên dương) là số hữu hạn nên
 * qua mọi validate cũ, submit Number(...) xuống bind decimal
 * gốc lỗi tràn mờ. Nay client chặn >= trần với nhãn field +
 * input min/max cùng điều kiện (allowNegative min=-trần),
 * rỗng giữ nguyên đường xóa tùy chọn dot-1644. Dấu >= vì
 * Number không biểu diễn đúng trần: giá trị bằng trần làm
 * tròn thành double serialize 7.922816251426434e+28 >
 * decimal.MaxValue thật. Exact min dot1644 + max dot1896
 * cập nhật theo chuỗi mới, không nới assertion.
 * Không mở flCode/badlCode/nbdlCode/isKss/kssId, không đụng
 * Application keyword/sn onkeyup/zhxz/jzlx/ypcd/zt.
 */
const CLIENT = 'src/components/BaseCrudClient.tsx';
const DECIMAL_MAX = '79228162514264337593543950335';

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

describe('dot-1906 trần decimal.MaxValue cho 15 field decimal gốc', () => {
  it('provenance gốc: cả 15 field là decimal/decimal? trong entity', () => {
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
  });

  it('FE exact: 45 field number = 30 int? dot1896 + 15 decimal', () => {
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

  it('client chặn >= trần decimal sau guard Int32, trước payload; input min/max cùng điều kiện', () => {
    const client = read(CLIENT);
    expect(client).toContain(
      "if (f.type === 'number' && v !== '' && (f.step !== '1' || f.positiveInteger) && Math.abs(Number(v)) >= DECIMAL_MAX_NUMBER) {",
    );
    // dot-1995: trần qua Number(chuỗi) tránh no-loss-of-precision, cùng double.
    expect(client).toContain(
      `export const DECIMAL_MAX_NUMBER = Number('${DECIMAL_MAX}');`,
    );
    expect(client).toContain(
      `failField(f.name, \`Trường \${f.label} vượt giới hạn số thập phân (tối đa ${DECIMAL_MAX})\`);`,
    );
    expect(client).toContain(
      'min={f.type === \'number\' ? (f.positiveInteger ? 1 : f.allowNegative ? -DECIMAL_MAX_NUMBER : 0) : undefined}',
    );
    expect(client).toContain(
      'max={f.type === \'number\' ? (f.step === \'1\' && !f.positiveInteger ? 2147483647 : DECIMAL_MAX_NUMBER) : undefined}',
    );
    expect(client.indexOf('vượt giới hạn số thập phân')).toBeGreaterThan(
      client.indexOf('vượt giới hạn số nguyên'),
    );
    expect(client.indexOf('vượt giới hạn số thập phân')).toBeLessThan(
      client.indexOf("const value = f.type === 'number' ? Number(v) : v;"),
    );
    // Predicate nguyên văn: rỗng/giá trị thường/dưới trần qua,
    // bằng trần (không biểu diễn đúng bằng Number) trở lên chặn.
    const blocked = (v: string) =>
      v !== '' && Math.abs(Number(v)) >= Number(DECIMAL_MAX);
    expect(blocked('')).toBe(false);
    expect(blocked('0')).toBe(false);
    expect(blocked('-2300')).toBe(false);
    expect(blocked('7.9e28')).toBe(false);
    expect(blocked(DECIMAL_MAX)).toBe(true);
    expect(blocked('8e28')).toBe(true);
    expect(blocked('-8e28')).toBe(true);
    expect(blocked('1e29')).toBe(true);
    expect(blocked('999999999999999999999999999999')).toBe(true);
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
