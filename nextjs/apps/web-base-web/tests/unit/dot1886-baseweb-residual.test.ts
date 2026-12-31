import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1886 — residual BaseWeb, stacked dot-1875 (9acf224f5),
 * base V2.2 (544f734ca):
 * 1) Fix-forward BẮT BUỘC verify dot-1875 FAIL: exact list
 *    dot1366 đã +4 = 28 đúng nhưng 4 field valueLabels mới
 *    (danh-muc-thu-phi mzzybz/ssdj/ybbz, danh-muc-thuoc ybbz —
 *    select required:true, không hideInForm) chưa vào danh
 *    sách ngoại lệ thứ nhất của dot1366 nên rơi nhánh else đòi
 *    hideInForm=true/required=false → test đỏ. Nay thêm đúng
 *    4 mục vào ngoại lệ đó, không nới assertion, valueLabels
 *    giữ nguyên.
 * 2) Field number step '1' phải là số nguyên: entity gốc
 *    px int? (mọi danh mục), duration/dwjls
 *    SysChargeItemEntity int?, kcyjz
 *    SysMedicinePropertyEntity int? — FE khai step '1' đúng
 *    32 field nhưng validate số cũ chỉ finite/không âm, input
 *    không nằm trong <form> nên step không chặn gõ 1.5, submit
 *    gửi Number(1.5) xuống bind int? gốc. Nay client chặn
 *    thập phân cho step '1' (rỗng giữ nguyên đường xóa tùy
 *    chọn, số nguyên/1.0/1e3 qua, positiveInteger chặt hơn
 *    vẫn kiểm trước). Không đổi field/payload hợp lệ.
 * Không mở flCode/badlCode/nbdlCode/isKss/kssId, không đụng
 * Application keyword/ChargeCategory sn onkeyup/zhxz/jzlx/
 * ypcd/zt, pin formFields giữ 8.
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

describe('dot-1886 fix-forward dot1366 + số nguyên step 1', () => {
  it('provenance gốc: px/duration/dwjls/kcyjz đều int? trong entity .NET', () => {
    const charge = readRepo(
      'Newtouch.HIS.Center/NewtouchHIS.Base.Domain/Entity/Dictionary/SysChargeItemEntity.cs',
    );
    expect(charge).toContain('public int? duration { get; set; }');
    expect(charge).toContain('public int? dwjls { get; set; }');
    expect(charge).toContain('public int? px { get; set; }');
    const nation = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/SystemManage/SysNationEntity.cs',
    );
    expect(nation).toContain('public int? px { get; set; }');
    const med = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysMedicinePropertyEntity.cs',
    );
    expect(med).toContain('public int? kcyjz { get; set; }');
  });

  it('FE exact: đúng 33 field step 1 (px x27 dot-1896 thêm cách dùng thuốc + dwjls/duration/kcyjz + 3 positiveInteger)', () => {
    const found: string[] = [];
    for (const { rel, src } of allPages(join(root, 'src/app'))) {
      for (const m of src.matchAll(/\{ name: '([^']+)'[^{}]*step: '1'/g)) {
        found.push(`${rel}:${m[1]}`);
      }
    }
    expect(found).toHaveLength(33);
    const byName: Record<string, number> = {};
    for (const x of found) {
      const name = x.split(':')[1];
      byName[name] = (byName[name] ?? 0) + 1;
    }
    expect(byName).toEqual({
      px: 27,
      dwjls: 1,
      duration: 1,
      kcyjz: 1,
      zycls: 1,
      mzcls: 1,
      bzs: 1,
    });
  });

  it('client chặn thập phân step 1 sau validate số, trước payload', () => {
    const client = read(CLIENT);
    expect(client).toContain(
      "if (f.type === 'number' && v !== '' && f.step === '1' && !Number.isInteger(Number(v))) {",
    );
    expect(client).toContain('failField(f.name, `Trường ${f.label} phải là số nguyên`);');
    // Đứng sau validate finite/không âm và trước khi ghi entity.
    expect(client.indexOf('phải là số nguyên')).toBeGreaterThan(
      client.indexOf('phải là số không âm'),
    );
    expect(client.indexOf('phải là số nguyên')).toBeLessThan(
      client.indexOf('const value = f.type === \'number\' ? Number(v) : v;'),
    );
    // Predicate nguyên văn: nguyên/1.0/1e3 qua, thập phân chặn.
    const ok = (v: string) => Number.isInteger(Number(v));
    expect(ok('0')).toBe(true);
    expect(ok('12')).toBe(true);
    expect(ok('1.0')).toBe(true);
    expect(ok('1e3')).toBe(true);
    expect(ok('1.5')).toBe(false);
    expect(ok('0.1')).toBe(false);
  });

  it('fix-forward dot1366: 4 ngoại lệ required có mặt, exact list giữ 28', () => {
    const t = read('tests/unit/dot1366-baseweb-issynch-locked.test.ts');
    for (const key of [
      'danh-muc-thu-phi/page.tsx:mzzybz',
      'danh-muc-thu-phi/page.tsx:ssdj',
      'danh-muc-thu-phi/page.tsx:ybbz',
      'danh-muc-thuoc/page.tsx:ybbz',
    ]) {
      // Mỗi khóa xuất hiện 2 lần: ngoại lệ nhánh + exact list.
      expect(t.split(`'${key}'`).length - 1, key).toBe(2);
    }
    expect(t).toContain('dot-1886 fix-forward verify dot-1875 FAIL');
    // Không nới assertion nhánh else.
    expect(t).toContain('expect(f.hideInForm, `${rel}:${f.name}`).toBe(true);');
    expect(t).toContain('expect(f.required, `${rel}:${f.name}`).toBe(false);');
  });

  it('pin 9 + blocked vắng mặt trong diff dot-1886', () => {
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
