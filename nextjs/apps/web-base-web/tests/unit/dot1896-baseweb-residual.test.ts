import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1896 — residual BaseWeb, stacked dot-1886 (66ccf6311),
 * base V2.2 (544f734ca). Lúc mở round chưa có
 * dot-1886-verify-report.md nên không có fix-forward bắt buộc;
 * giữ nguyên fix dot1366 (4 ngoại lệ required + exact 28) và
 * pin formFields(config.fields) = 8.
 *
 * Residual: (1) px trang cách dùng thuốc là px duy nhất thiếu
 * step '1' (26 px khác đều có) trong khi entity gốc
 * SysMedicineUsageEntity.px là int? — gõ 1.5 lọt cả guard số
 * nguyên dot-1886. Nay khai step '1' như các trang còn lại,
 * exact dot1886 cập nhật 32 -> 33 (px 26 -> 27), không nới
 * assertion nào khác.
 * (2) Nhóm int? gốc (30 field step '1' không positiveInteger:
 * px x27 + dwjls/duration/kcyjz) còn trần Int32.MaxValue
 * 2147483647: 2147483648 là số nguyên hữu hạn không âm nên
 * qua mọi validate cũ, submit Number(...) xuống bind int?
 * gốc lỗi tràn mờ. Nay client chặn > 2147483647 với nhãn
 * field + input max cùng điều kiện, rỗng giữ nguyên đường
 * xóa tùy chọn. Loại trừ positiveInteger zycls/mzcls/bzs vì
 * entity gốc SysMedicineEntity là decimal/decimal? và regex
 * gốc chỉ đòi nguyên dương — không áp trần Int32.
 * Không mở flCode/badlCode/nbdlCode/isKss/kssId, không đụng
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

describe('dot-1896 px cách dùng thuốc step 1 + trần Int32 nhóm int?', () => {
  it('provenance gốc: SysMedicineUsage px int?, positiveInteger là decimal', () => {
    const usage = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysMedicineUsageEntity.cs',
    );
    expect(usage).toContain('public int? px { get; set; }');
    const med = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysMedicineEntity.cs',
    );
    expect(med).toContain('public decimal bzs { get; set; }');
    expect(med).toContain('public decimal? mzcls { get; set; }');
    expect(med).toContain('public decimal? zycls { get; set; }');
  });

  it('FE exact: 33 field step 1, 30 field int? không positiveInteger, px cách dùng thuốc có step', () => {
    const page = read('src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx');
    expect(page).toContain(
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1' }",
    );
    const found: string[] = [];
    const intFields: string[] = [];
    for (const { rel, src } of allPages(join(root, 'src/app'))) {
      for (const m of src.matchAll(/\{ name: '([^']+)'[^{}]*step: '1'([^{}]*)\}/g)) {
        found.push(`${rel}:${m[1]}`);
        if (!src.slice(m.index, m.index + 400).includes('positiveInteger')) {
          intFields.push(`${rel}:${m[1]}`);
        }
      }
    }
    expect(found).toHaveLength(33);
    expect(intFields).toHaveLength(30);
    expect(intFields).toContain('du-lieu-co-ban/cach-dung-thuoc/page.tsx:px');
    for (const name of ['zycls', 'mzcls', 'bzs']) {
      expect(intFields.some((x) => x.endsWith(`:${name}`))).toBe(false);
    }
  });

  it('client chặn >2147483647 sau guard số nguyên, trước payload; input max cùng điều kiện', () => {
    const client = read(CLIENT);
    expect(client).toContain(
      "if (f.type === 'number' && v !== '' && f.step === '1' && !f.positiveInteger && Number(v) > 2147483647) {",
    );
    expect(client).toContain(
      'setError(`Trường ${f.label} vượt giới hạn số nguyên (tối đa 2147483647)`);',
    );
    expect(client).toContain(
      // dot-1906: nhánh else là trần decimal cho 15 field còn lại.
      "max={f.type === 'number' ? (f.step === '1' && !f.positiveInteger ? 2147483647 : 79228162514264337593543950335) : undefined}",
    );
    expect(client.indexOf('vượt giới hạn số nguyên')).toBeGreaterThan(
      client.indexOf('phải là số nguyên'),
    );
    expect(client.indexOf('vượt giới hạn số nguyên')).toBeLessThan(
      client.indexOf("const value = f.type === 'number' ? Number(v) : v;"),
    );
    // Predicate nguyên văn: trần qua, trên trần chặn, rỗng không vào guard.
    const blocked = (v: string) => v !== '' && Number(v) > 2147483647;
    expect(blocked('')).toBe(false);
    expect(blocked('0')).toBe(false);
    expect(blocked('2147483647')).toBe(false);
    expect(blocked('2147483648')).toBe(true);
    expect(blocked('99999999999999999999')).toBe(true);
  });

  it('giữ fix dot1366 exact 28 + 4 ngoại lệ, pin 8, blocked vắng mặt', () => {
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
    expect(client.split('formFields(config.fields)').length - 1).toBe(8);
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
